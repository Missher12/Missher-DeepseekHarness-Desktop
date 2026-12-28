# Intel Mac 0.4.0-rc.1

English | [中文](README.zh.md)

[Community prerelease](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.4.0-rc.1.intel.1) · [Upstream release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1)

For Intel Macs running macOS 13 or later. Includes the upstream interface and the Intel computer-use helper. The application is ad hoc signed and has no Apple notarization. The release manifest is separately signed with this project's release key.

## Install and update

Back up your data and check installed plugins for compatibility. In the 0.3.0-rc.4 in-app edition, choose **DeepSeek Harness → Check for Updates… → Update and restart**. The app verifies the signed manifest and archive, waits for idle, then replaces the application and retains the previous copy. Update any incompatible plugins separately. This release covers the desktop app only.

For a first installation or an older alerts-only edition, [download the ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.4.0-rc.1.intel.1/deepseek-harness-0.4.0-rc.1-mac-x64-github-updates-unsigned.zip) and run the following in the download directory. Verify the digest, wait for tasks to finish, quit normally, retain the old copy and move the extracted app to Applications.

```sh
shasum -a 256 deepseek-harness-0.4.0-rc.1-mac-x64-github-updates-unsigned.zip
```

Expected SHA-256 is `feb9efcb4db0b28fab4e39f0cab1e3e2c7fbfd9e485ba7568f08bd83c8088a3d`.

## Build and verify

Copy this directory to an empty workspace. Install Xcode Command Line Tools, Node.js 24.22.3, pnpm 11.28.5, Python 3, Rust and ripgrep. Run `sh build.sh`. The script pins upstream commit `a27af8b2726eccfcbdbffc1c79b5100248bb81bc`, verifies the upstream signed helper, builds the app and tests update policy and rollback. Keep build logs private. The older manifest in the tests directory is a regression fixture. Each new build needs its own release signature.

Verified startup, settings and archive integrity on Intel Mac. Exercised rollback with test apps. A complete update through the public channel from an older daily installation remains untested.
