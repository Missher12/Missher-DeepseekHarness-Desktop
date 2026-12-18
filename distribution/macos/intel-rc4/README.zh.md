# Intel Mac 0.3.0-rc.4

[English](README.md) | 中文

[下载 ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.3.0-rc.4.intel.1/deepseek-harness-0.3.0-rc.4-mac-x64-github-updates-unsigned.zip) · [预发布说明与校验文件](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.3.0-rc.4.intel.1)

本社区构建基于[上游预发布版](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4)的提交 `22a53e17f6b4c38096bfa655da76c46f2f9887b3`，使用上游界面和 Intel 电脑操作组件。仅适用于 macOS 13 及以上的 Intel Mac。应用使用本地临时签名，未经 Apple 公证。

## 从提醒版升级

1. 先备份数据。若已安装以下插件，先通过插件管理器原位更新，保留现有配置。其他插件请核对兼容范围。

   [Focus 0.8.1](https://github.com/Missher12/Missher-DSH-Focus/releases/tag/v0.8.1) · [Guard 0.6.10](https://github.com/Missher12/Guard/releases/tag/v0.6.10) · [Context Manager 1.0.17](https://github.com/Missher12/Missher-DSH-Context-Manager/releases/tag/v1.0.17) · [Project Ops 1.1.4](https://github.com/Missher12/Missher-DSH-Project-Ops/releases/tag/v1.1.4)

2. rc.3 提醒版仍需手动安装这一次。下载 ZIP 后运行 `shasum -a 256 deepseek-harness-0.3.0-rc.4-mac-x64-github-updates-unsigned.zip`，结果应为 `d63bac4dca619a520e09b64ac61cf758aa11bf3413f1d30ffe2b0ffcb4f1ee86`。
3. 等待任务和定时提醒结束，正常退出 DSH，保留旧应用。解压 ZIP，将 DeepSeek Harness.app 放进本机可写的应用程序目录。新版沿用原有数据目录，无需卸载插件或删除配置。

## 在应用内更新

选择 **DeepSeek Harness → 检查更新…**。发现本仓库发布的新版时，点击「更新并重启」。应用在后台下载，通过内置公钥验证 Ed25519 清单，校验包大小、SHA-256、应用身份、架构和版本。任务、队列或定时提醒未结束时会等待。插件声明不兼容时会停止更新，更新对应插件后请重新检查。

替换助手等待原进程退出后再交换应用，保留旧版。检测到明确的启动失败时会尝试回退。若无法确认启动结果，请检查当前版本和任务状态，避免强退。应用不自动打包上游新版本，也不自动替换插件。只有这个仓库发布了匹配的 ZIP 和签名清单，才会提供应用内更新。

## 本机构建与验证

在 Intel Mac 上准备 Xcode 命令行工具、Node.js 24.22.3、pnpm 11.28.5、Python 3、Rust 和 ripgrep。将本目录单独复制到新的空工作目录，再运行 `sh build.sh`。脚本检出固定标签，核验源码和原生组件，构建上游界面及更新版，运行校验和回退测试，输出 ZIP 和 SHA-256 文件。构建日志可能含本地测试凭据，请勿上传。

发布者用仓库外的私钥为正式附件生成 intel-update-v1.json。源码只包含公钥和公开验证样本。自行构建的 ZIP 不应复用该样本。已在 Intel Mac 的隔离副本中实测本机更新源下载、验证、替换和重启。忙碌等待和损坏包使用测试用例验证。未在 Apple Silicon 或 Windows 上验证本桌面包。
