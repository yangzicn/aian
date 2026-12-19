import SwiftUI

struct ContentView: View {
    @StateObject private var model = WebViewModel()

    var body: some View {
        ZStack {
            // 与 Web 页面一致的底色，避免启动/加载瞬间白屏。
            Color.aionBackground
                .ignoresSafeArea()

            // 全屏铺满（含状态栏与 Home Indicator 区域）；页面内用 CSS safe-area 处理避让。
            WebView(model: model)
                .ignoresSafeArea()

            if let message = model.loadError {
                LoadErrorView(message: message) {
                    model.reload()
                }
            }
        }
        .preferredColorScheme(.dark)
        .onOpenURL { url in
            model.handleOpenURL(url)
        }
    }
}

/// 内置页面加载失败时的简洁错误页。
private struct LoadErrorView: View {
    let message: String
    let onRetry: () -> Void

    var body: some View {
        ZStack {
            Color.aionBackground
                .ignoresSafeArea()

            VStack(spacing: 14) {
                Image(systemName: "exclamationmark.triangle.fill")
                    .font(.system(size: 40, weight: .semibold))
                    .foregroundStyle(Color.aionWarning)

                Text("页面加载失败")
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(Color.white)

                Text(message)
                    .font(.system(size: 14))
                    .foregroundStyle(Color.white.opacity(0.72))
                    .multilineTextAlignment(.center)
                    .lineSpacing(4)
                    .padding(.horizontal, 28)

                Button(action: onRetry) {
                    Text("重试")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(Color.aionBackground)
                        .frame(width: 148, height: 46)
                        .background(
                            RoundedRectangle(cornerRadius: 23, style: .continuous)
                                .fill(Color.aionAccent)
                        )
                }
                .buttonStyle(.plain)
                .padding(.top, 10)
                .accessibilityLabel("重试")
            }
            .padding(.horizontal, 20)
        }
    }
}
