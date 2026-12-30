# Intel Mac 0.4.0-rc.2

English | [中文](README.zh.md)

[Community prerelease](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.4.0-rc.2.intel.1) · [Upstream release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.2)

For Intel Macs running macOS 13 or later. Includes the upstream interface and the Intel computer-use helper. The application is ad hoc signed and has no Apple notarization. The release manifest is separately signed with this project's release key.

## Install and update

Back up your data and check that your plugins support 0.4.0-rc.2. From the 0.4.0-rc.1 or 0.3.0-rc.4 in-app edition, choose **DeepSeek Harness → Check for Updates… → Update and restart**. The app verifies the signed manifest and ZIP, waits for running tasks to finish and keeps the old app for rollback. If an incompatible plugin blocks the update, wait for a compatible plugin release. This release covers the desktop app only.

For a first installation or an older alerts-only edition, [download the ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.4.0-rc.2.intel.1/deepseek-harness-0.4.0-rc.2-mac-x64-github-updates-unsigned.zip) and run the following in the download directory. Verify the digest, wait for tasks to finish, quit normally, retain the old copy and move the extracted app to Applications.

```sh
shasum -a 256 deepseek-harness-0.4.0-rc.2-mac-x64-github-updates-unsigned.zip
```

Expected SHA-256 is `97a2d4b608d0ff150da55ca5ec0c27c4ee20e62560bafcf9189edff97e6f7ba5`.

## Build and verify

Copy this directory to an empty workspace. Install Xcode Command Line Tools, Node.js 24.22.3, pnpm 11.28.5, Python 3, Rust and ripgrep. Run `sh build.sh`. The script pins upstream commit `29eacede0b60be1d4943f53ab40854d55a207ffd`, verifies the upstream signed helper, builds the app and tests update policy and rollback. Keep build logs private. The older manifest in the tests directory is a regression fixture. Each new build needs its own release signature.

Verified startup, settings and archive integrity on Intel Mac. Exercised rollback with test apps. A complete update through the public channel from an older daily installation remains untested.
