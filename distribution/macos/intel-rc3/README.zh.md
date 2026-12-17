# Intel Mac 0.3.0-rc.3

[English](README.md) | 中文

## 选择安装包

[社区预发布版](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.3.0-rc.3.intel.1)适用于 macOS 13 及以上的 Intel Mac。两份 ZIP 都沿用上游界面，包含已签名的 Intel 电脑操作助手。桌面应用本体使用本地签名，未经 Apple 公证。下载对应的校验文件后，运行 `shasum -a 256 -c <文件名>.zip.sha256` 核对安装包。

- **github-updates** 约每六小时检查一次本仓库的公开版本。也可以点 **DeepSeek Harness → 检查更新…** 立即查询。发现新版时会弹出提示，点下载会在浏览器打开 ZIP 链接，安装由你手动完成。
- **official-ui** 沿用上游桌面代码，不检查本仓库的更新。

提醒版读取 GitHub 公开发布信息，包含预发布版。接口失败时会尝试读取公开的 Atom 订阅和附件列表。程序比较 DSH 版本与 Intel 构建序号，并核对对应的 `github-updates` 安装包。检查时不上传对话、插件列表或 GitHub 令牌。只有上游发布新版时，本仓库的提醒不会触发。

升级前先确认插件兼容，等后台任务完成，正常退出应用，备份应用和数据，再按 [Intel Mac 安装步骤](../../../README.zh.md#downloads)操作。两个版本使用相同的上游数据目录。安装包不含社区插件。

## 构建两个版本

在 Intel Mac 上准备 Xcode 和命令行工具、Git、Node.js 24 x64、pnpm 11.28.5、Python 3、ripgrep 和[上游构建依赖](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.3/apps/desktop)。在仓库根目录执行以下命令，每次使用新的构建目录。

```sh
work="$(mktemp -d)"
cp -R distribution/macos/intel-rc3/. "$work/"
cd "$work"
sh build.sh
```

脚本检出[上游 rc.3 标签](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.3)，用源码摘要和签名团队核验指定的 npm 助手，构建原版前端，清理生成文件里的本地构建路径并检查运行时清单。提醒版在打包阶段替换主进程的更新逻辑。脚本比对两份归档，检查解压后的运行时，把 ZIP 和 SHA-256 校验文件写入 `output/`。构建时间和签名可能影响本地校验值。

## 发布可识别的更新

本版的公开发布标签为 `desktop-v0.3.0-rc.3.intel.1`，对应附件名为 `deepseek-harness-0.3.0-rc.3-mac-x64-github-updates-unsigned.zip`。草稿、旧版本、缺少附件或附件改名均不会触发提示。跟进上游新版时需更新构建所用的版本和摘要，复核两处桌面代码变换，通过测试并核验 ZIP 再发布。同版本重新构建时，同步递增 `trial/intel-releases.mjs` 中的 `revision` 和标签末尾的序号。
