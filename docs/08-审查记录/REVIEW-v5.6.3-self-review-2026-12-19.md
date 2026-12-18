# REVIEW v5.6.3 自我审查报告（用户视角）

> 审查版本：**5.6.3**（CI 候选 #7 —— macOS 容量 cancelled 自动补跑）· 审查日期：2026-12-19
> 审查人：AI 自我审查（独立完成，不参考其他审查者；按 `AGENTS.md` 提交前自查第 12 条方法论）
> 审查视角：**用户视角四问**（`AGENTS.md` 版本强制工作流第 6 步）——① 第一次就跑通？② 失败怎么办？③ 退出是否体面？④ 新手能否上手？
> 方法论：**读数只认盘上实测**；每条结论附出处，能在 [`11-手工测试结果/v5.6.3-test-result.md`](../11-手工测试结果/v5.6.3-test-result.md) 里对拍。
> 关联：[`07.15-手工测试报告-v5.6.3.md`](../07.15-手工测试报告-v5.6.3.md) · [`16-CI容量补跑-macOS.md`](../16-CI容量补跑-macOS.md) · [`TASKS.md`](../03-开发计划与任务/TASKS.md) · 执行日志 [`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md) · 上一份自审 [`REVIEW-v5.6.2-self-review-2026-12-18.md`](REVIEW-v5.6.2-self-review-2026-12-18.md)

---

## 〇、审什么

**本版无产品行为改动**（`src/` 只动 `src/version.ts`）。本版交付的是**修 CI 噪音的自动化**：
「macOS job 因 GitHub runner 容量 `cancelled`（`runner_name` 空 / `steps` 0）时自动 `rerun --failed`，上限 2 次」。
所以「用户视角四问」这一轮要落在**维护者视角**：这东西第一次会不会跑歪？失败会不会静默？它会不会把真红洗掉？
新手（下一个来改 CI 的人）看不看得懂判据在哪？

| 本版交付物 | 判为哪一类 |
|---|---|
| `.github/workflows/macos-rerun.yml` | CI 接线（`workflow_run` / `CI` / `completed`，`if:` 限 push→main + failure + `run_attempt == 1`） |
| `scripts/lib/macos-rerun.mjs` + `.d.mts` | 判据唯一实现（纯函数 `decideRerun` + 可注入的 `driveReruns`） |
| `scripts/macos-rerun.mjs` | 入口（只读/动作靠 `--apply` 分开；退出码 0/1/2/3 分档；写 Step Summary） |
| `tests/scripts/macos-rerun.test.ts` | 38 条判据（D 判据 / E 驱动 / F YAML 护栏 / G CLI 回放） |
| `docs/16-CI容量补跑-macOS.md` | 方案 + PAT 设置步骤 + 失败面 + 已知边界 |

---

## 一、第一次就跑通？—— **判据层是（离线回放 4 个真 run）；端到端还没跑过（如实记）**

- 38 条用例一次跑绿（`38 passed (38)`，`Duration 1.10s`）。
- **用 4 个真实 run 的 jobs JSON 离线回放，判定全对**：
  - `50339751584`（macOS 容量 cancelled）⇒ `rerun / capacity-cancelled`
  - `50140198849`（windows failure）⇒ `skip / real-failure`
  - `50341425568`（三平台全绿）⇒ `skip / all-green`
  - `50109165017`（attempt 3）⇒ `skip / all-green`；同 run 用 attempt 1 的 jobs + `--run-attempt 3` ⇒ `skip / max-attempts`
- **端到端真机还没跑**（如实记，`07.15` §五 C1）：它只在「CI 以 failure 收场」时触发；本轮 push 的 CI 若三平台全绿，
  这个 workflow 的 `if:` 不成立、直接 skip。**再加上 secret `MACOS_RERUN_PAT` 本地没法代配**（C2）。
  ⇒ 我**不能**声称「已实测自动重跑生效」；能声称的是「判据在真实数据上判对 + 动作层在有替身的 GST 里测过 + 失败面 fail-closed」。

## 二、失败怎么办？—— **每一种失败面都会红并说人话（不静默）**

| 失败 | 行为 | 屏幕 / Summary | 用例 |
|---|---|---|---|
| secret 为空 | exit 1 | `::error … 缺 PAT：… MACOS_RERUN_PAT 为空 …` | G6 |
| PAT 403/401 | exit 1，**只 POST 一次** | `::error … 401/403 —— 多半是 secret … 过期或权限不足` | E6 / E9 |
| 读不到事件 / 无 `run_attempt` | exit 3 | `::error … 读数无效：…` | G5 |
| 无 `verify` job | `invalid`（exit 3） | 同上 | D5 |
| 未推进（rerun 没生效） | exit 1，fail-closed 停 | 报错带「未推进」 | E7 / M5 |
| watch 超时 | exit 1 | `watch 超时（等了 Ns …）` | E8 |
| 用法错（`--watch` 没配 `--apply`） | exit 2 | `macos-rerun: …` | G4 |

**一条批判性自问**：这些「红」会不会打扰人？——本 workflow 只在 `CI` 以 `failure` 收场时才跑，
所以它红的时候本来就是「已经在看红的 run」；平时不出现噪音。

## 三、退出是否体面？—— **是（分档退出码 + 不重试不循环）**

- 退出码四档：`0` 判定完成 · `1` 动作失败 · `2` 用法错 · `3` 读数无效（不合并成 1 —— AGENTS「退出码分档」同源）。
- **不循环**：POST 失败不重试（E6）；`run_attempt` 未推进 → fail-closed 停（E7）；watch 超时 → 停（E8）；
  上限 2 次（D6 / E3：POST 恰好 2 次，attempt 3 起停）。`concurrency` 按 run id 串行 + `cancel-in-progress: false`。

## 四、新手能否上手？—— **是（判据在三处可读，PAT 步骤写全）**

- 判据唯一实现 `scripts/lib/macos-rerun.mjs`（文件头有判据表 + 「为什么能重跑 cancelled」的实测依据）；
- YAML 头注释写明「判据在脚本里，本文件只做接线」+「PAT 必须」「上限怎么算」「为什么只看 attempt 1」；
- `docs/16` 给了 PAT 的**逐步**设置（fine-grained、最小权限、90 天、secret 名字）；
- 本地可只读回放（`--jobs-file`，且与 `--apply` 互斥，防误发动作）。

---

## 五、自审新发现（逐条）

| # | 发现 | 依据 | 处置 |
|---|---|---|---|
| **1** | **「给假时钟」这个替身自己会把 worker 撑爆**：第一版用例里 `now: () => 0`（常数时钟）+ `sleep: async () => {}` ⇒ watch 的 `now()-t0 > maxWaitMs` 永不成立 ⇒ 有一条用例写歪就**死循环**到 4GB OOM（实测：`FATAL ERROR: Ineffective mark-compacts near heap limit`，vitest worker 崩） | 首次 `npx vitest run tests/scripts/macos-rerun.test.ts` 输出（本轮实测） | ✅ 抽 `fakeClock(step)`（每次 sleep 让时钟前进），全部 watch 用例改用它；**并把这条写进用例注释**（下一个人加 watch 用例时会看见） |
| **2** | **否定面断言必须先剥 YAML 注释**：`expect(wf).not.toContain('continue-on-error')` 第一版就红 —— 红在**头注释**那句「不加 continue-on-error（那等于 abandon 掉 macOS 这道门）」。注释是理由、合法 | `npx vitest run` 首次跑：F2 / F3 两条红 | ✅ 加 `stripYamlComments()` + **F0 探针通电**（先证明全文确实含这个词、剥完才不含）；F3 的 `actions: write` 同理 |
| **3** | **watch 的「未推进」原来是一条死分支**：`waitForAttemptComplete` 只在 `run_attempt >= detectAttempt && completed` 时返回 ok ⇒ 后面那句 `if (attempt <= prevAttempt) …` 永远走不到 | 读自己写的实现时发现 | ✅ 删掉死分支；改成超时返回里带 `stalled` 标记与「未推进」措辞，E7 断这个 —— **删了死代码，判据仍然有牙**（M5 验证） |
| **4** | **`docs/16` / `scripts/lib/macos-rerun.mjs` 不在 `check-doc-links` 活文档清单里**（19 个） | 读 `scripts/lib/doc-links.mjs` 的 `DEFAULT_LIVE_DOCS` | ✅ 如实记在 `07.15` §五 C3（doc-links 的已知边界：清单外新增活文档抓不到）；`docs/16` 的链接本轮靠 TASKS.md 被活文档引用而**间接受检** |
| **5** | **写死的前向链接会被闸门抓住**（真发生了）：先在 TASKS.md 写了 4 条指向 `07.15` / `REVIEW-v5.6.3` / `11/v5.6.3-test-result.md` / 执行日志的链接，文件还没建 ⇒ `npm run verify` 的 doc-links 用例**立刻红**（`dead=4`） | `node scripts/check-doc-links.mjs` ⇒ 4 条 DEAD + TASKS.md:79 | ✅ 把 4 个文件按名建出来（正文按计划写完）⇒ 复跑 `dead=0`。**这条是闸门按设计工作**，如实记 |
| **6** | **上限按 `run_attempt` 计 ⇒ 人工重跑也占额度** | 实现即如此（`reranSoFar = run_attempt - 1`） | ✅ 写进 `docs/16` §八 边界 3（不是缺陷，是口径）；若将来要「只算自动化重跑」就得自记账 + 存取 state，权衡后不做 |
| **7** | **本轮拿不到「端到端真机读数」+ secret 本地配不了** | 看板 / 07.15 §五 C1/C2 | ✅ 如实记为未完成的验证闭环；**没写成「已实测生效」** |

## 六、方法论四问（`AGENTS.md` 第 12 条）

| 问 | 答 |
|---|---|
| i18n 文案层沿数据流追踪 | 本版**无用户可见文案**（全是 dev/CI 侧；`src/` 只改 `VERSION`）；脚本输出是给维护者看的英文/键值，中文说明留在文档里 |
| 全项目同类模式扫描 | 扫了「绝对毫秒断言 / `continue-on-error` / 其它 autorerun」：`git grep "continue-on-error"` 全仓 0（新 workflow 头注释里有一处**词**，F0 已证明剥注释后为 0）；无第二个 autorerun workflow |
| 追问控制流语义 | 追问了「rerun 之后 GitHub 会不会再发一次 `workflow_run`」——**文档明确说 `requested` 活动类型在 re-run 时不触发**（本机 curl GitHub 文档核实），但仍用 `run_attempt == 1` 双保险；并追问了「`rerun-failed-jobs` 到底重跑谁」——用 run `50109165017` 的 per-attempt 数据实测（attempt 2 里 ubuntu/windows 的 `started` 未变） |
| 区分当前正确 vs 模式脆弱 | 脆弱点已记：① `verify` 是**按 job 名前缀**判的，ci.yml 改 job 名就失明（`docs/16` §八 1）；② `if: run_attempt == 1` 依赖 `workflow_run` 负载带 `run_attempt`（本轮实测 API 有该字段；若 GitHub 改形状 ⇒ `conclusion` 条件仍成立但 `run_attempt` 缺失会让 job skip ⇒ 偏保守方向，不会误重跑） |

## 七、结论

**PASS（可发版）**：判据有牙（38 条 + M1–M6 变异探针 + 4 个真 run 离线回放）、失败面 fail-closed 且可归因、
上限按 `run_attempt` 节流、`continue-on-error` 与「砍 macOS 覆盖」两条禁招都有否定面用例钉死。

**没做到的，如实记（不假装）**：端到端真机读数要等下一次 CI failure；secret `MACOS_RERUN_PAT` 需用户在 GitHub 配。
两者都写在 `07.15` §五 与看板 #7 状态格里。