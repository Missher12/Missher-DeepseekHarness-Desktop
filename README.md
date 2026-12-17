# Missher DeepSeek Harness Desktop

English | [中文](README.zh.md)

**[All plugins and project links](plugins/README.md)** · [Desktop downloads](#downloads) · [Published releases](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases)

A desktop workspace for working with AI models, files, tools and optional plugins. This is the **Missher community build** of DeepSeek Harness. Download the app for your computer below; you do not need to build the source to use it.

The application does not include a model account or API credits. Configure your own provider after installation. Plugin source, application downloads and personal data are separate: downloading this repository never copies someone else’s chats, keys or learned experiences.

## Screenshots

| Ubuntu x64 | Intel Mac |
| --- | --- |
| ![Ubuntu desktop with a new session in an isolated workspace](docs/images/desktop/desktop-ubuntu-alpha2.png) | ![Intel Mac desktop with a new session in an isolated workspace](docs/images/desktop/desktop-intel-mac-alpha2.png) |

Real application windows from release **0.2.1-alpha.2.20261014.1**, captured with separate test profiles and no personal chats. These show the initial workspace; plugin interfaces depend on the plugins you install. Click an image to view it at full size.

<a id="downloads"></a>

## Download / 下载安装

Choose **Intel Mac** for a Mac with an Intel processor, and **Ubuntu x64** for a 64-bit Intel/AMD Ubuntu PC. “Intel” is the processor family; the old repository name used “Inter”. These packages do not target Apple Silicon natively or Linux ARM.

| Computer / 电脑 | Download / 下载 | Requirements |
| --- | --- | --- |
| **Intel Mac** | [0.3.0-rc.3 GitHub alerts ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.3.0-rc.3.intel.1/deepseek-harness-0.3.0-rc.3-mac-x64-github-updates-unsigned.zip) · [Prerelease and plain build](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.3.0-rc.3.intel.1) | macOS 13+ x64, community build |
| **Ubuntu x64** | [DEB 安装包（推荐）](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.2.1-alpha.2.20261014.1/deepseek-harness-0.2.1-alpha.2.20261014.1-linux-x64-unsigned.deb) · [Release notes / 版本说明](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.2.1-alpha.2.20261014.1) | Ubuntu 24.04 x64 |
| **Ubuntu x64, portable** | [AppImage](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.2.1-alpha.2.20261014.1/deepseek-harness-0.2.1-alpha.2.20261014.1-linux-x64-unsigned.AppImage) | Built; separate AppImage launch not qualified |

Both Intel packages use the upstream interface. In the alerts build, open **DeepSeek Harness → Check for Updates…** to check this repository. Download and install manually. See [build and update instructions](distribution/macos/intel-rc3/README.md) for both editions. The Ubuntu downloads and [seven-plugin set](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.2.1-alpha.2.20261014.1) remain historical releases; use the independent projects in the [plugin directory](plugins/README.md) for plugin updates.

For that historical release, the Ubuntu DEB has passed installation and desktop startup checks. The Intel Mac DMG has passed native packaging, integrity, isolated workspace and actual renderer checks. [Verification details](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.2.1-alpha.2.20261014.1) describe the exact scope; these checks do not qualify every model or plugin workflow. Desktop and plugin packages must each be installed on the target computer.

Each release includes SHA-256 checksums and its validation scope. [All releases](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases) retain earlier packages. A source ZIP under **Code** is a source snapshot, not an installer. Linux x64 uses the published update feed; downloads and installation require separate user actions, with downgrades disabled. The installed DEB and a same-version update check were verified; cross-version automatic installation was not exercised. The current Intel Mac community package uses manual ZIP installation.

### Install on Intel Mac

1. Download and extract the ZIP above. Drag **DeepSeek Harness.app** into **Applications**.
2. When replacing an existing copy, quit it first. Keep a backup of its data and existing application until the new version works.
3. Open the app from Applications. If macOS blocks this unsigned community app, verify the release source and checksum, then use the system’s per-app approval in **System Settings → Privacy & Security**. Do not disable Gatekeeper globally.

Both builds use the upstream `~/.dsh` and `~/Library/Application Support/@deepseek-ai/dsh-desktop` directories. Back up your data and check plugin compatibility before upgrading. See the [previous guide](distribution/macos/official-ui/README.md) for older community data locations.

### Install on Ubuntu

Download the `.deb`, open a terminal in its directory, then run:

```bash
sudo apt install ./deepseek-harness-0.2.1-alpha.2.20261014.1-linux-x64-unsigned.deb
```

Launch **DeepSeek Harness** from the application menu. The DEB package was installed and its Electron window was launched on Ubuntu 24.04 under Xvfb. That proves startup, not every model or plugin workflow.

### First start

1. Choose a project folder as your workspace. If the system Documents directory is unavailable, select a folder manually.
2. Open model settings, add your provider, endpoint, API key and model name. Model support determines text/image input and reasoning levels.
3. Start a small conversation to verify your provider. API usage may be charged by that provider.
4. Choose plugins from the [directory](plugins/README.md) and follow each project's installation guide. Finish active tasks before reloading or restarting as requested by the Host; compare installed and loaded versions in the active profile. Desktop installers do not automatically install personal plugins.

## Plugins / 独立插件

The [plugin directory](plugins/README.md) groups everyday plugins and platform-specific extensions. Each project's own documentation maintains its installation and version requirements.

| Entry | Purpose |
| --- | --- |
| [Memory Native](https://github.com/Missher12/Missher-DSH-Memory-Native) | Current memory system |
| [Media@Missher Ego](https://github.com/Missher12/Media-Missher-Ego) | Current private media entry |
| [DSH plugin directory](plugins/README.md) | Context, statistics, output appearance, Session Bridge, Reasoning Effort, Project Ops, Superagent, Focus, Dashboard and MSE |

Plugins release and install separately. Private projects require repository access; personal settings, sessions, memory and learning data remain in their respective runtime environments.

The [source catalog](plugins/catalog.json) contains 13 plugins. To install the 12 public packages in one agent conversation, use the [install manifest](plugins/install-set.json) and [installation prompt](plugins/README.md#install-recommended-plugins). These packages were checked against official DSH 0.2.2-rc.5 on Intel macOS.

## Common questions

**Why is an installed plugin missing?** Check the active application/profile, whether the plugin is enabled, and the load error. Restart or reload as requested by the host. Updating Git source alone does not update an installed application.

**Why is archive deletion missing?** Install Session Bridge from the matching plugin set and use this Missher Desktop build. The deletion action is available only for archived sessions when the Host exposes the deletion interface. An unmodified official Host may lack that interface.

**Does Git sync my chats?** No. The repositories contain product source and distributable files. Move private data separately with a backup; never put API keys, cookies, chat logs or learning databases into public Git.

**Can Mac, Windows and Ubuntu share changes?** Yes, the desktop source is shared. Native executables and installers must be built for each platform. A Mac DMG cannot run on Ubuntu.

**Where should I report a problem?** Use the affected plugin’s Issues for plugin behavior, and this repository’s Issues for installation or desktop startup. Include OS, app/plugin versions, steps and redacted errors.

<a id="run"></a>

<a id="run-from-source"></a>

## For developers

Use Node.js `^22.19.0 || >=24.0.0` and pnpm `11.7.0`. Build the host here and develop each plugin in its own repository; the [plugin development guide](docs/cookbook/build-cordis-plugins.md) explains SDK linkage.

```sh
git clone https://github.com/Missher12/Missher-DeepseekHarness-Desktop.git
cd Missher-DeepseekHarness-Desktop
pnpm install --frozen-lockfile
pnpm run build
pnpm dsh web
```

Use a separate data directory for development beside an existing installation. See [desktop packaging](apps/desktop/README.md), [installation](docs/cookbook/install-cordis-plugins.md), [architecture](docs/architecture.md), [safety](SAFETY.md) and [contributing](CONTRIBUTING.md).

## Project ownership and license

Built on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) by [DeepSeek AI](https://deepseek.com) and the [Cordis](https://github.com/cordiverse/cordis) plugin architecture. Missher maintains this community distribution and independent extensions. Upstream authorship, history and licenses remain intact; this is not an official DeepSeek release.

[MIT](LICENSE); see [third-party notices](THIRD_PARTY_NOTICES.md), each plugin’s license, and [repository ownership](CORDIS.md).
