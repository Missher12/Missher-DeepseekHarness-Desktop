# Intel Mac 0.4.0-rc.2

[English](README.md) | 中文

[社区预发布版](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.4.0-rc.2.intel.1) · [上游版本](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.2)

支持 macOS 13 及以上的 Intel Mac。保留上游界面和 Intel 电脑操作组件。应用采用本地临时签名，未经 Apple 公证。更新清单由本仓库的发布密钥独立签名。

## 安装和更新

请先备份数据，确认已装插件支持 0.4.0-rc.2。使用 0.4.0-rc.1 或 0.3.0-rc.4 应用内更新版时，选择 **DeepSeek Harness → 检查更新… → 更新并重启**。程序会验证签名清单和安装包，等任务结束后替换应用，保留旧版。如果更新因插件不兼容而暂停，请等插件支持新版后再升级。本次仅发布桌面端。

首次安装或使用旧提醒版时，请[下载 ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.4.0-rc.2.intel.1/deepseek-harness-0.4.0-rc.2-mac-x64-github-updates-unsigned.zip) 并在下载目录运行以下命令。确认摘要一致，等任务结束后正常退出，保留旧版，将解压的应用放入「应用程序」。

```sh
shasum -a 256 deepseek-harness-0.4.0-rc.2-mac-x64-github-updates-unsigned.zip
```

预期 SHA-256 为 `97a2d4b608d0ff150da55ca5ec0c27c4ee20e62560bafcf9189edff97e6f7ba5`。

## 构建和验证

将本目录单独复制到空工作目录，使用 Xcode 命令行工具、Node.js 24.22.3、pnpm 11.28.5、Python 3、Rust 和 ripgrep，运行 `sh build.sh`。脚本检出上游提交 `29eacede0b60be1d4943f53ab40854d55a207ffd`，校验上游签名的电脑操作组件，构建桌面应用并测试更新策略和失败回退。编译日志留在本机。测试目录的旧清单仅用作回归样本，自行构建的包需另行签名。

本次在 Intel Mac 上验证了新应用启动、设置界面、更新包校验和测试应用的失败回退。公开频道从旧版整机自动替换的流程尚未在日用环境复现。
