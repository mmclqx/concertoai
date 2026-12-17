# 2026-12-17 CI windows 上 biome 417 errors —— .gitattributes 第一行带引号，规则从未生效

## 问题描述

- **现象**：`windows-latest` 的「Run `npm run verify`」在 `biome check src tests` 报
  `Checked 417 files in 1016ms. No fixes applied.` / **`Found 417 errors.`**，全是
  `× Formatter would have printed the following content`、diff 行尾是 `␍`；`typecheck` / `check:tests` /
  `vitest` **根本没跑到**（`build` 过了、`lint` 短路）。本机 Windows 复现不了（本机工作区一直是 LF）。
- **环境**：`windows-latest` runner（`core.autocrlf=true`）；ubuntu / macOS 绿。
- **来源**：CI 候选 #1 批 C（`execution-log-20261217-2305.md` §二 / §三 / §四）。

## 根因分析

- **直接原因**：windows runner 的 `core.autocrlf=true` 把文本文件 checkout 成 CRLF，而 Biome 的
  `lineEnding` 默认要 LF ⇒ 417 个 ts/tsx 全判 format 错。
- **深层原因**：仓库**早就想用 `.gitattributes` 管这件事**，但第一行写的是
  `"* text=auto" `（**带引号 + 行尾多一个空格**）——git 不把这些引号当转义、不认这条规则，**而且不报错**。
  实测 `git check-attr text eol -- src/cli/index.ts`：修前 `text: unspecified` / `eol: unspecified`，
  修后 `text: auto` / `eol: lf`。⇒ 「写了 `.gitattributes`」被当成了「换行已经被管住」。

## 解决方案

- **修复方式**：`.gitattributes` 第一行改 **`* text=auto eol=lf`**（保留 `.githooks/* text eol=lf`，加 8 行注释说明）。
  **不动** `biome.json`（`lineEnding` 默认就是 lf，要修的是 checkout）、**不动** `ci.yml`、**不动** `testTimeout`。
  不做 renormalize：`git ls-files --eol` 索引侧 **866/866 全是 lf**（不需要）。
- **判据（仓库外 clone 探针 `.tmp-c-clone-probe.mjs`：`git clone --no-checkout` + `core.autocrlf=true` + `checkout <ref>`）**：

  | ref | `src`/`tests` ts/tsx 含 CRLF | `biome check src tests` |
  |---|---|---|
  | 修前 `38e5dd4` | **416 / 416** | exit 1，`Checked 417 files` / **`Found 417 errors`**（与 CI 日志逐字同形 ⇒ 探针通电） |
  | 修后 `2b6e408` | **0 / 416** | exit 0，`Checked 417 files`，无 Found 行 |

- **涉及文件**：`.gitattributes`（提交 `2b6e408`）；日志 `docs/execution-log-20261217-2305.md`。

## 经验教训

- 本机绿 ≠ 平台绿：`core.autocrlf=true` 机器的 checkout 形态只能在**仓库外 clone 探针**里复刻，
  别拿本机工作区当证据。
- 配置文件里带引号 / 带尾空格的值，git **静默不认**——改完要用 `git check-attr` 自证，不要用「文件里有这行」当判据。
- 「lint 报一堆 format 错」先问 checkout 形态，不要先怀疑代码。
- **是否需要更新规范**：❌（`AGENTS.md`「换行符规则」第 2 条已写「统一为 LF，由 `.gitattributes` 控制」；缺的是自证手段，记在本条）

## 相关链接

- 执行日志：`docs/execution-log-20261217-2305.md` §二–§四
- 提交：`2b6e408`（`.gitattributes`）；看板 `docs/03-开发计划与任务/TASKS.md`「CI 候选队列」第 1 条
