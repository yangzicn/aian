import UIKit
import WebKit

/// 处理 Web 端通过 `window.webkit.messageHandlers.aionNative.postMessage({...})` 发来的消息。
///
/// 约定（与 `web/` 对接；未知 action 一律忽略）：
/// - `{action:"haptic", type:"light"|"medium"|"success"|"warning"|"error"}`（兼容 `style` 字段；缺省 light）
/// - `{action:"openURL", url:"https://..." | "maps://..."}`（白名单见 `ExternalURL`）
/// - `{action:"share", title?, text?, url?}`
/// - `{action:"log", message:"...", level?}`
final class NativeBridge: NSObject, WKScriptMessageHandler {
    static let handlerName = "aionNative"

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == NativeBridge.handlerName else { return }
        guard let payload = NativeBridge.dictionary(from: message.body),
              let action = payload["action"] as? String else {
            NSLog("[AionNative] ignored malformed message: %@", String(describing: message.body))
            return
        }

        switch action {
        case "haptic":
            handleHaptic(payload)
        case "openURL":
            handleOpenURL(payload)
        case "share":
            handleShare(payload)
        case "log":
            handleLog(payload)
        default:
            NSLog("[AionNative] ignored unknown action: %@", action)
        }
    }

    // MARK: - haptic

    private func handleHaptic(_ payload: [String: Any]) {
        let raw = (payload["type"] as? String) ?? (payload["style"] as? String) ?? "light"
        switch raw.lowercased() {
        case "medium":
            let generator = UIImpactFeedbackGenerator(style: .medium)
            generator.prepare()
            generator.impactOccurred()
        case "success":
            let generator = UINotificationFeedbackGenerator()
            generator.prepare()
            generator.notificationOccurred(.success)
        case "warning":
            let generator = UINotificationFeedbackGenerator()
            generator.prepare()
            generator.notificationOccurred(.warning)
        case "error":
            let generator = UINotificationFeedbackGenerator()
            generator.prepare()
            generator.notificationOccurred(.error)
        case "light":
            let generator = UIImpactFeedbackGenerator(style: .light)
            generator.prepare()
            generator.impactOccurred()
        default:
            // 未识别的类型按 light 处理，避免前端因拼写差异完全没有反馈。
            let generator = UIImpactFeedbackGenerator(style: .light)
            generator.prepare()
            generator.impactOccurred()
        }
    }

    // MARK: - openURL

    private func handleOpenURL(_ payload: [String: Any]) {
        guard let rawURL = payload["url"] as? String else {
            NSLog("[AionNative] openURL ignored: missing url")
            return
        }
        let trimmed = rawURL.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: trimmed), ExternalURL.isAllowed(url) else {
            NSLog("[AionNative] openURL ignored: invalid or unsupported url: %@", trimmed)
            return
        }
        ExternalURL.open(url)
    }

    // MARK: - share

    private func handleShare(_ payload: [String: Any]) {
        var items: [Any] = []

        if let text = (payload["text"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty {
            items.append(text)
        }

        if let rawURL = (payload["url"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !rawURL.isEmpty {
            if let url = URL(string: rawURL), let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" {
                items.append(url)
            } else {
                items.append(rawURL)
            }
        }

        if items.isEmpty,
           let title = (payload["title"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
           !title.isEmpty {
            items.append(title)
        }

        guard !items.isEmpty else {
            NSLog("[AionNative] share ignored: nothing to share")
            return
        }

        DispatchQueue.main.async {
            guard let presenter = NativeBridge.topViewController() else {
                NSLog("[AionNative] share ignored: no view controller to present from")
                return
            }
            let activity = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let popover = activity.popoverPresentationController {
                // 仅 iPhone 上不会走到这里；为兼容 iPad 运行环境避免崩溃。
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(
                    x: presenter.view.bounds.midX,
                    y: presenter.view.bounds.midY,
                    width: 0,
                    height: 0
                )
                popover.permittedArrowDirections = []
            }
            presenter.present(activity, animated: true, completion: nil)
        }
    }

    // MARK: - log

    private func handleLog(_ payload: [String: Any]) {
        let level = (payload["level"] as? String) ?? "info"
        let message = (payload["message"] as? String) ?? (payload["text"] as? String) ?? ""
        let clipped = String(message.prefix(2000))
        NSLog("[AionWeb][%@] %@", level, clipped)
    }

    // MARK: - Helpers

    private static func dictionary(from body: Any) -> [String: Any]? {
        if let dictionary = body as? [String: Any] {
            return dictionary
        }
        if let dictionary = body as? [AnyHashable: Any] {
            var result: [String: Any] = [:]
            for (key, value) in dictionary {
                if let stringKey = key as? String {
                    result[stringKey] = value
                }
            }
            return result.isEmpty ? nil : result
        }
        return nil
    }

    /// 找到当前最上层的 ViewController，用于弹出分享面板。
    private static func topViewController() -> UIViewController? {
        let windowScenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let activeScene = windowScenes.first(where: { $0.activationState == .foregroundActive }) ?? windowScenes.first
        guard let scene = activeScene else { return nil }
        let keyWindow = scene.windows.first(where: { $0.isKeyWindow }) ?? scene.windows.first
        var top = keyWindow?.rootViewController
        while let presented = top?.presentedViewController {
            top = presented
        }
        return top
    }
}
