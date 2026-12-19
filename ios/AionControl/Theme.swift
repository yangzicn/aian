import SwiftUI
import UIKit

/// 与 Web 端共享的配色。
/// 页面背景统一为 #070B10；启动屏 LaunchBackground 色值与此保持一致（见 Assets.xcassets）。
extension UIColor {
    /// #070B10
    static let aionBackground = UIColor(
        red: 7.0 / 255.0,
        green: 11.0 / 255.0,
        blue: 16.0 / 255.0,
        alpha: 1.0
    )
}

extension Color {
    /// #070B10
    static let aionBackground = Color(
        red: 7.0 / 255.0,
        green: 11.0 / 255.0,
        blue: 16.0 / 255.0
    )

    /// 强调色（青绿），仅用于原生错误页按钮。
    static let aionAccent = Color(
        red: 94.0 / 255.0,
        green: 234.0 / 255.0,
        blue: 212.0 / 255.0
    )

    /// 警告色，仅用于原生错误页图标。
    static let aionWarning = Color(
        red: 250.0 / 255.0,
        green: 204.0 / 255.0,
        blue: 21.0 / 255.0
    )
}
