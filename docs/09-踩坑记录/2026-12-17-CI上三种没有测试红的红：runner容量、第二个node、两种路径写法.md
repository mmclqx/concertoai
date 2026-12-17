# 2026-12-17 CI 上三种「不是测试红的红」：runner 容量、第二个 node、两种路径写法

## 问题描述

CI 三平台矩阵长期红（自 **2026-08-09** 起没绿过，最近 100 次 run 全是 `failure`）。逐层拆开后，
其中**三类与测试代码的正确性无关**，但外观和「测试红」一模一样：

| 类 | 外观 | 真身 |
|---|---|---|
| **a** | macOS job `cancelled`（整个 job 红） | GitHub macOS arm64 **容量**：`runner_id: 0` / `runner_name: ""` / **`steps: []`**，annotation `The job was not acquired by Runner of type hosted even after multiple attempts` + `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.` |
| **b** | `tests/scripts/githooks.test.ts`「PATH 里没有 node ⇒ 静默」**三平台全红** | CI runner 的 PATH 里**还有第二个 node**（预装 nodejs + setup-node 的 hostedtoolcache）；用例只剔了 `dirname(process.execPath)` 一个目录 |
| **c** | `tests/scripts/instruction-state.test.ts`「状态文件被 git 跟踪 ⇒ exit 2」Windows + macOS 红 | **同一目录两种写法**：macOS `os.tmpdir()` 给 `/var/folders/…` 而 git 回 `/private/var/…`（`/var` 是符号链接）；Windows runner 一侧 8.3 短名 `RUNNER~1`、另一侧 `runneradmin` ⇒ `path.relative` 出 `..\..\…` ⇒ `isGitTracked` 判成不跟踪 |

## 根因分析

- **a 的深层原因**：`cancelled` 的 job 与「跑完红了」的 job 在 run 结论上**都叫 failure** ⇒ 只看
  `conclusion` 会把它当测试红。判据是 **`runner_id === 0 && steps.length === 0`**（没分到 runner、一个 step 都没跑）。
  连续 3 次同因（run 118 attempt 1/2 + run 119），第 4 次（run 118 attempt 3）拿到 runner 就**一次过** ⇒ 反证前三次没藏测试红。
- **b 的深层原因**：测试假设「Node 里 `execPath` 的目录就是 PATH 里唯一的 node」——在开发者机器上成立，
  在 runner 上不成立（两份 node）。
- **c 的深层原因**：测试拿「自己拼的路径」与「git 回的路径」做字符串比较，而两者**都没 canonicalize**。

## 解决方案

- **a**：不改代码。判读规则写进看板与执行日志；等容量恢复后 `gh run rerun <id> --failed`（run 118 attempt 3 → `success`）。
- **b**：测试侧新增 `NODE_BIN_NAMES` / `findNodeInPath` / `stripNodeDirs`（**按目录里有没有真 node 文件剔**，不按名字猜）；
  用例加「剔完 `findNodeInPath === undefined`」探针通电自证；新增 helper 自证用例（两个假 node 目录 + 一个 plain ⇒ 只留 plain）。
  变异探针：`stripNodeDirs` 回旧写法 ⇒ helper 自证用例 **1 failed**，还原 sha 一致（`c3817b6d7a69`）。
- **c**：测试侧 `fs.realpathSync.native(mkdtemp(...))`（本机实机自证：Windows 8.3 短名 `RN-PRO~2` → 长名 `rn-probe-kLCJQn`）。
- **涉及文件**：`tests/scripts/githooks.test.ts`、`tests/scripts/instruction-state.test.ts`（提交 `c5c2a95`）；
  `tests/cli/handoff-home-guard-teardown.test.ts`（同族，批 A `38e5dd4`）。

## 经验教训

- **「红了」≠「代码坏了」**：先问「runner 跑起来了吗、走了几步」（`runner_id` / `steps`），再问「哪条用例红」。
- **`cancelled` 的 job 也会把整条 run 的 conclusion 拽成 failure**——看结论要看 job 级，别只看 run 级。
- 本机单平台绿不是跨平台证据：PATH 里有几份 node、`os.tmpdir()` 是不是符号链接，都因机器而异。
- **是否需要更新规范**：✅ 已落 `AGENTS.md`「已知边界」**B7**（CI 的 macOS 读数是尽力而为，容量 `cancelled` 是缺读数不是红）

## 相关链接

- 执行日志：`docs/execution-log-20261218-0015.md` §二 / §五 / §十 / §十二、`docs/execution-log-20261217-2335.md` §三
- 提交：`c5c2a95`；看板：`docs/03-开发计划与任务/TASKS.md`「CI 候选队列」第 1 / 2 条
