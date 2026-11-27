# 执行日志 · v5.6 候选 8 / 候选 6（2026-11-27）

> 承接 `docs/execution-log-20261127-v56c7.md`。候选 8 先做（用户裁决：只加写入口 / 两笔提交），
> 之后做候选 6 剩下的 13 个文件（用户裁决：逐文件、不加全局 `testTimeout`）。

---

## 候选 8：`--followup --kind criteria` 能声明 `--must-be-tracked`

### ① 为什么只改一处

`scripts/instruction-state.mjs` 里「已入库」这一层**早就实现完了**：

| 环节 | 位置 | 本来就会做的事 |
|---|---|---|
| 判定 | `runCriterion` | 按 `mustBeTracked` 逐条跑 `git ls-files --error-unmatch`，任一未命中即该判据 fail |
| 摘要 | `digestOf` | fail 时打 `未入库：<paths>（工作区有，但 git 里没有…）` |
| 档位 | `doneProof.tiers` | `committed` 由 `mustBeTracked` 决定，没有该字段记 `not-covered` |

缺的只有**写入口**：`cmdUpdateFollowup()` 构造判据时手抄 `{ id, desc, check, expectContains, covers }`，
于是 `C4a-g1/C4b-g1/C4c-g1` 的 `mustBeTracked` 恒为 `undefined`。所以本轮**没有新写任何判定逻辑**。

### ② 改了什么

| 改动 | 内容 |
|---|---|
| `assertMustBeTracked(cid, value)` | 从 `validateCriteria` 里抽出，成为载荷 `write` 与命令行**唯一**类型口径；错误文案一字未改（既有用例仍钉它） |
| `parseMustBeTrackedFlag(raw, kind)` | `--must-be-tracked a,b` → 去空白后的数组；`null` = 没传 |
| 写入口 | `if (mustBeTracked) criterion.mustBeTracked = mustBeTracked`——**不传就不写这个键**（写 `[]` 会让 committed 档被读成「声明了但一条没覆盖」，且改变状态文件字节） |
| 三处 exit 2 | 无值（`--must-be-tracked --step 1`）/ 空项（`a,,b`）/ `--kind step|note` 同给——静默忽略 = 假的「已覆盖」 |
| usage | `update --followup … --kind criteria … [--must-be-tracked a,b]` |

### ③ 用例（`tests/scripts/instruction-state.test.ts`，+7）

| 用例 | 守的废实现 |
|---|---|
| G1 传了 ⇒ 逐项落进 `doneCriteria` 并挂到 currentStep | 「解析了但没写进去」 |
| G2 未入库 ⇒ `check` exit 20，digest **锚定** `^未入库：scripts/\.never-committed-probe\.mjs（` | 「只写不读」＋「路径截断 / 归一化错 / 报了别的文件」——**用户本轮特别加严**：不是「含『未入库』三个字」 |
| G3 已入库（`package.json`）⇒ exit 0 | 「恒红」（证明 G2 的红只因未入库） |
| G4 空项 `a,,b` ⇒ exit 2 且状态文件一字未改 | 「静默过滤空项」 |
| G4b 只写标志不给值 ⇒ exit 2 | 「无值当没传」 |
| G5 `--kind note/step` 同给 ⇒ exit 2 且文件未改 | 「静默忽略冒充已覆盖」 |
| G6 不传 ⇒ `'mustBeTracked' in c2 === false` | 「不传也写空键」（用 `in` 而不是 `=== undefined`：键存在但为空也要抓） |

### ④ 读数（实测）

| 项 | 读数 |
|---|---|
| 定向单跑 `tests/scripts/instruction-state.test.ts` | **Test Files 1 passed / Tests 114 passed**（改前 107 ⇒ +7） |
| 全量默认（`CONCERTOAI_AGENT=concertoai-loop`） | **202 文件 / 2931 用例全绿**，`Duration 86.32s`；`build / lint / typecheck / check:tests` 四步均在 vitest 之前跑完 |
| 全量 `LUMEN_LOCALE=en` | **202 文件 / 2931 用例全绿**，`Duration 86.59s`（同数） |
| 变异探针 | 见下表，**4/4 命中、无多余红** |

| 变异 | 改动 | 期待的红的用例 | 实测 |
|---|---|---|---|
| M1 | 写入口退回 4 键（=本次要修的 bug） | G1 + G2 | `2 failed / 5 passed / 107 skipped`，红在 G1、G2，**无多余红** |
| M2 | 空项静默过滤（`if (false)`） | G4 | `1 failed / 6 passed`，红在 G4 |
| M3 | 任何 kind 都接受该标志 | G5 | `1 failed / 6 passed`，红在 G5 |
| M4 | 不传也写空键 | G6 | `1 failed / 6 passed`，红在 G6 |

探针脚本 `.tmp-c8-probe.mjs` 在每次变异前断言「源码里找得到待替换片段、且替换真的改了字节」（**通电自证**），
跑完在 `finally` 里还原并比对 `sha256` 前 16 位：**before = after = `ac41139e611b3ea8`**，还原后重跑 `7 passed / 107 skipped`。

### ⑤ 同步的文档

- `docs/12-指令进度记录机制.md`：`mustBeTracked` 行补「两个入口都能声明 + 不传不写该键 + 为什么不能写 `[]`」；`update` 行补该标志。
- `docs/03-开发计划与任务/TASKS.md`：候选 8 翻 ✅（并把原来只有 4 格的表格行补成 5 格——「用户裁决」与「当前状态」分列，AGENTS.md 第 34 条 ⑤）。
- `README.md`：读数 `2924 → 2931`（`verify-guard` 会拿 README 与实测比对，不同步就会让 C4x-g1 判据红）。

### ⑥ 没做（明确不夹带）

`--followup --kind step` 的 `targets` 没有入库护栏（`--kind step` 不接受 `--must-be-tracked`）——
那是另一条缺口（「新开的步不许指向未入库文件」），本轮不碰，留待登记。
