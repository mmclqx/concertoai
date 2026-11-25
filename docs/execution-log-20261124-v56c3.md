# 执行日志 · v5.6 候选 3 收尾（2026-11-24）

> 任务：`instruction-state` 第 ③ 步（`App.tsx:275` 角色标签进 i18n）+ 第 ④ 步（三环境 verify / README 回填 / 看板翻状态）
> 基线 `286f5b8`，本轮起点 `1401a2f`（② 括号已完成）
> 关联：`TASKS.md` v5.6 候选队列第 3 行 · 前序日志 `execution-log-20261122-v56c.md`

---

## 一、第 ③ 步：消息角色标签进词典（`5b0a60f`）

| 项 | 读数 |
|---|---|
| 改的源 | `src/i18n/zh.ts` / `src/i18n/en.ts` 各 +3 键（`ui.roleUser` / `roleAssistant` / `roleTool`）；`src/ui/App.tsx` 的 `MessageLine` 与「工具名为空」兜底 |
| 新增用例 | `tests/ui/role-labels-i18n.test.tsx` 4 条（zh 同源 / en 否定面 / 词典契约 / 探针通电） |
| 前置判据 | `check --step 3` ⇒ `PASS C3`（`App.tsx` 无 `'你'/'助手'/'工具'` 字面量且三键仍在 zh 词典） |
| 定向用例 | `tests/ui` + `tests/i18n` **32 文件 / 314 用例**全绿 |
| typecheck | `tsc --noEmit` 0 错 |
| lint | 修掉② 遗留的 `organizeImports` 红后，412 文件无问题 |

### 变异探针 M1（已实测）

注入：`prefix` 改回 `'你' / '助手' / '工具'` 硬编码（`.tmp-v56c3-mut.mjs on`）

| 结果 | 读数 |
|---|---|
| 红的 | **2/4**：`★ en：屏上是英文标签…（否定面）` + `探针通电` —— `expected ' 你 … Tool…' to contain 'You'` |
| 绿的 | `★ zh` 那条**仍绿**（zh 字典值就是中文，改回硬编码在 zh 下无法区分）⇒ **en 否定面不可省** |
| 还原 | `sha 3be55a9b08af` 与基线一致，4/4 复绿 |

### 尺子自己坏了两次（如实记）

1. **假红**：第一版注入用 `node -e` 内联替换，换行转义被 cmd 与 JS 双吃 ⇒ 文件里留下字面量反斜杠-n（语法错）。「红」但红在编译错误上 = 假红。改成独立脚本 `.tmp-v56c3-mut.mjs`，并**断言注入后字节数必须变化 + 拒绝含字面量反斜杠-n 的结果**才算出证。
2. **还原分支写反**：同一脚本 `off` 分支第一版把 `from` 写死成注入后的文本 ⇒ 还原时报「注入点未命中」。它是 **fail-closed**（拒绝写盘、没写坏文件），已修并在脚本里留注释。

---

## 二、第 ④ 步：三环境 verify

| 环境 | 测试文件 | 用例 | 结论 |
|---|---|---|---|
| 默认 | 201 | 2906 | ✅ 全绿 |
| `CONCERTOAI_AGENT=concertoai-loop`（`npm run verify`，含 build/lint/typecheck/check:tests） | 201 | 2906 | ✅ 全绿 |
| `LUMEN_LOCALE=en`（第一次） | 200 绿 / 1 红 | 2905 / 2906 | ❌ **1 红**：`tests/cli/commander-errors.test.ts`（`en.stderr` 为空） |
| `LUMEN_LOCALE=en`（补 message 后复跑 ×2） | 201 | 2906 | ✅ 全绿 |
| **终态**：`instruction-state update --set-status done` 现跑 7 条判据 | — | — | ✅ **7 条全部 exit 0**（含 C4a/C4b/C4c 三次 verify 各现跑一次，head=`150bbe2`） |

基线对照：`198 文件 / 2894 用例` ⇒ 本轮 **+3 文件 / +12 用例**（① 4 + ② 4 + ③ 4），逐笔对得上。

### 那次红：如实记录，不用「重试」抹平

- **形态**：`AssertionError: expected 0 to be greater than 0`，失败在「六种错误形态逐条双向断言」的第 3 条断言（`en.stderr.trim().length > 0`）。
- **为什么当时无法归因**：那条断言**没有 message**，屏上既看不出是哪条命令，也分不清「产品没打印」还是「子进程没起来」（`runCli` 在 spawn 失败时 `status = -1`、stderr 空）。
- **补的判据（不是补的重试）**：把「命令原文 + 退出码」写进断言消息，并注明 `-1` = 子进程未正常起来。下次再红必点名。
- **为什么采用「可归因」而不是「自动重试」**：重试会让 `status === -1` 与「产品真的没输出」在日志里长得一模一样（AGENTS：吞成 0/绿 = 把真话换成假话）；而单跑与前后两次全量复跑均绿 ⇒ 现有证据只支持「偶发、负载相关」，**不足以**宣称产品缺陷，也不足以宣称已修。
- **边界（不假装）**：本机 3 次 en 全量的读数是 1 红 / 2 绿；「偶发率」这个数太小，不能当统计结论。

---

## 三、文档回填

| 文件 | 改了什么 |
|---|---|
| `README.md` 状态行 | `2894 用例 / 198 测试文件` ⇒ **`2906 用例 / 201 测试文件`**（版本号仍是 v5.4.0，**未 bump**——发版是另一件事，见候选 5 / 下一次发版） |
| `docs/03-开发计划与任务/TASKS.md` | v5.6 候选 3 行：裁决格 + 状态格都翻 ✅（**不能只改正文**，2026-11-14 那次误读的教训）；顶部「最后更新」加本轮一段；「这两条当初为什么没塞进 v5.6」的后续括注同步 |
| `docs/03-开发计划与任务/v5.4-v5.6-iteration-log.md` §九 | 候选 3 从「卡在选择」改 ✅ 并写三笔提交；「README 用例数已是 2894/198」⇒ **2906/201**（否则下一轮读文档会与 README 打脸） |
| 本文件 | 三环境读数 + 探针 + 两次尺子故障 |

---

## 四、收尾时发现的第二个问题：全量「偶发红」是**超时**，不是产品错

这一步本该只是「跑三次 verify」，结果跑了 **十几次**。如实记，因为「重跑到绿」有坑。

### 4.1 现象链

| # | 观察 | 推断 | 是否成立 |
|---|---|---|---|
| 1 | 第一次 `LUMEN_LOCALE=en` 全量红 1 条（`commander-errors` 的 `en.stderr` 为空），单跑 12/12 绿 | 偶发、负载相关 | 成立，但**当时无法归因**（断言无 message） |
| 2 | 补 message 后 en 全量复跑 ×2 全绿 | 想收工 | **危险**：这正是「重跑到绿」 |
| 3 | `instruction-state` 的判据又红两次（C4c / C4b），证据文件只有一行「退出码=1」 | 判据不可诊断 | 成立 → 候选 7 |
| 4 | 自己连跑 6 次全量：第 4 次红在 `instruction-state-show` 的 `Test timed out in 5000ms` | 是超时，不是断言 | 成立 → 候选 6 |
| 5 | 写并发探针（两个全量同跑）复现：`doctor-readonly` 3 条超时 → 治 → `githooks` 3 条超时 → 治 → `instruction-state` + `handoff-wiring` → 治 | 「修一个冒一个」 | 成立，共 **6 个文件** |

### 4.2 治了什么（判据一律不变）

| 文件 | 阈值 | 依据 |
|---|---|---|
| `tests/scripts/instruction-state-show.test.ts` | 30s | 单进程满载下第 4 次全量红 |
| `tests/cli/doctor-readonly.test.ts` | 60s | 并发探针下 3 条同红 |
| `tests/scripts/githooks.test.ts` | 60s | 并发探针下 3 条同红 |
| `tests/scripts/instruction-state.test.ts` | 60s | 并发探针下 1 条红 |
| `tests/cli/handoff-wiring.test.ts` | 60s | 并发探针下 3 条红 |
| （`tests/cli/commander-errors.test.ts`） | 30s | 2026-11-05 既有先例，未动 |

治完后**并发探针 4 次全绿**（2 轮 × 2 个全量同跑，比判据的串行环境更狠）。

### 4.3 尺子坏了两次（同一类：注入/扫描口径太窄）

1. **扫描口径**：登记候选 6 时只找 `spawnSync(process.execPath` ⇒ 漏掉 spawn `git` / `npx`
   的文件（`githooks.test.ts` 就这样漏了），看板一度写「剩 9 个」。按宽口径重扫是
   **19 个 / 已治 6 / 剩 13**，已改正并留痕。**错的清单比没有清单更坏**。
2. **一次手误**：编辑 `githooks.test.ts` 时误删了 `HOOK_PATH` 常量（随后 `typecheck` 立刻红），
   已还原 —— 记下来是因为「删一行看着无害」正是这类改动的高频翻车点。

---

## 五、未做 / 边界

1. **候选 5**（非 deepseek provider 传 `auto` 原样透传）仍未开工，用户已选取向 ①，**本轮未夹带**。
2. **候选 6 剩 13 个文件**未动（`spawner` / `verbs-guard` / `endpoint-unreachable` / `missing-key` /
   `preflight` / `auto-low-option` / `check` / `freeze` / `help` / `review` / `auto-approve` /
   `suggestion` / `platform-e2e`）—— 它们还没被实测咬到，按「只治有证据的」不夹带；
   「逐文件加 vs 全局 `testTimeout`」的口径选择待用户裁决。
3. **候选 7**（判据失败时吞掉 verify 输出）只登记未改：改判据属工具行为变更，
   需 `--supersede-criterion --approved-by user`。
4. `src/loop/context.ts:239` 的 `助手` / `工具结果` / `系统` 是**发给模型的摘要 prompt** 里的
   分隔前缀，不是屏幕文本 —— 不在本候选范围（改它会动模型输入）。
5. `package.json` 版本号仍是 **5.4.0**：v5.5 / v5.6 的修复尚未落成版本，发版另行排期。
