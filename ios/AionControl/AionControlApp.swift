import SwiftUI

/// 「埃安车控」原生壳入口。
/// 纯 SwiftUI + WKWebView，页面资源全部来自 bundle 内的 `Web/` 目录（构建时由 `scripts/embed-web.sh` 复制）。
@main
struct AionControlApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
