import UIKit

/// 外部链接白名单与打开逻辑。
/// 只允许系统能安全处理的 scheme，避免 `javascript:`、`file:`、自定义 scheme 等被交给 UIApplication。
enum ExternalURL {
    /// http/https：浏览器或系统 Universal Link；maps：Apple 地图；tel：拨号；mailto：邮件。
    private static let allowedSchemes: Set<String> = ["http", "https", "maps", "tel", "mailto"]

    static func isAllowed(_ url: URL) -> Bool {
        guard let scheme = url.scheme?.lowercased() else { return false }
        return allowedSchemes.contains(scheme)
    }

    /// 交给系统在浏览器 / 对应 App 中打开。
    /// 统一派发到主线程，避免在非主线程调用 UIKit。
    static func open(_ url: URL) {
        guard isAllowed(url) else { return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
    }
}
