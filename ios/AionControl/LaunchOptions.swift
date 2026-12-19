import Foundation

/// 启动参数解析。
enum LaunchOptions {
    /// 读取 `-screen <name>`（也兼容 `-screen=<name>`）。
    ///
    /// CI 通过 `xcrun simctl launch <udid> com.aioncontrol.self -screen home` 传入；
    /// 原生壳会把结果注入为 `window.__AION_INITIAL_SCREEN__`，供前端直接跳到对应页面截图。
    ///
    /// 只接受 `[A-Za-z0-9_-]{1,64}`（覆盖 home / control / car / energy / me / obd），
    /// 其余字符直接忽略，避免任意参数被拼进注入脚本。
    static func initialScreen(arguments: [String] = ProcessInfo.processInfo.arguments) -> String? {
        let flag = "-screen"
        var rawValue: String?

        if let flagIndex = arguments.firstIndex(of: flag), flagIndex + 1 < arguments.count {
            rawValue = arguments[flagIndex + 1]
        } else if let inline = arguments.first(where: { $0.hasPrefix(flag + "=") }) {
            rawValue = String(inline.dropFirst(flag.count + 1))
        }

        guard let trimmed = rawValue?.trimmingCharacters(in: .whitespacesAndNewlines),
              !trimmed.isEmpty,
              trimmed.count <= 64 else {
            return nil
        }

        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-")
        guard trimmed.unicodeScalars.allSatisfy({ allowed.contains($0) }) else {
            return nil
        }
        return trimmed
    }
}
