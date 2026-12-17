# Intel Mac 0.3.0-rc.3

English | [中文](README.zh.md)

## Choose a ZIP

The [community prerelease](https://github.com/Missher12/Missher-DeepseekHarness-Desktop/releases/tag/desktop-v0.3.0-rc.3.intel.1) targets macOS 13 or later on Intel. Both ZIPs use the upstream UI and include the signed Intel Computer Use helper. The desktop app itself has a local signature and no Apple notarization. Verify your download with the matching checksum using `shasum -a 256 -c <filename>.zip.sha256`.

- **github-updates** checks public releases in this repository about every six hours. For an immediate check use **DeepSeek Harness → Check for Updates…**. A matching release opens a prompt. Download opens the ZIP link in your browser. The app leaves installation to you.
- **official-ui** keeps the upstream desktop code and omits this repository’s update checks.

The alerts build reads public GitHub release metadata, including prereleases. If the API fails it tries the public Atom feed and asset listing. It compares the DSH version and Intel build number, then requires the matching `github-updates` ZIP. It sends no chats, plugin list or GitHub token. An upstream release alone cannot trigger this alert.

Before changing versions, check plugin compatibility, finish background tasks, quit the app and back up the application and data. Follow the [Intel Mac installation steps](../../../README.md#downloads). Both editions share upstream data locations. The ZIPs contain no community plugins.

## Build both editions

Use an Intel Mac with Xcode and its command line tools, Git, Node.js 24 x64, pnpm 11.28.5, Python 3, ripgrep and the [upstream build prerequisites](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.3/apps/desktop). Run from the repository root. Use a fresh directory for each build.

```sh
work="$(mktemp -d)"
cp -R distribution/macos/intel-rc3/. "$work/"
cd "$work"
sh build.sh
```

The script checks out [the upstream rc.3 tag](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.3), verifies the pinned npm helper against the source digest and signing team, and builds the official frontend. It removes local build paths from generated files and checks the runtime inventory. The alerts edition replaces the main-process update logic during bundling. The script compares both archives, checks the extracted runtime and writes ZIPs and SHA-256 files to `output/`. Build times and signatures can change local checksums.

## Publish an eligible update

Use a public release tagged `desktop-v0.3.0-rc.3.intel.1` with `deepseek-harness-0.3.0-rc.3-mac-x64-github-updates-unsigned.zip` for this build. Drafts, earlier versions and missing or renamed assets do not qualify. For a new upstream release, update the pinned inputs, review the two desktop transformations, run the tests and verify the ZIP before publishing. For another build of the same version, increment `revision` in `trial/intel-releases.mjs` and the matching tag suffix.
