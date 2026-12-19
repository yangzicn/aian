import Combine
import UIKit
import WebKit

/// 管理 WKWebView 的创建、本地页面加载、导航拦截、错误状态与可选深链转发。
///
/// 说明：WebKit 的代理回调与脚本消息都在主线程执行；这里保持 Swift 5 语言模式下的保守写法
/// （不使用 async/await、actor、@MainActor 标注），避免不同 Xcode 版本的并发检查差异。
final class WebViewModel: NSObject, ObservableObject {
    /// 非 nil 时展示原生错误页；点击“重试”后重新加载。
    @Published var loadError: String?

    /// 启动参数 `-screen <name>` 的值（未传或非法时为 nil）。
    let initialScreen: String?

    private(set) var webView: WKWebView?
    private var bridge: NativeBridge?
    private var didLoadInitialPage = false
    private var isPageReady = false
    private var pendingOpenURLs: [URL] = []
    /// 对同一外部链接做短暂去重：`target="_blank"` 可能同时触发 UI 代理与导航代理。
    private var lastExternalOpen: (url: URL, time: TimeInterval)?
    /// 内容进程崩溃后的自动恢复次数，避免无限重载。
    private var terminationReloads = 0

    override init() {
        self.initialScreen = LaunchOptions.initialScreen()
        super.init()
    }

    // MARK: - 创建与加载

    /// 创建（或复用）WKWebView。由 SwiftUI 的 `makeUIView` 调用。
    func makeWebView() -> WKWebView {
        if let existing = webView {
            return existing
        }

        let userContentController = WKUserContentController()
        userContentController.addUserScript(WebViewModel.makeBootstrapScript(initialScreen: initialScreen))
        userContentController.addUserScript(WebViewModel.makeInteractionStyleScript())

        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = true
        configuration.userContentController = userContentController

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsLinkPreview = false
        webView.allowsBackForwardNavigationGestures = false
        webView.isOpaque = false
        webView.backgroundColor = UIColor.aionBackground
        webView.scrollView.backgroundColor = UIColor.aionBackground
        webView.scrollView.bounces = false
        webView.scrollView.alwaysBounceVertical = false
        webView.scrollView.alwaysBounceHorizontal = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.scrollView.showsHorizontalScrollIndicator = false

        let bridge = NativeBridge()
        userContentController.add(bridge, name: NativeBridge.handlerName)

        self.bridge = bridge
        self.webView = webView
        return webView
    }

    /// 首次进入时加载内置 `Web/index.html`；重复调用无副作用。
    func loadInitialPageIfNeeded() {
        guard !didLoadInitialPage else { return }
        didLoadInitialPage = true
        loadPage()
    }

    /// 错误页“重试”。
    func reload() {
        terminationReloads = 0
        loadPage()
    }

    /// 应用通过 `aioncontrol://` 被唤起时，把 URL 转发给页面（可选能力）。
    /// 页面可监听：`window.addEventListener('aion:openurl', function (e) { e.detail.url })`。
    func handleOpenURL(_ url: URL) {
        guard url.scheme?.lowercased() == "aioncontrol" else { return }
        pendingOpenURLs.append(url)
        flushPendingOpenURLs()
    }

    private func loadPage() {
        guard let webView = webView else { return }
        isPageReady = false
        loadError = nil

        guard let webDirectory = WebViewModel.webDirectoryURL() else {
            loadError = "未找到内置页面资源（Web/index.html）。请重新构建并安装 App。"
            return
        }
        let indexURL = webDirectory.appendingPathComponent("index.html", isDirectory: false)
        guard FileManager.default.fileExists(atPath: indexURL.path) else {
            loadError = "未找到内置页面资源（Web/index.html）。请重新构建并安装 App。"
            return
        }

        _ = webView.loadFileURL(indexURL, allowingReadAccessTo: webDirectory)
    }

    /// bundle 内的 `Web/` 目录（folder reference 会被复制到 app 根目录）。
    private static func webDirectoryURL() -> URL? {
        let fileManager = FileManager.default
        if let resourceURL = Bundle.main.resourceURL {
            let directory = resourceURL.appendingPathComponent("Web", isDirectory: true)
            if fileManager.fileExists(atPath: directory.appendingPathComponent("index.html").path) {
                return directory
            }
        }
        if let directory = Bundle.main.url(forResource: "Web", withExtension: nil) {
            if fileManager.fileExists(atPath: directory.appendingPathComponent("index.html").path) {
                return directory
            }
        }
        return nil
    }

    // MARK: - 外部链接

    private func openExternally(_ url: URL) {
        guard ExternalURL.isAllowed(url) else { return }
        let now = Date().timeIntervalSinceReferenceDate
        if let last = lastExternalOpen, last.url == url, now - last.time < 0.6 {
            return
        }
        lastExternalOpen = (url, now)
        ExternalURL.open(url)
    }

    // MARK: - 深链转发

    private func flushPendingOpenURLs() {
        guard isPageReady, let webView = webView, !pendingOpenURLs.isEmpty else { return }
        let urls = pendingOpenURLs
        pendingOpenURLs.removeAll()
        for url in urls {
            let literal = WebViewModel.jsonStringLiteral(url.absoluteString)
            let script = "window.dispatchEvent(new CustomEvent('aion:openurl', { detail: { url: \(literal) } }));"
            webView.evaluateJavaScript(script, completionHandler: nil)
        }
    }

    // MARK: - 注入脚本

    /// documentStart 注入：标记原生壳 + 初始页面（早于页面自身脚本执行）。
    private static func makeBootstrapScript(initialScreen: String?) -> WKUserScript {
        let screenLiteral = initialScreen.map { jsonStringLiteral($0) } ?? "null"
        let source = """
        (function () {
          window.__AION_IOS__ = true;
          window.__AION_INITIAL_SCREEN__ = \(screenLiteral);
        })();
        """
        return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    /// documentEnd 注入：兜底禁止长按菜单 / 文本选择（输入框除外）。
    /// 前端 CSS 也可以做同样的事；原生这一层保证即使页面漏写也不会出现长按菜单。
    private static func makeInteractionStyleScript() -> WKUserScript {
        let source = """
        (function () {
          var style = document.createElement('style');
          style.setAttribute('data-aion-native', 'interaction');
          style.textContent = [
            'html, body { -webkit-touch-callout: none !important; -webkit-user-select: none !important; user-select: none !important; }',
            'a, img { -webkit-touch-callout: none !important; }',
            'input, textarea, [contenteditable="true"] { -webkit-user-select: text !important; user-select: text !important; }'
          ].join(' ');
          (document.head || document.documentElement).appendChild(style);
        })();
        """
        return WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
    }

    /// 把任意字符串编码成安全的 JS 字面量（转义引号、反斜杠、换行等）。
    private static func jsonStringLiteral(_ value: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [value], options: []),
              let arrayLiteral = String(data: data, encoding: .utf8),
              arrayLiteral.hasPrefix("["), arrayLiteral.hasSuffix("]") else {
            return "null"
        }
        return String(arrayLiteral.dropFirst().dropLast())
    }
}

// MARK: - WKNavigationDelegate

extension WebViewModel: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }

        // 本地内置页面（index.html 及 hash 路由）始终在 WebView 内加载。
        if url.isFileURL || url.scheme?.lowercased() == "about" {
            decisionHandler(.allow)
            return
        }

        // 其他链接一律不在 WebView 内导航：交给系统浏览器 / 对应 App。
        if ExternalURL.isAllowed(url) {
            openExternally(url)
        }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        isPageReady = false
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isPageReady = true
        terminationReloads = 0
        loadError = nil
        applySafeAreaInsets()
        flushPendingOpenURLs()
    }

    /// 把窗口的真实安全区写入 CSS 变量，作为 `env(safe-area-inset-*)` 的兜底。
    /// WKWebView 全屏且 `contentInsetAdjustmentBehavior = .never` 时，不同 iOS 版本对
    /// `env()` 的支持偶有差异；这里直接覆盖 `--safe-top / --safe-bottom`，保证内容不压状态栏。
    private func applySafeAreaInsets() {
        guard let webView = webView, let window = webView.window else { return }
        let insets = window.safeAreaInsets
        let top = max(0, insets.top)
        let bottom = max(0, insets.bottom)
        let script = "document.documentElement.style.setProperty('--safe-top', '\(top)px');document.documentElement.style.setProperty('--safe-bottom', '\(bottom)px');"
        webView.evaluateJavaScript(script, completionHandler: nil)
        // 首次 didFinish 时窗口可能尚未完成布局，稍后再写一次。
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak webView] in
            guard let webView = webView, let window = webView.window else { return }
            let safe = window.safeAreaInsets
            let js = "document.documentElement.style.setProperty('--safe-top', '\(max(0, safe.top))px');document.documentElement.style.setProperty('--safe-bottom', '\(max(0, safe.bottom))px');"
            webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        handleLoadFailure(error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        handleLoadFailure(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Web 内容进程被系统回收或崩溃：自动重新加载一次；再次崩溃则展示错误页。
        if terminationReloads < 1 {
            terminationReloads += 1
            NSLog("[AionWeb] web content process terminated; reloading (attempt %ld)", terminationReloads)
            loadPage()
        } else {
            isPageReady = false
            loadError = "页面进程多次意外退出，请点击“重试”。"
        }
    }

    private func handleLoadFailure(_ error: Error) {
        let nsError = error as NSError
        // 被取消的导航（例如外链被拦截）不是加载失败。
        if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled {
            return
        }
        if nsError.domain == "WebKitErrorDomain" && nsError.code == 102 {
            return
        }
        isPageReady = false
        loadError = "内置页面未能加载：\(nsError.localizedDescription)"
    }
}

// MARK: - WKUIDelegate

extension WebViewModel: WKUIDelegate {
    /// `target="_blank"` 与 `window.open` 走这里：不在 App 内新建 WebView，交给系统打开。
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, ExternalURL.isAllowed(url) {
            openExternally(url)
        }
        return nil
    }
}
