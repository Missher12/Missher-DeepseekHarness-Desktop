# DSH plugin directory

English | [中文](README.zh.md)

[Repository home](../README.md) · [Installation](../docs/cookbook/install-cordis-plugins.md) · [Development](../docs/cookbook/build-cordis-plugins.md)

![DSH recommended plugins · brand illustration](../docs/images/plugins-cover.png)

For rc.4 we recommend **11 public plugins**. The source catalog retains historical projects. The install set excludes Superagent and private projects.

<a id="install-recommended-plugins"></a>

## Install the recommended set in one agent chat

Give an agent the main repository URL and the prompt below. The [public install manifest](install-set.json) lists published Release `.tgz` packages for the 11 recommended public plugins. Existing plugin instances, settings and data are preserved.

> Read `https://github.com/Missher12/Missher-DeepseekHarness-Desktop/blob/main/plugins/install-set.json`.
> Install or update the 11 recommended public plugins in my current DSH installation in this chat.
> Check each repository for newer stable Releases with a matching `.tgz`; prefer a newer Host-compatible release,
> otherwise use the verified package listed. Check package identities and versions; keep Memory on its current native release line.
> Prefer the Host's native plugin manager and update existing instances while preserving settings, sessions, memory and learning data.
> Keep the same or newer installed versions without reinstalling or downgrading. Exclude private Media@Missher Ego.
> Load updates as the Host requires without force-quitting an active application.
> Report each installed version, enabled and loaded state, and any failure, missing capability or pending restart.

The following plugins loaded on isolated rc.3 and rc.4 desktop hosts on Intel macOS. Update installed copies of Focus, Guard, Context Manager and Project Ops before upgrading the desktop app. Guard supports Windows and macOS.

<!-- plugin-visual-guide -->
## Choose plugins visually

The diagram includes historical projects. Use the list below for current releases.

![12 public plugins grouped by purpose](../docs/images/plugin-map.en.svg)

These groups describe capabilities, not runtime dependencies. Private Media@Missher Ego is installed separately. Start with the capabilities your current task needs, then adjust other settings when useful.

| Goal | Start here | Inspect next |
| --- | --- | --- |
| Continue a long task and retain context across chats | Context Manager for the current conversation; Memory Native for lasting facts and sources | Read the summary or source text and verify scope and current facts |
| Organize tasks and deliverables | Focus guides execution and Project Ops tracks files | Open the delivered files to verify results |
| Process files and verify execution | Guard checks the executor, directory and explicit input list | Read per-item results, including failures and unresolved items |
| Improve reading and understand usage | Output Renderer adjusts layout; Reasoning Effort selects declared model levels | Usage Statistics shows activity; Dashboard links to sessions needing attention |

For example, ask for a read-only project review with source references, then check the findings against the original files.

Each plugin repository includes an illustrated usage guide with steps, examples, result checks and settings advice. Flow diagrams and scene illustrations are labeled; existing screenshots retain their version context.
<!-- /plugin-visual-guide -->

<a id="public-plugins"></a>

## Recommended plugins (11 public)

| Plugin | Purpose | Access | Release |
| --- | --- | --- | --- |
| [Memory Native](https://github.com/Missher12/Missher-DSH-Memory-Native) | Cross-session memory, search and source-linked recall | Public | [2.0.3](https://github.com/Missher12/Missher-DSH-Memory-Native/releases/tag/v2.0.3) |
| [Context Manager](https://github.com/Missher12/Missher-DSH-Context-Manager) | Context, usage, pre-request and idle compaction | Public | [1.0.17](https://github.com/Missher12/Missher-DSH-Context-Manager/releases/tag/v1.0.17) |
| [Usage Statistics](https://github.com/Missher12/Missher-DSH-Usage-Statistics) | Cross-session usage, activity and rankings | Public | [1.0.5](https://github.com/Missher12/Missher-DSH-Usage-Statistics/releases/tag/v1.0.5) |
| [Output Renderer](https://github.com/Missher12/Missher-DSH-Output-Renderer) | Reading layouts, reasoning and tool details, typography and streaming effects | Public | [1.3.2](https://github.com/Missher12/Missher-DSH-Output-Renderer/releases/tag/v1.3.2) |
| [Session Bridge](https://github.com/Missher12/Missher-DSH-Session-Bridge) | Session IDs, cross-session messages, scratch workspaces and archived-session management | Public | [1.2.2](https://github.com/Missher12/Missher-DSH-Session-Bridge/releases/tag/v1.2.2) |
| [Reasoning Effort](https://github.com/Missher12/Missher-DSH-Reasoning-Effort) | Supported reasoning levels and inline model controls | Public | [1.0.17](https://github.com/Missher12/Missher-DSH-Reasoning-Effort/releases/tag/v1.0.17) |
| [Project Ops](https://github.com/Missher12/Missher-DSH-Project-Ops) | Project tasks and files, artifact previews and file locations | Public | [1.1.4](https://github.com/Missher12/Missher-DSH-Project-Ops/releases/tag/v1.1.4) |
| [Focus](https://github.com/Missher12/Missher-DSH-Focus) | Research, writing, data, files and app tasks, with dedicated development workflows | Public | [0.8.1](https://github.com/Missher12/Missher-DSH-Focus/releases/tag/v0.8.1) |
| [Dashboard](https://github.com/Missher12/Missher-DSH-Dashboard) | Session status, Token trends, goals and Superagent overview | Public | [0.4.9](https://github.com/Missher12/Missher-DSH-Dashboard/releases/tag/v0.4.9) |
| [MSE Learning](https://github.com/Missher12/Missher-MSE-Learning) | Standing corrections, failure lessons and learning consolidation | Public | [2.0.3](https://github.com/Missher12/Missher-MSE-Learning/releases/tag/v2.0.3) |
| [Guard](https://github.com/Missher12/Guard) | Windows/macOS shell checks, reliable file batches and Office document operations | Public; Windows and macOS | [0.6.10](https://github.com/Missher12/Guard/releases/tag/v0.6.10) |

## Rust cores in local trials

Five plugins use Rust for specific local operations in their DSH trial builds. Public installation packages are listed in each repository's Releases and in the [bulk install manifest](install-set.json).

| Plugin | What Rust handles |
| --- | --- |
| Guard | Batch text replacement in large files |
| Memory Native | Rebuilding the local lexical index |
| Usage Statistics | Aggregating usage across sessions |
| Work Dashboard | Summarizing token usage for each session |
| MSE Learning | Reading pages of learning entries for recall |

## Media@Missher

[Media-Missher-Ego](https://github.com/Missher12/Media-Missher-Ego) is the current media entry and remains private. It uses ego lite for Bilibili, Xiaohongshu, Douyin, Weibo and X, with incremental consolidation, resumable runs, historical comparisons and local exports. Its delivery notes own DSH integration and installation instructions.

## Community directory

[Plugin Catalog](https://github.com/Missher12/Missher-DSH-Plugin-Catalog) is a community-directory collaboration copy for discovering and submitting plugin entries. The projects above are the current Missher entries.

<a id="current-source-snapshots"></a>
<a id="release-and-version-compatibility"></a>

## Versions and installation

<a id="download-all-plugins-with-an-agent"></a>

### Download source repositories only

The [machine-readable catalog](catalog.json) lists 13 independent Missher plugins, including 12 public repositories and 1 private repository. The desktop host and community directory are separate projects. Guard supports Windows and macOS; Linux and Linux-hosted WSL are skipped. Follow its Host and Node requirements.

Give an agent this repository URL and ask: “Read `plugins/catalog.json`. Clone every listed plugin into a new directory using its `sourceRef`, and report the downloaded branch and commit. Keep existing installations, settings and data. List any repository that cannot be accessed; do not report a partial download as complete.” The agent needs Git; Media-Missher-Ego additionally requires repository access.

This prompt downloads source only. Use the [recommended install entry](#install-recommended-plugins) above to install the full set. For an installable package, follow the corresponding project's build or Release instructions; a newer development branch does not imply a matching Release asset exists. The catalog names branches rather than fixed versions, so read each downloaded `package.json` for its actual version.

Choose versions from each project’s release records and installation guide. Development branches, released packages and the loaded version in the current application are separate records; source updates do not replace plugins in daily DSH automatically. Each project documents minimum Host capabilities, verified targets and limitations.

Only Media-Missher-Ego requires an authorized GitHub account. Settings, sessions, memory, learning libraries and collected data remain in their respective runtime environments.

The [older plugin-set manifest](../distribution/plugin-set.json) and [early repository record](../cordis-repositories.json) retain versions and checksums from their original releases; use the projects above for current plugin choices.
