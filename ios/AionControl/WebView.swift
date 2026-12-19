import SwiftUI
import WebKit

/// SwiftUI 对 WKWebView 的薄封装。
/// 真正的加载、导航与桥接逻辑都在 `WebViewModel` 中，`makeUIView` 只会被调用一次。
struct WebView: UIViewRepresentable {
    let model: WebViewModel

    func makeUIView(context: Context) -> WKWebView {
        let webView = model.makeWebView()
        model.loadInitialPageIfNeeded()
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        // 无需更新：加载、重试与 bridge 均由 WebViewModel 管理。
    }
}
