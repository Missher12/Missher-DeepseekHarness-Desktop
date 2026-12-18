# Intel Mac 0.3.0-rc.4

English | [中文](README.zh.md)

[Download ZIP](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/download/desktop-v0.3.0-rc.4.intel.1/deepseek-harness-0.3.0-rc.4-mac-x64-github-updates-unsigned.zip) · [Prerelease and checksums](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.3.0-rc.4.intel.1)

This community build uses the [upstream prerelease](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4) at `22a53e17f6b4c38096bfa655da76c46f2f9887b3`, the upstream interface and Intel Computer Use components. Requires macOS 13 or later on Intel. The app has an ad hoc signature and has not been notarized by Apple.

## Upgrade from the alerts edition

1. Back up your data. Update installed copies of these plugins in place through the plugin manager. Check any other plugins for host compatibility.

   [Focus 0.8.1](https://github.com/Missher12/Missher-DSH-Focus/releases/tag/v0.8.1) · [Guard 0.6.10](https://github.com/Missher12/Guard/releases/tag/v0.6.10) · [Context Manager 1.0.17](https://github.com/Missher12/Missher-DSH-Context-Manager/releases/tag/v1.0.17) · [Project Ops 1.1.4](https://github.com/Missher12/Missher-DSH-Project-Ops/releases/tag/v1.1.4)

2. The rc.3 alerts edition requires one manual installation. Run `shasum -a 256 deepseek-harness-0.3.0-rc.4-mac-x64-github-updates-unsigned.zip` and compare the result with `d63bac4dca619a520e09b64ac61cf758aa11bf3413f1d30ffe2b0ffcb4f1ee86`.
3. Wait for tasks and scheduled reminders to finish, quit DSH normally and keep the old app. Extract the ZIP and place DeepSeek Harness.app in a writable local Applications directory. The app reuses existing data directories and settings.

## Update in the app

Choose **DeepSeek Harness → Check for Updates…**. When this repository offers a newer release, choose **Update and restart**. The app downloads the package, verifies the Ed25519 manifest against the embedded public key and checks size, SHA-256, app identity, architecture and version. It waits for running tasks, queued work and scheduled reminders. Incompatible plugin declarations stop installation. Update those plugins and check again.

After the original process exits, the helper swaps apps and keeps the previous version. It attempts a rollback on a confirmed startup failure. If startup is uncertain, check the version and running tasks before intervening. The app checks this repository for a matching ZIP and signed manifest. It does not build upstream releases or replace plugins automatically.

## Build and verify locally

On an Intel Mac with Xcode Command Line Tools, Node.js 24.22.3, pnpm 11.28.5, Python 3, Rust and ripgrep, copy this directory to a fresh location and run `sh build.sh`. It verifies the pinned source and native components, builds the upstream UI and updater, runs validation and rollback tests and produces a ZIP and checksums. Keep build logs private because they may contain temporary test credentials.

The publisher generates intel-update-v1.json with an external private key. Only the public verification key and a public test fixture are included. Do not reuse the fixture for a custom ZIP. An isolated Intel Mac trial used a local feed for download, verification, replacement and restart. Test cases covered busy states and corrupted archives. Apple Silicon and Windows were not tested for this build.
