# 埃安车控 · AION CONTROL

一块只属于这台 **AION RT 2025** 的纯电车控屏。  
只保留已绑定车辆的数据与必要云控，不要社区、商城、资讯、多车切换和燃油车对比。

> 非广汽埃安官方应用，与广汽埃安 / AION 品牌无关联；仅用于本人车辆的自用场景。

![首页](docs/screenshots/preview-home.png)

## 它现在是什么

- **一台车**：只服务这一台已绑定的 `AION RT 2025 · 650 激光雷达版`（`粤A·D8K520`）。没有多车、账号资料或“其他车辆”。
- **纯电口径**：电量、CLTC 续航、充电、电耗、电费、电池健康、OBD；没有油耗、油箱、燃油车对比。
- **云控优先**：首页四个快捷控车 + 独立控车页：
  - 解锁 / 锁车（解锁需二次确认）
  - 空调：开关、18–32°C 调温、5 档风量、AUTO、10/20/30 分钟
  - 充电：开始 / 停止、80 / 90 / 100% 上限
  - 后备箱、闪灯、鸣笛、寻车
  - 车窗全部打开 / 关闭
- **只读车况**：定位地图、车门/车窗/后备箱、四轮胎压、12V 蓄电池、电池温度、OBD 数据流与故障码。
- **能耗**：近 7 天 / 30 天 / 12 个月电耗与电费、能量去向、最近行程、充电记录。
- **安全**：敏感操作二次确认、触感反馈、自动刷新；演示数据默认完全离线。
- **两种装法**：
  1. **PWA**：浏览器直接打开，Safari `添加到主屏幕`；适合立刻体验 / 备用。
  2. **IPA**：GitHub Actions 云构建未签名 IPA，用爱思助手 + Apple ID 签名侧载到 iPhone。

## 当前状态（重要）

| 能力 | 状态 |
| --- | --- |
| 全部界面、交互、云控流程 | ✅ 已完成，演示数据可用 |
| 6 屏截图 + 14 步浏览器交互冒烟 | ✅ 通过（`docs/screenshots/`、`docs/screenshots/smoke-report.json`） |
| iPhone IPA 云构建 | ✅ GitHub Actions `iOS Build` 自动产出未签名 IPA |
| 真实埃安云端接口 | ⏳ 待抓包接入：国内版「埃安」App 无公开 API；拿到抓包后按 `docs/BRIDGE_API.md` 接入 |
| 蓝牙 OBD 真机读取 | ⏳ 预留：当前为模拟数据；拿到适配器型号后接 CoreBluetooth |

**演示数据只代表这台已绑定车辆的占位数据**，不会伪装成真实车辆。首页右上角始终显示 `演示数据`；接入真实接口后变为 `实时数据`。

## 立刻体验

需要 Node.js 18+。仓库根目录执行：

```bash
node tools/serve.mjs 8790
```

- 电脑：打开 `http://127.0.0.1:8790`
- iPhone（同一 Wi-Fi）：打开 `http://<电脑局域网 IP>:8790`，Safari 分享 → 添加到主屏幕
  - 本机当前局域网 IP 示例：`http://192.168.3.115:8790`
  - 注意：PWA 的 Service Worker 离线缓存需要 HTTPS 或 localhost；局域网 HTTP 下可以正常使用，但离线能力以 IPA 为准。

也可以从 [Actions](https://github.com/yangzicn/aian/actions/workflows/ios.yml) 下载未签名 IPA，按 [`docs/BUILD_AND_INSTALL.md`](docs/BUILD_AND_INSTALL.md) 签名安装。

## 真实云控怎么接

国内版「埃安」App 的云端接口不公开。接入只需两步：

1. 按 [`docs/api/capture-guide.md`](docs/api/capture-guide.md) 用安卓手机 + 电脑代理抓一次包（只抓本人账号、这台车）。
2. 把脱敏后的记录放到 `docs/api/captures/`；我按 [`docs/BRIDGE_API.md`](docs/BRIDGE_API.md) 实现伴生网关并联调。

真实接口契约已经内置在 App 中：设置 → 数据源 → 真实接口，填写网关地址与访问令牌即可测试连接。当前没有网关时可一直使用演示数据。

## 项目结构

```
web/                     PWA 前端（纯静态，无外部 CDN / 字体 / 图片依赖）
  index.html
  css/app.css
  js/                    app / screens / modals / engine / data / art / icons / charts
  assets/                App 图标（由 tools/make-icons.py 生成）
  manifest.webmanifest   PWA 清单
  sw.js                  离线缓存
ios/                     SwiftUI + WKWebView 原生壳（XcodeGen 工程）
  project.yml
  AionControl/           App.swift / WebViewModel.swift / NativeBridge.swift / Assets.xcassets
scripts/embed-web.sh     把 web/ 复制进 iOS 包
.github/workflows/ios.yml  macOS 云构建：模拟器截图 + 未签名 IPA
tools/                   本地预览 / 截图 / 冒烟 / 图标生成
tests/                   Node 单元测试（引擎、网关契约、持久化）
docs/                    构建安装、桥接契约、抓包指南、设计说明
```

## 开发与自检

```bash
# 单元测试（引擎 / 充电 / 空调 / 持久化 / 网关契约）
node --test tests/engine.test.mjs

# 本地 6 屏截图 + 布局溢出检查（用系统 Chrome/Edge）
node tools/screenshots.mjs

# 浏览器交互冒烟：14 步云控流程
node tools/smoke.mjs

# 重新生成 App 图标（Pillow）
python tools/make-icons.py
```

## 文档

- [构建与安装（Actions → 爱思助手 → iPhone）](docs/BUILD_AND_INSTALL.md)
- [真实接口抓包指南](docs/api/capture-guide.md)
- [伴生网关契约](docs/BRIDGE_API.md)
- [架构与设计说明](docs/ARCHITECTURE.md)

## 安全与隐私

- 演示数据保存在本机 `localStorage`；不会上传任何数据。
- 接入真实接口后，网关地址、访问令牌仅保存在本机，仅用于访问你自己填写的网关；请勿公开分享令牌、VIN、抓包原文。
- 远程解锁、开车窗、开后备箱默认需要二次确认；请在确认车辆周围安全后操作。
- 本项目不提供任何绕过账号安全、访问他人车辆或破解官方 App 的能力。
