# ConcertoAI 开发任务看板

> 最后更新：2026-12-28 22:2x（**v5.9 M2 ✅ 已完成 —— T2.2 改码 + T2.3 用例/探针 + T2.4 文档（`7b65749` + 本笔 docs-only）**：plain 卡的 detail **超 12 行就折叠**（闸门 C1：复用 `COLLAPSED_DIFF_LINES`，不新增常量）＋**plain 认 `fullDiff`**（闸门 B1）⇒ `[v]` 展开前 500 行 / 超出再一行 `diffTruncated`；新增纯函数 `renderPlainDetailLines(options, dict)`，`raw = detail.split('\n')` **不走 `parseDiff`**（原貌：逐字 / 不归一化 / 不上色 / 不挂 ⚠️）；**≤ 12 行仍单行逐字节不变**（7 条既有断言不改写）；**帧读数**：850 行 plain 初始帧 **859 行 / 86 546 字符 / 37.22ms → 19 行 / 1 694 字符 / 8.63ms**（2000 行 ⇒ 19 行 / 5.84ms）；**rich 折叠卡 17 行不变**；**改口径 1 条**（`approval-text.test.ts` 原 21 行 plain 三行 ⇒ 改成「≤ 阈值时三行原貌」+ 就近补折叠用例，注释写明边界）；**变异探针 3 枚实测**（M1 `<=`→`<` 3 failed ／ M2 删 `fullDiff` 分支 2 failed ／ M3 fold 文案写死中文 1 failed；三次还原 sha256 一致）；三环境 verify **210 文件 / 3139 用例**同数（基线 3130 ⇒ +9）；**#11 维持 ⏸ 挂起**（本项只是**可读性修改**，不宣称修好 #11）） · 上一版：2026-12-27 23:3x（**v5.9 M2 T2.1 ✅ 已完成（只读）—— plain 现状 + 阈值取证**：plain 卡 `insight=null` 八档读数（N=0/12/13/21/60/500/850/2000 **全是 3 行** `title,detail,buttons`、**0 个 fold 行**；Ink 帧 850 ⇒ **859 行 / 86546 字符 / 首帧 37.22ms**、2000 ⇒ **2009 行 / 202696 字符 / 71.51ms**）⇒ **`renderPlainLines` 把整段 detail 当一行推给 Ink、由 Ink 折成 859 行**（不是 ApprovalLine 多行）；`fullDiff:true` 在 plain 仍 3 行 ⇒ **plain 卡上「按 v 查看完整 diff」是假话**（复证 B1 理由）；**8 条被锁断言逐条现状** = 涉及 5 个测试文件 **100 passed**（`approval-degrade` / `approval-degrade-notice` / `approval-text` / `approval-integration` / `approval-modal`）；§2.3 表第 6 条（`approval-text.test.ts:100-105`，`BASE` = 21 行）**今天 3 行为绿、阈值 12 时必红**（按新口径改、不删断言）；**rich 折叠卡 17 行**（不传 intent）复跑对拍 ✓；`src/` `tests/` **零改动**（只读）；闸门 B1 / C1 理由落档；**同轮**：用户指示 ① plan/tasks 那句「先做 M1 再做 M2」已改为「**顺序已调整（2026-12-27 用户裁决）**」（plan 改原句 + tasks 补一行，两处与看板一致）；② 两笔提交已 push（`3e91c59..f6f9a5f`）） · 上一版：2026-12-27 21:0x（**候选 #11 第八次真机复现读数回填（用户读数）+ v5.9 顺序调整（用户 2026-12-27 裁决）：先修 C ② 叉（M2）再继续 A1** —— 第八次：`edit_file src/cli/slash/agent.ts` 审批框被 diff 填满、没有 `[y]` 那行、没有输入框（同第二 / 四 / 六 / 七次形态）；内存 **850 MB**（PID 15464）；`--inspect` **未带**（这次是 `npm run dev` 起的、不是 `dev:inspect`）⇒ 现场仍未抓到（八次都没带）；**QuickEdit 第八次排除**；终端类型 = **VS Code 集成终端**（本会话 env 口径）；用户判断（照录、非结论）：几乎都是 `edit_file` 大 diff ⇒ plain 不折叠把审批框顶出视野 ⇒ **C ② 叉提到 A1 之前**；**#11 维持 ⏸ 挂起**（M2 仍是可读性修改、不宣称修好 #11）；同次把看板 v5.9 段 T1.1 / T1.2 / T1.3 / M1 状态格按实况翻正（T1.2 `20bf6b2` 已落、T1.3 5 个同源测试文件 `3065515` 已提交）） · 上一版：2026-12-27 18:5x（**候选 #11 第七次真机复现读数回填（用户读数）—— 两条新读数修正旧推断**：① **内存 40 MB**（PID 14584；前六次 332 MB–1.2 GB）⇒ **「任何内存水平都可能卡死」**，「内存涨到 1 GB 才卡死」的推断作废（1.1 GB 可能只是「卡死前已经跑了很多次渲染」的结果、不是前提）；② **「滚动条滚不动」**（新读数）⇒ **整个 UI 冻结**、不只是按键无响应；形态同第二 / 四 / 六次：屏幕被 `edit_file scripts/inspect-attach.mjs` 的 diff 填满、**没有 `[y]` 那行**、**没有输入框**；`--inspect` **未带** ⇒ attach 不可行、**现场仍未抓到**（取证脚本 05:15 已就绪、这次没用上）；**QuickEdit 第七次排除**；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数，口径同上：**本会话 env、非卡死进程取证**）；**文字是否灰 = 未记录**（用户未提供、无法从环境推断 ⇒ 不当成「否」）；只登记、不改代码；`src/` `tests/` 零改动） · 上一版：2026-12-27 04:4x（**候选 #11 第六次真机复现回填（用户读数）+ `dev:inspect` 落地 + 渲染层内存泄漏两条静态排查（新机理方向，未证实）** —— ① **第六次真机复现（用户口径「第六次」）**：内存 **1.2 GB**（PID 12452）、`--inspect` **未带**、屏幕停在 `edit_file` + diff、**没有 `[y]` 那行**、**QuickEdit 第六次排除**；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数，**口径：本会话 env、非卡死进程取证**）；**文字是否灰 = 未记录**（用户未提供、无法从环境推断 ⇒ 记「未记录」、不当成「否」）；**如实记**：盘上此前只落盘到「第四次」——**第五次没有书面记录**（不重编号、不补造读数）② **`npm run dev:inspect` 已加**（`package.json`：`tsx --inspect src/cli/index.ts`，**不改运行时行为**；实跑 `npm run dev:inspect -- --version` ⇒ `Debugger listening on ws://127.0.0.1:9229/…` + `5.7.0`）③ **静态排查（只读 + 探针，`src/` `tests/` 零改动）**：**NODE_ENV 在 `npm run dev` 下 unset**（`npm run env` 130 行 / `^NODE_ENV=` **0 条**，正例对照 `NODE_ENV=production` 读到 1 条）⇒ `react` 19.2.8 / `react-reconciler` 0.33.0 走 **development** 版（`src/` 无任何 NODE_ENV 赋值 ⇒ 线上 CLI 同）；Node v22.23.2 的 `console.timeStamp` + `performance.measure` 都在 ⇒ dev reconciler 里 `supportsUserTiming = true`、`createFiberRoot` 的 HostRoot mode 恒带 `ProfileMode(2)` ⇒ 每次渲染都写 measure 条目：探针实测 **400 次重渲染 ⇒ +3602 条**（≈9 条/渲染、堆 +4.7 MB）／**4000 次 ⇒ +36002 条**（+33.1 MB，线性）；**`NODE_ENV=production` 对照 ⇒ 0 条**；Node 在 **1 000 001** 条时打 `MaxPerformanceEntryBufferExceededWarning`（**不丢弃**：1.2M 条实测全留、堆 123.5 MB），`src/` 无 `clearMeasures` ⇒ **无界**；**Ink 7.1.1 无上游 #986 补丁**（`npm view ink versions` 尾 = `7.1.0, 7.1.1, 8.0.0`；8.0.0 依赖 `quick-lru ^7.3.0`、7.1.1 无、`node_modules/quick-lru` 不存在）⇒ `ink/build/wrap-text.js:3` 模块级 `const cache = {}`（key = 整串 `text + maxWidth + wrapType`）与 `measure-text.js:2` 模块级 `Map` **无上限**（探针：唯一串 850 行 diff ×200 ⇒ **+23.8 MB ≈ 119 KB/条**；同串 ×5000 ⇒ **+0.0 MB** 正例自证）；**两条都未证实是 #11 那 1.2 GB 的成因**（可证伪判据：perf buffer 若是主因，跨 1e6 条时屏上应出现那条 Warning —— 六次复现均未记到）；读数原文见执行日志 `docs/execution-log-20261227-0445.md`） · 上一版：2026-12-26 22:3x（**v5.8 轮级产物补齐**（docs-only）—— 盘上核过：按版本号的三份**早已在盘**（`07.16-v5.7.0` ／ `11/v5.7.0-test-result.md` ／ `REVIEW-v5.7.0`，`1b3b935`）；**真正缺的两处本轮补**：① **轮级自审** [`REVIEW-v5.8-self-review-2026-12-26.md`](../08-审查记录/REVIEW-v5.8-self-review-2026-12-26.md)（按轮号命名，先例 `REVIEW-v5.7`；审整轮 M0–M6 过程 + 证据链 + 6 条轮级发现，**不重抄版本级读数**）；② **对拍缺口**：`07.16` §六 的发布链读数（shasum `c6e95a3c…` ／ `+ @concertoai/cli@5.7.0` ／ tag `3e90d31` ／ push `82aa016..1b3b935`）此前只在执行日志 §三十四 ⇒ 11 追加 **探针 10（发布后补记 · 对拍补齐）**（publish 输出逐字节选 + tag/push/registry 本轮只读复核，口径分界写明）+ `07.16` §六 对拍指引；**本轮仍 docs-only（`src/` `tests/` 零改动）**） · 上一版：2026-12-26 21:5x（**v5.9 开发计划 + 任务说明书已出（[`v5.9-dev-plan.md`](./v5.9-dev-plan.md) / [`v5.9-dev-tasks.md`](./v5.9-dev-tasks.md)，**待用户确认**）** —— 主题 = **i18n 第二批（A 桶头部 3–5 个文件，**排除 D 桶 `guide-render.ts` / `handoff.ts`**）+ C ② 叉（plain 大 diff 折叠 = **可读性修改、不宣称修好 #11**）**；**B 不动 ／ D 下一轮打包 ／ E 维持不动**（用户 2026-12-26 裁决）；三处闸门**待点**（**A** 文件集 A1 5 个 / A2 3 个 / A3 4 个 / A0 不做；**B** plain 折叠后展开途径 B1 认 `[v]` / B2 不认 / B3 不动；**C** 阈值 C1 复用 12 / C2 新常量 40 / C3 只折叠 edit）；本轮复尺 `--scope=src --json` = `ok=true` / files 202 / modules 102 / **occurrences 1048** / kinds literal 1023 + jsx-text 25 / **未引 i18n 81 模块 836 处**（对 `docs/15` §2.3 的 881 ⇒ −45 = v5.8 T3.2）；5 个候选 = `slash/agent.ts` 34 + `workflow/parser.ts` 28 + `cli/project.ts` 23 + `ui/ReviewReport.tsx` 21 + `cli/account.ts` 19 = **125 处**（迁完目标 `occurrences` 1048 → 923）；plain 现状读数引 v5.8 T2.1（850 行 ⇒ 帧 857 行 / 81 244 字符 / 首帧 86.22ms；2000 行 ⇒ 2007 行 / 190 494 字符 / 155.34ms），**`renderPlainLines` 今天忽略 `options.fullDiff`** ⇒ plain 卡上「按 v 查看完整 diff」是假话（本版一并修成真）；发版目标 **5.8.0**（minor）· 预估 **8.6h** · 基线 `2ed50b3` · 已发布 5.7.0；**本轮只写 plan + tasks（docs-only，`src/` `tests/` 零改动）**，确认 + 闸门点完才 `instruction-state write`；看板**还没有 v5.9 段**（T0.2）） · 上一版：2026-12-26 01:2x（**v5.8 M6 T6.1 ✅ 已完成 —— `@concertoai/cli@5.7.0` 已发布（用户 2026-12-26「确认发布 5.7.0」）：`npm publish` 成功（`prepublishOnly` verify **210 文件 / 3129 用例**全绿，88.41s；tarball 183 文件 / shasum `c6e95a3c…`）→ tag `v5.7.0` 打在发版提交 `3e90d31` → `git push origin main`（`82aa016..1b3b935`）+ tag 已推 → **registry 核**（不是只看屏幕）：`npm view version` **t+194s 转 5.7.0**、`dist-tags` `{ latest: '5.7.0' }`、`time.5.7.0` = `2026-12-25T17:10:21.783Z`、`versions` 尾 `5.6.2, 5.6.3, 5.7.0` → 线上包冒烟 `smoke-install --registry 5.7.0` **6/6**；**v5.8「收口」轮 M0–M6 / T0.1–T6.1 全部 ✅**；文档补记：`docs/11` 追加探针 9（发布后补记）、`docs/07.16` §六 发布后读数、执行日志 §三十四** · 上一版：2026-12-26 01:0x（**v5.8 M6 T6.1 发版轮（5.7.0）bump + 20 条发布门取证完成 —— 🔄 收尾中，等用户确认 publish**：发版号 **5.7.0**（M1 行为变更 + M3 i18n；按 plan §2.6 / 门 19）；bump 6 处（`package.json` 5.7.0 / `package-lock.json` ×2 / `src/version.ts` `VERSION='5.7.0'` / `README` 状态行 v5.7.0 + 3129 用例 / 210 测试文件 / `CHANGELOG [5.7.0] — 2026-12-26` 落版：把 `[Unreleased]` 两条 + 新写 2 条 = M3 i18n 45 条迁词典 + `es-toolkit` overrides）；**闸门 C 第二次**：`ARCHITECTURE` L3 → `v5.8 完结 · 已发布 @concertoai/cli@5.7.0`（+ §1 v5.8 子条改「已发布」）；**新发现并修**：`npm audit` 1 high（`es-toolkit` <1.53.1 `compat.template` 注入，GHSA-mc5p-3gj7-h877，路径 `ink@7.1.1 → es-toolkit@1.50.0`，运行时依赖）⇒ `overrides` 加 `"es-toolkit": "^1.53.1"` ⇒ `npm install` ⇒ 1.54.0 overridden、**audit 0 漏洞**（169 包）；三环境 verify 重跑 **210 文件 / 3129 用例**同数（默认 85.56s / `LUMEN_LOCALE=en` 85.81s / `CONCERTOAI_AGENT=concertoai-loop` 86.41s）；门 3/4 doctor 10/10；门 6/13 真 PTY 三场景 A/B/C PASS（exitCode 130 / `PTY_OK` / `CLEANED exists=false`）；门 11 变异探针（`isToolErrorContent` 恒 false ⇒ handoff.test.ts 5 failed / 29 passed ⇒ 还原 sha 一致 ⇒ 34 passed）；门 15 smoke:global **6/6**（version=5.7.0）；门 16 pack 183 文件 / 违规 0 / 分组 4·8·171；门 1/2 空；`npm whoami` = mmclqx；执行日志 §三十三** · 上一版：2026-12-25 23:4x（**v5.8 M5 T5.1 完成（docs-only；改 1 文件 `TASKS.md` 一笔一格）—— 文档欠账状态格 `⬜ 待裁决` → `⏸ 不补（用户 2026-12-21 裁决：不重建既有记录）`**：只改「文档欠账」段的状态子句 + 追加理由一句话（与 v5.7 C-1「不重建原件」同取向：事后重写的「当时报告」不是证据，是编出来的合规感）；**该段 `待裁决` / `⏳` / `⬜` 各 0 次**（改前 1 / 1 / 1）、原文其余一字不动（`git diff --numstat` = 1 增 1 删 + 头行）；**M5 里程碑 ✅ 已完成**；执行日志 §三十二** · 上一版：2026-12-25 23:2x（**v5.8 M4 T4.1 完成（docs-only；改 1 文件 `ARCHITECTURE.md`）—— ARCHITECTURE 四处改对（闸门 C：先写当前真实状态）**：① 版本行 → **v5.7 完结 · 已发布 `@concertoai/cli@5.6.3`**（M6 发布 5.7.0 后再改一次）；② §1 测试现状 `148 个测试文件、2042 个用例` → **210 个测试文件、3129 个用例**（落地时现跑三环境同数：默认 23:06 / `LUMEN_LOCALE=en` 23:08 / `CONCERTOAI_AGENT=concertoai-loop` 23:09，各 86.69s / 87.09s / 87.38s；磁盘测试文件实数 210 ✓）；③ §5 目录树 tests 计数 `152 个文件 / 2146 用例` → **210 个文件 / 3129 用例**（同读数）；④ §1 新增 `v5.6.x – v5.7` 能力条目（v5.6.1 扫描器 + `docs/15` + 第一批同源 ／ v5.6.2 渲染判据改相对比值 ／ v5.6.3 `macos-rerun` + `docs/16` ／ v5.7 收尾读数 206 / 3045 ／ v5.8 进行中）；验收 17 改点唯一 + 读回（三个锚句各命中 1 次）、`check-doc-links` exit 0（files=19 / local 151 → 154 / dead=0）、新增文本 U+FFFD = 0；**M4 里程碑 ✅ 已完成**；执行日志 §三十一** · 上一版：2026-12-25 23:0x（**v5.8 M3 T3.4 完成（docs-only；`src/` `tests/` 零改动）—— 复尺落档 + `docs/15` 进度行 + B3 登记；**M3 里程碑 ✅ 已完成**（T3.1–T3.4 全 ✅）**：复尺 `node scripts/scan-i18n-coverage.mjs --scope=src --json` exit 0 / `ok=true` / files 202 / modules 102 / occurrences **1048**（T3.2 后同值 —— 本轮 `src/` 零改动）/ `risk-rules.ts` 命中 **15**（逐条 = 15 条 `category`）⇒ 按实跑记 **60 → 15（减 45）**；`docs/15` 追加 §8.8 进度行（只追加，§六 / §八 前表不动）；B3 登记（v5.8 段新增一行：`category` 进 i18n + 写盘存稳定 id —— 将来可做、未排期）；验收 15：`docs/14` 零改动；验收 16：T3.3 已留断言（en 下 `rule.category` / `hit.category` 仍是中文稳定值）+ `git diff 82aa016..HEAD -- src/ui/App.tsx` 空；执行日志 §三十** · 上一版：2026-12-25 22:4x（**v5.8 M3 T3.3 完成（改码 4 个测试文件，`src/` 零改动）—— 测试同源 + 双语护栏 + 变异探针**：新建 `tests/core/risk-rules-i18n.test.ts`（8 条：真链路 en 零中文 / zh 正向 / 行为层整卡 + 字典契约 + B1 钉住 `category` 不进词典）；`approval-text.test.ts` / `approval-modal.test.tsx` / `approval-degrade-notice.test.ts` 三处 fixture 与整行断言改读词典（同源残留扫描 78 片段 × 215 文件 ⇒ 真残留 1 → 0，另 2 处 `'局部修改'` 是 intent 标签撞词假阳性）；`risk-rules.test.ts` / `approval-insight.test.ts` 实查无需改；变异探针 5 枚全部按预期（M1 改 zh 词 ⇒ 同源绿 + 旧写法红 ／ M2 改 en 词 ⇒ 79 passed ／ M3 `t()` 恒返回 zh ⇒ 5 failed ／ M4 删 `afterEach` ⇒ 8 passed（非承重）／ M5 删 `beforeEach` ⇒ 3 failed 红在承重用例）+ 还原 sha 一致；三环境 verify **210 文件 / 3129 用例**同数（对 T3.2 209 / 3121 ⇒ +1 文件 +8 用例）；执行日志 §二十九** · 上一版：2026-12-21 22:5x（**v5.8 M3 T3.2 完成（改码 6 文件）—— `nature` / `why` / `suggestion` 45 条文案迁进 i18n 词典**：`src/i18n/{zh,en}.ts` 新增 `riskRules` 组（15 条 × 3 = 45 键，zh 逐字照抄、en 同构克制）；`src/core/risk-rules.ts` 删 45 行文案 + `RiskRule` 接口删 3 文案字段（`id` / `category` / `level` / `target` / `patterns` / `negativePatterns` / `prefilter` 零改动）；`src/core/approval-insight.ts` 新增 `riskRuleText(ruleId)`（`t().riskRules` 按 id 取）并在 `analyzeDiff` / `changeNaturesFrom` 消费处替换（`rules` 形参保留）；2 个测试同源（typecheck 必需）；复尺 `risk-rules.ts` **60 → 15**（= 60 − 45，剩的全是 `category`）、`occurrences` 1093 → 1048；默认环境 verify **209 文件 / 3121 用例全绿**；执行日志 §二十八** · 上一版：2026-12-21 22:3x（**v5.8 M3 T3.1 完成（docs-only；`src/` 零改动）—— 字段 → 展示面 / 入盘 表 + B1 落盘**：4 个文案字段逐条实查行号 —— `category` **入盘**（`App.tsx:851` → `reflection-store.ts:183/194/217` 写盘 `categories`，读侧 `:251-253`；展示 `cli/reflect.ts:97-102`）⇒ **B1 不进词典**；`nature`（`approval-insight.ts:197` → `approval-text.ts:527`）／`why`（`:170` → `:551`）／`suggestion`（`:171` → `:577`）⇒ 进词典；复尺 `--scope=src` exit 0、`occurrences` 1093（任务书 1094 差 1 未查原因、如实记）、`risk-rules.ts` **60 = category 15 + nature 15 + why 15 + suggestion 15**（目标 45）；**B3 登记「将来可做」**；`docs/14` 零改动、`docs/15` 进度行归 T3.4；执行日志 §二十七** · 上一版：2026-12-21 22:1x（**v5.8 **M2 里程碑 ✅ 已完成**（T2.1 / T2.2 / T2.3 全程只读；`git diff 8cb479a..HEAD -- src/ tests/` 为空）—— T2.3 结论落盘：候选 #11 第 4 格追加「**B 叉静态排查读数（2026-12-21，只读）**」一段（同步面 = 没有同步重活、流控面 = `src/` 无 XOFF / XON 且 Ctrl+S 属终端层；两条面都健康 ⇒ 仍无一条成立的机理假设）；**状态格（第 5 格）维持 `⏸ 挂起` 不动**（按任务书 §T2.3「静态排查不是已完成」；T2.1 那提交曾往状态格加过一句「T2.1 已完成」⇒ 本轮已撤回，如实记在执行日志 §二十六）；M2 行 / T2.3 行翻 ✅；执行日志 §二十六** · 上一版：2026-12-21 22:0x（**v5.8 M2 T2.2 终端流控面完成（只读；`src/` 无 XOFF / XON；Ctrl+S 流控属终端层、程序侧不处理 ctrl+s；QuickEdit 只能真机确认）** —— 探针 `.tmp-c-t22-probe.mjs` + `.tmp-c-t22-probe2.mjs`（都带正例自证）扫 `src/` **205 文件 / 1 898 313 字节**：`0x13`（XOFF）**0**、`0x11`（XON）**0**、`\x13` / `\u0013` / `\u0011` 字面量 **0**、文本 `XOFF` / `XON` / `DC3` **0**、`setRawMode` **0**、`stdin.pause` / `stdin.resume` **0**、`SIGTTOU` **0**、ctrl+s 分支 **0**；`src/` 里的控制字符字面量全枚举 = `0x00` 6 / `0x03` 3（**全是注释**）/ `0x1b` 19（全是 SGR 颜色与剥 ANSI 的正则）⇒ **零 XOFF**；`node_modules/ink/build` 122 文件对照：XOFF/XON 0、`setRawMode` 21、`stdin.ref/unref` 4、`addListener('readable')` 1，**无 `stdin.pause()`**；Ink `App.js:148-159` 只截 `\x03`（且只在 `exitOnCtrlC`），`0x13` 走 `parse-keypress.js:448-450` ⇒ `input='s'` + `key.ctrl=true` ⇒ 本程序无 ctrl+s 分支 ⇒ 忽略；**探针不能测** = conhost QuickEdit 选择态（node-pty/ConPTY 复现不了，2026-12-20 已记）+ 真机 Ctrl+S 暂停输出；**不作「已排除」越界结论**；`src/` `tests/` 零改动；执行日志 §二十五；下一步 **T2.3**（结论落盘）** · 上一版：2026-12-21 21:3x（**候选 #11 第四次真机复现读数回填（只登记、不改代码）+ v5.8 M2 只读任务 T2.1 完成（审批路径同步面逐调用点；结论 = 没有能把事件循环卡住的同步重活）** —— ① **第四次真机复现（用户读数）**：审批对象 `edit_file docs/execution-log-20261219-0140.md` + JSON diff；**没有 `[y]` 那行、没有输入框**（与第二次形态一致：审批框被 diff 淹没）；内存 **861 MB**（PID 5500；第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB）；`--inspect` **未带**（命令行是 `tsx preflight ...`）⇒ attach 不可行；标题栏无「选择」字样、屏幕无高亮 ⇒ **QuickEdit 第四次排除**；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数、口径同第三次：**本会话 env、非卡死进程取证**）；**未记录**：终端文字是不是灰的（用户未提供 ⇒ 记「未记录」、不当成「否」）；PID 5500 已不在、`crash.log` mtime 仍 2026-12-17、无第四次复现的会话 JSONL（`~/.concertoai/sessions/` 最新 = `20261221-212005-759.jsonl`，0 字节、本 agent 会话）；② **T2.1 已完成（只读；`src/` `tests/` 零改动）**：审批路径同步面逐调用点 = `App.requestApproval` → `analyzableDetail` → `analyzeApproval` 同步段（`parseDiff` → `huge-diff` 判 → `analyzeDiff` → `sort`）→ `scanImpact`（异步、300ms 超时）→ `renderApprovalLines`；**结论 = 没有能把事件循环卡住的同步重活**（实测：`parseDiff` 0.01–0.08ms（100–2000 行）／`analyzeDiff` 500 行 P95 1.22ms／`analyzeApproval(skipImpact)` ≤ 1.07ms／`scanImpact` 200 文件 max 11.59ms（异步）／`renderApprovalLines` 0.05–0.07ms）；`execSync` 3 处**逐调用者**确认不在审批路径（另：`execFileSync` 3 处 = 内置示例插件源码**字符串字面量**，不在宿主进程）；**新线索（只登记、不结论）**：初始帧 `pendingInsight === null` 走 plain ⇒ `renderPlainLines` 的 `detail` **不折叠**（850 行 diff ⇒ 帧 857 行 / 81244 字符 / 首帧 86ms；2000 行 ⇒ 2007 行 / 190494 字符 / 155ms）——与线索 A「审批框被大段 diff 淹没 + 没有 `[y]` 那行」**形态吻合但未证实归因**；执行日志 §二十三 / §二十四） · 上一版：2026-12-21 19:4x（**v5.8 M1 T1.3 已收尾（`76fc6b1`）—— 源码护栏 `tests/scripts/chat-ctrl-c-wiring.test.ts` W1–W4（9 条）+ 4 组用例 + 真 PTY 三场景 A/B/C PASS + 变异探针 M1–M4 按预期红（还原 sha 一致）+ 三环境 verify 209 文件 / 3121 用例同数 + `CHANGELOG [Unreleased]` / `ARCHITECTURE` D99 / 踩坑记录 / 执行日志 §二十二；候选 #12 翻 ✅ 已完成；新登记候选 #13（流式中断 abort 监听被提前摘 —— 已随 T1.3 落地）** —— ① **T1.3 半成品 6 文件已提交为 `76fc6b1`**（`src/model/client.ts` + `tests/model/client.test.ts` + `tests/ui/{app,prompt-input,session-picker}.test.tsx` + `tests/scripts/chat-ctrl-c-wiring.test.ts`）；② 接力点：先修上一轮卡住的 lint（`biome check --write`，修 1 文件）→ 定向 6 文件 93 passed → 三环境 verify 同数 → 真 PTY 三场景 → M1–M4 → 文档；③ **M1 里程碑 ✅ 已完成**；下一步 **T2.1**（#11 B 叉：审批路径同步面逐调用点，只读）） · 上一版：2026-12-21 05:3x（**候选 #11 第三次真机复现读数回填（只登记、不改代码）+ v5.8 M1 T1.3 半成品状态登记（工作区 6 文件未提交、dedup 0 提交；用户裁决今日不续做、明天再说）** —— ① **候选 #11 第三次真机复现（用户读数）**：审批框在、输入框在，但按键无响应；内存 **682 MB**（PID 31912；第一 332 MB ／ 第二 1.1 GB）；`process._debugProcess` attach 不上（**没带 `--inspect`**）；标题栏无「选择」字样、屏幕无高亮（**QuickEdit 第三次排除**）；**终端类型 = VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `1.144.1`、`SESSIONNAME=Console`、`COMSPEC=cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设；**口径：本会话 env，不是卡死进程取证**）；**本次未记录**：审批框的 `[y]` 那行在不在、diff 折叠还是展开、终端文字是不是灰的（用户未提供 ⇒ 记「未记录」、不当成「否」）；PID 31912 已不在（`tasklist` 无此进程）、`crash.log` mtime 仍 2026-12-17、无第三次复现那次的会话 JSONL；② **v5.8 M1 T1.3 半成品状态（`instruction-state dedup --targets <6 文件> --no-save` 确认）**：`产物变更 0 个文件` / `期间提交 0 个` / `工作区未提交 6 项` —— `M src/model/client.ts`（`fetchWithTimeout` 返回 `{ response, release }`，abort 信号活到 body 读完）+ `M tests/model/client.test.ts` / `M tests/ui/app.test.tsx` / `M tests/ui/prompt-input.test.tsx` / `M tests/ui/session-picker.test.tsx`（4 个 tests 新用例 / 否定面）+ `?? tests/scripts/chat-ctrl-c-wiring.test.ts`（W1–W4 源码护栏，untracked）；**未做**：变异探针读数落盘 / 三环境 verify / 提交 / `CHANGELOG [Unreleased]` / `ARCHITECTURE` D99 / 踩坑记录；本轮只读确认 + 记看板，**不续做 T1.3、不提交那 6 个文件**；③ 上一版：2026-12-21 05:4x（**v5.8 M1 T1.2 改码落地（闸门 A 全选 A）＋会话选择器取消路径体面化（`58bf613`）；T1.3（护栏/变异探针/真 PTY 三场景/三环境 verify）未开工** —— ① `chat.tsx` **两处** `render()` 加 `{ exitOnCtrlC: false }`（App + SessionPicker）；② `PromptInput.tsx` 加 `if (key.ctrl) return`（连带）；③ `App.tsx` 空闲 Ctrl+C → `process.exit(130)`（`key.escape` 支**未动**，仍 `exit()` 0）；④ `SessionPicker.tsx` 认 `input === 'c' && key.ctrl` ⇒ `onCancel()`；⑤ **取消路径体面化**（任务书 §0.1-8）：真 PTY 实测原先 Esc 取消 = 未捕获拒绝甩 Node 堆栈 / 退出码 1 ⇒ `pickSession` 取消改 `resolve(null)` + 打印一行 `t().session.pickCancelled` + `process.exit(0)`（修后 Esc 与 Ctrl+C 都 = 一行可读 / 退出码 0 / 无堆栈）；⑥ 连带改 `tests/cli/handoff-wiring.test.ts` 源码护栏（「两处 exit()」→「三处退出形态 130/`exit()`/130」+ 每处前 300 字符含 `writeHandoffOnExit`）；⑦ 真 PTY 读数：空闲 Ctrl+C ⇒ **退出码 130**；默认环境 verify **208 文件 / 3104 用例**全绿；**三环境复跑归 T1.3**） · 上一版：2026-12-21 05:0x（**v5.8 开工（用户 2026-12-21「确认。按 T0.1 → T0.2 → T1.1 → T1.2 的顺序开工」）：T0.1 判据登记（C1–C3 基线 RED）+ T0.2 看板建段（`🆕 v5.8` 标题段：M0–M6 + T0.1–T6.1）+ T1.1 候选 #12 三格翻裁（全选 A）** —— ① **T0.1**：`instruction-state write` 已写（判据 4 条 / 步骤 4 个；C1 看板 v5.8 段 / C2 #12 行 / C3 Ctrl+C 接线 / C4 typecheck+push；基线 C1–C3 RED、**C4 GREEN = 收尾门、基线即绿不承重**）；② **T0.2**：看板新建 v5.8 标题段（里程碑表 M0–M6 + 任务表 T0.1–T6.1 + 闸门裁决一行 + 预估 9.1h）；③ **T1.1**：#12 行第 3 格 → `✅ **已裁决（2026-12-21）** —— 三个裁决点**全选 A**`、第 4 格末尾追加裁决落点（含「`key.escape` 支**不动**」+「取消路径体面化」）、第 5 格 → `⬜ 未开工（2026-12-21 已裁决 · 全选 A）`；④ 下一步 = **T1.2 改码**；**本轮 `src/` 零改动**） · 上一版：2026-12-21 04:2x（**v5.8 开发任务说明书已出（[`v5.8-dev-tasks.md`](./v5.8-dev-tasks.md)，**待用户确认**）+ 三处闸门裁决落盘（用户 2026-12-21：**闸门 A 全选 A** ／ **闸门 B 选 B1** ／ **闸门 C 认同**）** —— ① **闸门 A（#12 三个裁决点，全选 A）**：点 1 = A（生产两处 `render()` 加 `{ exitOnCtrlC: false }` + 连带 `PromptInput` 的 `key.ctrl` 守卫）／ 点 2 = A（空闲 Ctrl+C 退出码 **130**，`process.exit(130)`）／ 点 3 = A（`SessionPicker` 的 Ctrl+C = **取消** `onCancel()`）；② **闸门 B = B1**：`category` **不进**词典（保持中文稳定值、`reflections.jsonl` 契约不变）⇒ 只迁 `nature` / `why` / `suggestion`（`risk-rules.ts` **60 → 45** 处）；**B3 登记为「将来可做」**（不排期、不实现）；③ **闸门 C 认同**：ARCHITECTURE 版本行**先写当前真实状态**（v5.7 完结 / 5.6.3 已发布），**M6 发布后再改一次**；④ 任务书 = **M0–M6 / T0.1–T6.1，合计 9.1h**（plan §七 8.9h + 新增 **T0.2 看板建段** 0.2h —— 看板今天**还没有 v5.8 段**）；**本轮只写 tasks + plan 翻「已确认」（docs-only，`src/` `tests/` 零改动）**；确认后才 `instruction-state write` 开工，**看板 v5.8 段（T0.2）与候选 #12 行翻格（T1.1）都还没做**） · 上一版：2026-12-21 03:4x（**候选 #11 第二次真机复现的两处缺口关账 + 下一步取向落盘（只写文档；不改代码）** —— ① **终端类型＝维持「未提供」**（用户 2026-12-21 裁决：卡死那次记不清了）＋ **撤掉本会话 env 推断**（上一版写的 `TERM_PROGRAM=vscode` / 1.144.1 只属于本会话、已从证据里删去，不再作疑似）；② **0 字节会话 JSONL 已查实 —— 不是卡死那次**：`~/.concertoai/sessions/20261221-024650-646.jsonl` 第 1 行就是用户本轮「#11 第二次真机复现读数」那条消息、本轮 03:28:08 已涨到 563 KB ／ 167 行 ⇒ 它是**本 agent 会话自己的会话文件**（02:46:50 创建时确实 0 字节 ⇒ 上一版读到的是本会话的中途快照）⇒ **与卡死无关**，原想用它说明「卡死在建文件之后、写第一条消息之前」这条线索作废；卡死那次的会话 JSONL 仍缺失（证据缺口维持）；③ **下一步（用户裁决；同一条消息里先写「先做 A 的静态排查」、随后改口「先不做 A 的静态排查」⇒ 按后一句）**：**不做 A 的静态排查**，**等第三次复现时抓现场**（进程还活着时抓 `process._getActiveHandles()` 或堆快照 —— 比事后推断更有价值）；CI 读数不用补（docs-only）；候选 #11 裁决格 / 状态格 → 「等第三次复现抓现场」；候选 #12 不动；本轮只改 TASKS.md + 执行日志 §十八，`src/` `tests/` 零改动）· 上一版：2026-12-21 03:2x（**候选 #11 第二次真机复现读数回填（只登记、未开工；不改代码）** —— 用户 2026-12-21 真机复现：审批框停在屏上、按键无响应（同第一次）；本次末屏 = `edit_file docs/03-开发计划与任务/TASKS.md` + JSON diff、**没有 `[y] 批准` 那一行**；**QuickEdit 排除**（确认清单 ①②③ 全否：标题栏无「选择」字样 / 屏幕无高亮 / Esc 无效）；**内存 1.1 GB（PID 30836，上次 332 MB）**；**终端文字都是灰的**；工作区干净（`git status` 无改动 —— 审批框未批准 ⇒ diff 没落盘）；**终端类型未提供**（确认清单第 4 条；03:4x 裁决：维持「未提供」、不用本会话 env 推断）；**新线索三条**（审批框被大段 diff 淹没 / 内存暴涨 / 文字灰）记入「候选 #11 第二次真机复现」段，**机理方向待查、不是结论**；证据缺口：`~/.concertoai/sessions/` 新增 0 字节 `20261221-024650-646.jsonl`（03:4x 已查实 = 本会话自身、与卡死无关）+ `crash.log` 最后写入仍为 2026-12-17（无新记录）；候选 #11 状态格 → `⏸ 挂起（第二次真机复现已回填；QuickEdit 已排除；新线索待查；修法未定）`；候选 #12 不动；本轮只改 TASKS.md + 执行日志 §十八，`src/` `tests/` 零改动）· 上一版：2026-12-21 01:3x（**v5.8 开发计划草稿已出（`v5.8-dev-plan.md`，**待用户确认**，未写 tasks）** —— 主题「收口」五件：#12 解挂（3 个裁决点：① 生产 `render()` 关不关 `exitOnCtrlC` ② 空闲 Ctrl+C 退出码 130 与否 ③ `SessionPicker` 的 Ctrl+C 取消/退出/忽略）／#11 B 叉静态排查（只读，不改代码）／本地化 P0 点 `src/core/risk-rules.ts`（60 处，闸门 1 已点选）／`ARCHITECTURE.md` 过期陈述修正（L3 版本行 / L15 148 文件 2042 用例 / L739 152 文件 2146 用例 / 缺 v5.6.x–v5.7 段）／文档欠账不补；三处闸门：A = #12 三裁决点、B = `category` 进不进词典（入 `reflections.jsonl`）、C = ARCHITECTURE 版本行写到哪一版；发版目标 5.7.0（兜底 5.6.4）；**本轮只写 plan（+ 本头行），不写 tasks、不动代码**）· 上一版：2026-12-21 00:5x（**用户裁决：候选 #11 先挂着等真机复现（不按 QuickEdit 假设改代码），候选 #12 继续挂着** —— QuickEdit 假设「目前看最合理但未证实」（症状吻合、程序侧三条读数全健康、node-pty/ConPTY 探针复现不了）⇒ **下一步不是选修复取向，而是等真机复现时确认选择态**；落盘「候选 #11 复现时确认清单」5 条（① 标题栏有没有「选择」字样 ② 屏幕是否被高亮选中 ③ 按 Esc 退出选择态后再按 `y`/`n` 是否恢复 ④ 记录终端类型 ⑤ 先别急着杀进程）+ 两面提示（「鼠标划过」无「选择」字样 ≠ QuickEdit；QuickEdit 也截走 Ctrl+C ⇒「Ctrl+C 也没反应」是**一致**不是排除）；候选 #11 裁决格 → `⏳ 挂起 · 等真机复现`、状态格 → `⏸ 挂起（等真机复现；不按 QuickEdit 假设改代码；修法未定）`；本轮只改本文件、`src/` `tests/` 零改动）· 上一版：2026-12-20 23:5x（**候选 #11 阶段 1 取证（只取证、未选修复取向，按用户裁决）**：① **注册顺序** = `'input'` 订阅者 **恒 3**（2× `useInput`：`App.tsx:2065` + `PromptInput.tsx:75`；1× Ink 内部 tab 导航 `App.js:380`）——起始／审批框弹出／写 y／模型收尾都是 3、退出前退订 0 次、`y` 确实到达 `stdin.read`（`SUBSCRIBERS_OK`）；② **refcount** = `ref()` → `setRawMode(true)` 仅 1 次 → `addListener('readable')`，审批框段 `shadow=1 / readable=1 / isRaw=true`，退出前 0 次 `setRawMode(false)`、0 次摘 readable（`REFCOUNT_OK`）；③ **真 PTY 复验**（Windows / ConPTY / 五场景）**全部未复现**「按键无响应」（A 基线 y ／ B v·?·n ／ C 审批框 Ctrl+C = 退出 exitCode 0（与 #12 一致）／ D 连批 5 次 y ／ E Esc）（`PTY_OK`）⇒ **登记的三条机理假设（useInput 竞争 / refcount 归零 / listener 被摘）在正常路径下均不成立**；下一步先验 **Windows conhost QuickEdit 选择态**（node-pty/ConPTY 探针复现不了）；证据缺口：卡死那次会话 JSONL 不在 `~/.concertoai/sessions/`、`crash.log` 最后写入 2026-12-17（无崩溃记录）；`src/` `tests/` 零改动；执行日志 §十七；候选 #11 状态格 → 🔄 取证中，候选 #12 仍挂起）· 上一版：2026-12-20 23:1x（**新登记候选 #11 + #12（真机交互，非 CI；只登记、未开工、未改 `src/` `tests/`）**：**#11 = 审批框按键全部无响应**（`y`/`n`/`v`/`?` 无反应、`Esc` 与 `Ctrl+C` 亦无反应、只能强杀；2026-12-20 本会话卡死的直接原因，真机复现；⏳ 待裁决，用户建议**先查这条**）；**#12 = Ctrl+C / `exitOnCtrlC` / `SessionPicker` 语义**（上一轮 2026-12-19 23:31 会话提出、看板本轮首次落盘；四处 Ctrl+C 三处真机不可达 + 退出码 0 + `SessionPicker` promise 永不 settle；⏳ **挂起**，等 #11 结论 —— 两者可能同源）；候选 #11 的机理假设 = `useInput` 订阅者竞争 / raw mode refcount 归零 / readable listener 被摘（**待取证，不是结论**），取证三件事 = 注册顺序 / refcount / 真 PTY 复验；候选 #10 已于 22:4x 收尾（`bd114c1` 落地 + 读数回填；本轮 `instruction-state dedup` 复跑 = `verdict=done`（measured））；本轮只改本文件）· 上一版：2026-12-20 22:4x（**CI 候选 #10 落地（取向 ①）—— `tests/ui/approval-integration.test.tsx` 的固定 `sleep(250)` 换成「两步 waitFor」**：① 先等「展开态帧」（`app.frames.slice(framesBefore)` 里出现 `[v] 收起 diff`）+ ② 再等最后一帧回到收起态（`[v] 完整 diff`）—— **只写 ② 就是空转**（按键与断言在同一个 tick，此刻帧还是收起态 ⇒ 第一次检查即通过；变异探针 M1「flush 不 apply」实测：单条 waitFor 版**照样绿 12 passed**、两步版**必红**）；变异探针 `.tmp-c610-c2-check.mjs`：M1（flush 不 apply ⇒ 红）/ M1b（同上 + 单条 waitFor ⇒ 绿 = 空转坐实）/ M2a（尾沿 flush 延迟 400ms + 旧 `sleep(250)` ⇒ 红 = CI 那次红）/ M2b（同上 + 新两步 waitFor ⇒ 绿）+ 还原 sha 一致（test `f270a4df72a2eccd` / src `bd1b4466432f4aeb`）；三环境 verify **208 文件 ／ 3104 用例**同数（默认 / `LUMEN_LOCALE=en` / `CONCERTOAI_AGENT=concertoai-loop`）；`src/` 零改动；看板两段式——提交 1 `bd114c1` 写「🔄 收尾中」、提交 2 翻「✅ 已完成（读数已回填）」；**真 runner 读数**：run `50636946545`（`bd114c1`，attempt 1）= `completed/success`，ubuntu / macOS / **windows** 三平台 verify 全 ✅、annotation 无 `failure`（对照修前 `failure tests/ui/approval-integration.test.tsx:257`）；`workflow_run` `50637301109` = `skipped`（全绿即拦）；**不夸大成「flake 已消除」**：该 flake 本就 1 红 2 绿（`50512559618` 绿 / `50513592068` 红 / `50515014663` 绿），证明在结构侧（M2a/M2b）；读数提交 `cc93bb0` 的 run `50638319898` 也三平台全绿 / attempt 1；**读数链到此为止、不递归**）· 上一版：2026-12-20 01:2x（**提交 2 的 CI 读数补记 + 新登记 CI 候选 #10**：run `50513592068`（`2aa3426`，docs-only）= **failure** —— windows `tests/ui/approval-integration.test.tsx:257` 固定 `sleep(250)` 的计时 flake（收到帧为展开态；本机 5/5 + 10/10 不复现；机理探针 `.tmp-c610-probe.mts`）；`workflow_run` `50513931758` = success 但判真红**没重跑**（real-failure 支第 3 次）；顺带拿到 `macos-rerun.yml` 自己 Checkout 步骤在真 runner 上首个读数 = success；候选 #10 ⏳ 待裁决、未改测试）· 上一版：2026-12-20 01:0x（**CI 候选 #9 ✅ 已完成（读数已回填，落地提交 `5bdbad7`；看板两段式：提交 1 写「🔄 收尾中」，提交 2 翻「✅ 已完成（读数已回填）」）—— 取向 ② 方案 1：4 处内联 git 重试**：4 处 workflow 换内联 git 重试（5 次 / 退避 10·20·30·40s 总 100s + 认证 extraheader + `safe.directory` + 三道不许弹窗的闸 `GIT_TERMINAL_PROMPT=0` / `unset GIT_ASKPASS` / `git -c credential.helper= fetch`）+ 结构护栏 `tests/scripts/workflow-checkout-retry.test.ts` **19 条**（W1–W9；W9 = 重试预算 5 次 ／ 100s，`parseBackoffBudget()` 从文本解出对照、`-le 5` 是 150s 的否定面；W5 = 三份 **各自**注入 `continue-on-error` 都判红 + 锚点自证）+ 真网络探针 A/B/C/D 全绿 + 变异探针 M1–M11 各自预期红 / 还原 sha 一致 + 三环境 verify **208 文件 ／ 3104 用例**同数；`src/` 零改动；执行日志 §十五）· 上一版：2026-12-19 16:05（**CI 候选 #8 落地（取向 ①，只改测试、`src/` 零改动）：`tests/orchestrator/scheduler.test.ts` 指数退避用例阈值 = 标称值 ⇒ 改 `BACKOFF_ASSERT_RATIO = 0.6`（标称 60%）+ 退避基数 `10 → 30ms`（标称 30 ／ 60，下限 18 ／ 36）+ 判据阶梯自证；**为什么基数也要动**：Windows 定时器粒度 ~15.6ms 下基 10 的常量退避 gap2≈15.6 ≥ 12 ⇒ 否证面 12 ／ 12 实测放过，基 30 后 12 ／ 12 判红。变异探针 M1（ratio 0.6→1）／ M2（src 退避指数→常量）均按预期红 + 还原 sha 一致；三环境 verify **207 文件 ／ 3085 用例**同数（默认 69.21s ／ `LUMEN_LOCALE=en` 69.52s ／ `CONCERTOAI_AGENT=concertoai-loop` 68.43s）；**push 后 CI run `50461593393`（`7124a7a`）／ `50461723078`（`227d932`）三平台全绿、attempt 1**（ubuntu annotation 只剩 Node 20 warning、无 failure）；执行日志 §十四）· 上一版：2026-12-19 09:50（**开工取证（匿名 REST API；本机 `gh` 仍未登录、日志 API 匿名 403）：邮件那条 = CI run `50374248679`（`b5a697f`，不是 `785d1e8`）—— ubuntu 那「3 条 annotation」原文逐条对号 = `[0]` Node 20 弃用**告警** + `[1]` job 通用 `Process completed with exit code 1.` + `[2]` **真断言** `tests/orchestrator/scheduler.test.ts:365 expected 19 to be greater than or equal to 20` ⇒ **3 条里只有 1 条是真失败；四类里命中 ①（绝对毫秒 / 计时阈值）= 昨晚已登记的候选 #8，不是新问题**。**新发现（邮件里没有）：CI run `50378530372`（`12c3814`，docs-only）ubuntu + windows 都挂在 `actions/checkout@v4`（`unable to access 'https://github.com/mmclqx/concertoai/': Failed to connect to github.com port 443 after 38/42/45 ms`，后三步 skipped ⇒ verify 根本没跑）、macOS 那份 success ⇒ **四类之外、非测试红（GitHub 侧网络）⇒ 新登记 CI 候选 #9（⏳ 待裁决）**；同轮 `785d1e8` 的 CI run `50377307002` = 三平台全绿 ⇒ `workflow_run` `50378623562` skipped（第 6 次全绿即拦）/ `50378941493` success（real-failure 支第 2 次，`50378530372` 仍 attempt 1）**；docs-only，`src/` `tests/` 零改动）· 上一版：2026-12-19 04:10（**用户 04:0x 邮件转述的 CI 读数（push `785d1e8` 之后那次 run，**run 号未查**）：ubuntu `Failed`（**3 条 annotation**，用户明确「是新的、不是容量」）/ macOS `Cancelled`（容量）/ windows `Succeeded` / smoke `Skipped`；**今晚不查**（用户 04:06 指示「明天再继续」）⇒ 只登记、未跑 `gh`；**下一轮开工第一件事 = 取 ubuntu 3 条 annotation 原文**，定性「同族 flake（绝对毫秒 / `process.exit` 截断 / 路径 / env）还是新问题」**）· 上一版：2026-12-19 04:05（**`b5a697f` 那轮：CI run `50374248679` = failure（ubuntu 真红 = scheduler 指数退避计时 flake ⇒ 新登记 CI 候选 #8；macOS 容量 cancelled）⇒ `workflow_run` run `50376845610` 第一次「无人手点 + 有 PAT」放行（`run_attempt == 1` 第一次真被求值）⇒ `attempt 1 ⇒ skip（real-failure）`、`outcome=done reruns=0`（CI run 仍 attempt 1）⇒ real-failure 支实测通过；⏳ 仍未验 = 只有容量 cancelled 那一支**；docs-only，`src/` 零改动）· 上一版：2026-12-19 03:45（**push `bf28bf9` 的 CI 读数：三平台全绿（macOS 这次拿到 runner `1000000478`、排队 ~5 分钟），`workflow_run` run `50373978349` job `skipped`（第 5 次「全绿即拦」）⇒ 「完整无人自动化端到端」仍未验到（条件未出现，不是失败）**；**下一轮 CI run `50374248679`（`b5a697f`）= failure：ubuntu 真红（scheduler 计时 flake ⇒ 候选 #8）+ macOS 容量 cancelled；`workflow_run` run `50376845610` **无人手点放行**（`run_attempt == 1` 第一次真被求值）⇒ job `155417978896` `success`、日志 `attempt 1 ⇒ skip（real-failure）`、`reruns=0` ⇒ **real-failure 支实测通过、CI run 仍 attempt 1**；⏳ 仍未验 = 有 PAT + 无人手点 + **只有**容量 cancelled 那一支**；docs-only）· 上一版：2026-12-19 03:30（**候选 #7 的重跑验证通了 —— `--apply` 真发 `POST …/rerun-failed-jobs` 已实机验过**：用户指示本机 `gh run rerun 50358419090 --failed` ⇒ driver attempt 2 的 job `155382085679` `rerun` **success**（19:00:24Z→19:18:48Z）；CI run `50355609221` `run_attempt` **1→2→3**（attempt 2 只有 macOS 重排、attempt 3 macOS ✅ ⇒ run 结论 **success**）；日志 `attempt 1 ⇒ rerun` / `attempt 2 ⇒ rerun` / `attempt 3 ⇒ skip（all-green）`、`reruns=2（上限 2）`；**仍未取证 1 格**（Step Summary 表格：GitHub 页面对 PAT 只回 logged-out、API 无 summary 字段）；**`run_attempt == 1` 闸仍未端到端验过**但 GitHub 确会为每个 rerun attempt 再发 `workflow_run`（本轮 2 次）⇒ 闸不能删；docs-only，`src/` 零改动）· 上一版：2026-12-19 02:45（**CI 候选 #7 落地 + 5.6.3 已发布（在线，latest = 5.6.3）**：`.github/workflows/macos-rerun.yml` + `scripts/lib/macos-rerun.mjs` + `scripts/macos-rerun.mjs` + `tests/scripts/macos-rerun.test.ts`（38 条）——macOS 容量 cancelled 时自动 `rerun-failed-jobs`，**真红永不重跑、上限 2 次（按 `run_attempt` 节流）**、必须 repo secret `MACOS_RERUN_PAT`；三环境 verify **207 文件 / 3084 用例**同数；`src/` 只改 `VERSION`；方案见 [`docs/16`](../16-CI容量补跑-macOS.md)）· 上一版：2026-12-18 23:55（**候选 #6 落地 + 5.6.2 已发布（在线）**：`src/ui/ObservabilityPanel.tsx` 头注释「性能基准（§6.1）：50 个节点渲染 < 100ms」→ 现行相对判据口径（`T50 < T5 × 8` + 5000ms 灾难上限 +「不设绝对毫秒门槛」+ 指向 `tests/ui/observability-panel.test.tsx`）；`src/` 另一处改动 = `src/version.ts` 的 `VERSION`；三环境 verify **206 文件 / 3046 用例**同数（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）；tarball 逐文件比对（对 registry 5.6.1）⇒ **无代码行为改动**（183 文件同数、chunk 只因 `VERSION` 入包改名、归一化 101/102 一致）；发布门逐条取证见 [`execution-log-20261218-2309.md`](../execution-log-20261218-2309.md)）· 上一版：2026-12-18 14:10（**CI run 50311829067（`1fb540d`）三平台全绿 —— macOS 拿到 runner；候选 #6 登记提交已推**：ubuntu ✅ / **macOS ✅ attempt 1** / windows ✅（该文件 5 条用例：ubuntu 475ms / macOS 1000ms / windows 1608ms）；`4f92026` + `1fb540d` 同一次 push（`0af2407..1fb540d`）⇒ 只触发一次 run；无代码 / 无测试改动）· 上一版：2026-12-18 13:30（**候选 #5 收尾：push `0af2407` + push 后首跑 run 50299720317 读数（windows ✅ attempt 1）落盘；新登记 CI 候选 #6**：① 用户 2026-12-18 裁决 —— `4f92026`（记读数的 docs 提交）推，docs 的 CI 读数该落盘；macOS `cancelled` 是容量、接受偶发；② src 头注释旧值「< 100ms」另登记为**候选 #6（⏳ 待裁决 / 未开工）**、本轮不碰；无代码 / 无测试改动）· 上一版：2026-12-18 12:58（**候选 #3 复修：`observability-panel` 渲染判据从绝对毫秒（250ms）改成相对比值**：`T50 < T5 × 8`（5 节点 vs 50 节点，交错 3 轮取最小）+ 5000ms 灾难上限 + 「判据阶梯自证」用例（4 → 5 条）+ 变异探针 M1/M2/M3（M3 注入 O(n²) 时 `T50 = 61.51ms` ⇒ 旧绝对判据会绿、新判据红）；三环境 verify **206 文件 / 3046 用例**同数；`src/` 零改动；看板新增候选 #5 + run 50140198849 之后的新读数段）· 上一版：2026-12-18 04:07（**§5.1 / §5.2 两条挂起建议落地（只追加、不重建）+ CI run 50140198849 读数登记**：① §5.1 —— `docs/11-手工测试结果/v5.6.1-test-result.md` 探针 2 末尾追加「补记」（复跑前 4 行原样 + `lines 61` 是行数不是全文）+ 该目录 `README.md`「内容形态」加第 5 条「节选必须标出来」；② §5.2 —— `docs/15` §8.3 批次表前加「读表提示」（表内数字一律不改；`approval-modal` 现跑 4 处是刻意保留的否定面）；③ CI 候选队列后追加 run 50140198849（`ef24eee`）读数：ubuntu ✅ / macOS ✅ / windows ❌ 只 1 条 `observability-panel` 250ms 实测 **252.118ms**（候选 #3 flake 第二次）⇒ **先重跑 `gh run rerun 50140198849 --failed`**，本机 `gh` 未认证故挂起；④ 工作区里 3 个文件的改动由上一实例（pid 38688，心跳 12 分钟前、已退出）写入 ⇒ 本轮按第 31 条**取证并逐项复核后采用**（61 行 = 4 汇总 + 57 批次表、前 4 行逐字一致、3 条新链接存在））· 上一版：2026-12-18 03:31（**v5.7 自审与手工测试产物落盘 + 看板补登文档欠账**：① 用户裁决后提交上一轮工作区改动 3 笔 docs-only —— 规范落点 `531e4dc` / 07.13 + 11 号原文 `037ef60` / REVIEW-v5.7 + 5 篇踩坑记录 `0e54293`；② v5.7 段新增「**v5.7 自审与手工测试产物落盘**」+「**文档欠账**」两段（v5.3 / v5.4 / v5.6.0 / v5.6.1 四轮无 07.x 与 REVIEW：不重建、待裁决）；③ 新建 [`execution-log-20261218-0331.md`](../execution-log-20261218-0331.md)）· 上一版：2026-12-18 02:30（**v5.7 收尾落盘**：① 第 6 行「当前里程碑」从「M2 已收尾 / T4.1 ⬜ 未开工」→ **v5.7 已完结（M1–M4 全 ✅、实发 5.6.1、206 文件 / 3045 用例、闸门 1 未点选留给 5.8）**；② v5.7 段新增「**v5.7 收尾读数**」（M1–M4 / 两处闸门 / `CHANGELOG [Unreleased]` 为何不写 / CI 队列不进 v5.7 账）；③ v5.7 头部「发版目标 5.7.0（兜底…）」补「→ 实发 5.6.1（兜底生效）」；④ `docs/15` 两处闸门 1 句补「未点选 ⇒ 留给 5.8」；⑤ 新建收尾执行日志 [`execution-log-20261218-0230.md`](../execution-log-20261218-0230.md)。无代码 / 无测试改动）· 上一版：2026-12-18 02:15（**v5.7 闸门 1 落档**：v5.7 M2 出口列写明「**闸门 1 未点选** —— `docs/15` 的 C-3 模块点选留给 **5.8**」（用户 2026-12-18 确认）；此前该列只写「用户点选模块（不自动进 5.7）」，v5.7 已收尾后读不出「点没点」；无代码 / 无测试改动）· 上一版：2026-12-18 02:12（**CI 候选队列收尾翻格**：候选 #2 / #3 / #4 的「用户裁决」格 `⏳ 待裁决` → `✅ 已裁决`（#2 按 ⓐ→ⓖ / #3 取向 ①）/ `⏸ 不做`（#4），候选 #4 的「当前状态」格改为 `⏸ 未开工（按用户裁决不做）`——「用户裁决」与「当前状态」两列对齐、消除同行自相矛盾；无代码 / 无测试改动）· 上一版：2026-12-18 02:05（**CI 候选 #1 ✅ 翻转 —— run 118 `50109165017`（`9750e9d`）attempt 3 三平台全绿**：run 119（`5412126`，`50116239540`）的 macOS 也在 15 分钟后 `cancelled`（连续第 3 次同因：`runner_id: 0` / `steps: []`，GitHub macOS arm64 容量）⇒ 对 run 118 再 `rerun --failed`（attempt 3）：**17:58:59 拿到 runner、18:01:29 `success`**（job `154536936916`）⇒ **run 118 conclusion = success**（ubuntu ✅ 17:05:16→17:06:44 / windows ✅ 17:05:16→17:08:42 / macOS ✅ attempt 3）；**macOS 250ms 实机读数 = 过**：`tests/ui/observability-panel.test.tsx (4 tests) 1068ms`、`206 文件 / 3045 用例` 全过（`Duration 110.69s`）；`smoke` 是 workflow 条件 `skipped`、非失败；执行日志 [`execution-log-20261218-0015.md`](../execution-log-20261218-0015.md) §十二）· 上一版：2026-12-18 01:45（**run 118 `50109165017`（`9750e9d`，候选 #3 取向 ① = 250ms）读数**：**ubuntu ✅ + windows ✅**（windows 放宽后第一次读数即过；此前 5 次 4 红 115.39 / 128.72 / 135.93 / 140.23ms 全在 250ms 以内）；**macOS 两次 attempt 都 `cancelled`**（`runner_id: 0` / `steps: []`，annotation `The job was not acquired by Runner of type hosted even after multiple attempts` + `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`）⇒ **GitHub macOS 容量，不是测试红**；macOS 的 250ms 实机读数暂缺（它 100ms 在 run 115 attempt 2 已过）；执行日志 [`execution-log-20261218-0015.md`](../execution-log-20261218-0015.md) §十 / §十一）· 上一版：2026-12-18 01:10（**候选 #3 取向 ① 落地**：`tests/ui/observability-panel.test.tsx` 渲染预算 100 → **250ms**（常量 `RENDER_BUDGET_MS`），describe / 用例名改「渲染健壮性冒烟（不是 benchmark）」，注释写明 CI 三次读数 115.39 / 128.72 / 135.93ms、本机 min 15ms（`.tmp-i-measure.mts`）、变异探针 `250 → 0.001` 恰好红 1 条 + 还原 sha 一致；`src/` 零改动；三环境 verify **206 文件 / 3045 用例**同数；候选 #4 按用户裁决**另登记、不做**；执行日志 [`execution-log-20261218-0015.md`](../execution-log-20261218-0015.md) §九）· 上一版：2026-12-18 00:55（**run 116 / 117 追加读数（`8526356` / `dd3bba8`）**：run 117 `50103543667` ⇒ **ubuntu ✅ + windows ✅**（windows 的 `observability-panel` perf 这条**这次过了**），macOS 仍 `queued`（容量）；合并读数：ubuntu ✅×3（115a1 / 116 / 117）· macOS ✅×1（115 attempt 2）· windows ❌❌❌✅（115.39 / 128.72 / 135.93ms 然后 run 117 过）⇒ **候选 #3 perf 是 flake 已实锤（4 次 3 红）**，仍待裁决；ⓐ–ⓖ 三平台都有实机绿证据；执行日志 [`execution-log-20261218-0015.md`](../execution-log-20261218-0015.md)）· 上一版：2026-12-18 00:25（**run 114 剩余 7 类（ⓐ–ⓖ）已修（`c5c2a95`）→ run 115 `50095880384` 读数**：**ubuntu-latest ✅ success**（attempt 1）；**macOS-latest ✅ success**（attempt 2 rerun —— attempt 1 是 `cancelled`，annotation `The job was not acquired by Runner of type hosted even after multiple attempts`，GitHub 容量、不是测试红）；**windows-latest ❌ 只剩 1 条**：`tests/ui/observability-panel.test.tsx` 性能基准「50 个节点流程树渲染 < 100ms」（attempt 1 = 115.39ms / attempt 2 = 128.72ms，两次都超）⇒ 新登记 **候选 #3（⏳ 待裁决）**；ⓖ 的产品侧（`newSessionId()` 毫秒时间戳会撞）**另登记候选 #4（⏳ 待裁决）**、未夹带；三环境 verify **206 文件 / 3045 用例**同数；`git diff --stat -- src/` 空；执行日志 [`execution-log-20261218-0015.md`](../execution-log-20261218-0015.md)）· 上一版：2026-12-17 23:35（**push 批 A/B/C ⇒ CI run 114（`7c6e46c`）三平台读数**：**biome 三平台全清**（`Checked 417 files … No fixes applied.`，批 C 生效）；run 113 的 6 类（批 A/B）三平台全绿；**仍红**：windows `2 failed | 3042 passed` / ubuntu `8 failed | 3036 passed` / macOS `7 failed | 3037 passed` —— 分档见候选 #2（新暴露 2 类：`githooks` PATH-no-node 三平台、`instruction-state` tracked Windows+macOS；旧 #2：`i18n-scan` ×3 / `verify-guard` 边缘④ / `accounts` / `projects`；新发现：`session` id 碰撞 ubuntu）；**未修**（按用户裁决先登记、报方案）；执行日志 [`execution-log-20261217-2335.md`](../execution-log-20261217-2335.md)）· 上一版：2026-12-17 深夜（**CI 红排查 批 C —— CRLF × biome 已证实并修**：gh 拿到 windows-latest 实读 ⇒ `biome check src tests` 报 `Checked 417 files / Found 417 errors`（formatter 要 LF、工作区是 CRLF）⇒ `.gitattributes` 第一行 `"* text=auto" `（带引号，从未生效）改 `* text=auto eol=lf`（`2b6e408`）；仓库外 clone + `core.autocrlf=true` 探针：修前 416/416 CRLF + 417 errors、修后 0 CRLF + exit 0；`--log-failed` 还露出 annotation 上限（10 条）之外的 **5 类 ubuntu/macOS 红** ⇒ 新登记 **CI 候选 #2**（⏳ 待裁决）；`git diff --stat -- src/` 空；执行日志 [`execution-log-20261217-2305.md`](../execution-log-20261217-2305.md)）· 上一版：2026-12-17 晚（**CI 红排查：批 A（4 文件）+ 批 B（2 文件，限 win32）已落地 —— 只改测试、`src/` 零改动**；三环境 verify **206 文件 / 3044 用例**同数（默认 / `LUMEN_LOCALE=en` / `CONCERTOAI_AGENT=concertoai-loop`）；**批 C（CRLF × biome）等用户贴 windows-latest 的「Run npm run verify」输出确认**，确认前不动 `.gitattributes` / `biome.json`、也不先改 `testTimeout`；新建 **CI 候选队列**（CI 自 2026-08-09 起就没绿过，最近 100 次 run 全部 failure ⇒ 长期没人看 CI，**不是 5.6.1 的回归**，**不进 v5.7 已完结的账**）；执行日志 [`execution-log-20261217-2135.md`](../execution-log-20261217-2135.md)）· 上一版：2026-12-17（**v5.6.1 已发布（在线）—— v5.7 完结**：发版提交 `535fc21`（7 文件 / +248 −90）+ tag `v5.6.1` 已推（`HEAD` = `origin/main` = `v5.6.1` = `535fc21`）；`npm publish` ⇒ `+ @concertoai/cli@5.6.1`（`prepublishOnly` 的 verify **206 文件 / 3044 用例**全绿；tarball `concertoai-cli-5.6.1.tgz` / 183 文件 / 1.1 MB / shasum `b11c9b32cb664b8b34340c16853456c1e2a43b9f`）；**registry 实测**（`--prefer-online` 轮询：发布后 0–130s 仍读到 5.6.0，**~138s 转 5.6.1**）：`version` = `5.6.1`、`dist-tags` = `{ latest: '5.6.1' }`、`versions` 末尾含 `5.6.1`、`time.5.6.1` = `2026-12-17T12:31:13.713Z`；线上包真装冒烟 `smoke-install --registry 5.6.1` ⇒ **6/6**；发版后记见 [`execution-log-20261217-2019.md`](../execution-log-20261217-2019.md) §六）· 上一版：2026-12-17（**v5.7 M4 T4.1 发版轮 —— 发版号 `5.6.1`（不升 minor）**：按 plan §2.6 兜底（`CHANGELOG [Unreleased]` 空 + `src/` 零改动 + `files` 不含 `scripts/`），tarball 相对 5.6.0 逐文件 sha256 比对 183 文件同数、6 个 dist chunk 改名（内容只差 `VERSION` 行）、另差 `package.json`（`version` + `overrides.vite`）与 README 状态行 ⇒ 无代码行为改动；**`npm audit` 首跑抓到 1 critical（`vite` 8.3.0–8.3.6 GHSA-p4f5-76q4-ffq7 RCE，`vitest@4.1.12 → vite@8.3.6`，devDependency 不进包）⇒ `overrides.vite` `^8.2.4` → `^8.3.7` ⇒ 解析到 `vite@8.4.4`、`npm audit` 0 漏洞（169 包）**，连带 22 个 lock 条目（全 `dev: true`）；bump 6 处（`package.json` / `package-lock.json` 2 处 / `src/version.ts` / README 状态行 + 依赖审计日期/`vite ≥8.3.7` / `CHANGELOG` 新节 `## [5.6.1] — 2026-12-17`）；20 条发布门逐条取证（三环境 verify **206 文件 / 3044 用例**同数；doctor 真机 **10/10**（sha 恒 `128e06136eadf800`，正例自证 `065e10ba7429422a`）；PTY **12/12**（`> 退出原因: interrupted`）；门 11 变异探针重跑（恒 false ⇒ 5 failed / 29 passed，还原 sha 一致 34 passed）；`smoke:global` **6/6**（version=5.6.1）；`npm pack --dry-run` **183 文件** / 1,137,116 B / 违规 **0** / 分组 4·8·171 不变；`npm whoami` = `mmclqx`）；执行日志 [`execution-log-20261217-2019.md`](../execution-log-20261217-2019.md)；**`npm publish` + tag 待用户看读数确认**）· 上一版：2026-12-17（**v5.7 M3 T3.2 收尾（C-4 第一批）**：`tests/cli/doctor-metrics.test.ts` + `tests/ui/approval-modal.test.tsx` 两文件**只改断言、不动 `src/`**（`git diff --stat HEAD -- src/` 空）；期望值全换 `t()` / `fmt()` 拼整行（否定面针 = 从模板按 `{rate}` 截标签 `rateLabel` / `tplHead`，不抄产品词；保留字面量的只有 fixture 串与文案纪律否定面 `危险` / `0 个引用` / `无影响`）；每文件一条双语护栏（**真跑 `runDoctorCommand` / 真渲染 `<ApprovalModal>`**，en 屏上整行 === `fmt(DICTS.en.metrics.*)` / `DICTS.en.approval.*` + zh 否定面 + 字典契约 51 / 12 键同键非空不同占位符一致）；locale 隔离 `beforeEach` 承重 + `afterEach` 复位；变异探针 M1 仍绿 28 / M1b 红 1（旧字面量）/ M2a 红 1 / M2b 红 3 / M5a 仍绿 28（`afterEach` 非承重）/ M5b 红 2（恰好两条 `zh 正向`）——还原 sha 一致；用例 22 → **28**（12 + 16）；复尺 `--scope=tests --classify` a=695 → **643**（−52：doctor-metrics 21 → 0、approval-modal 35 → 4），`docs/15` 追加 **§8.6 / §8.7**；三环境 verify **206 文件 / 3044 用例**（README 已回填）；判据 C1–C8 全 PASS；执行日志 [`execution-log-20261217-1205.md`](../execution-log-20261217-1205.md)；**M3 完结，T4.1 未开工**）· 上一版：2026-12-17（**v5.7 M3 进行中：T3.1 复尺 + 批次表（C-4）**：`scripts/lib/i18n-scan.mjs` 加五类分类器（`DISK_FORMAT_LITERALS` 15 字面量 / `classifyTestOccurrences` / `classifyProject`）+ `priorityForTestFile`（P0=`tests/ui/*`+`tests/cli/doctor*`、P1=其余 `tests/cli/*`、P2=其他）+ 修 TSX 自闭合 `/>` 词法 bug（S19，selfCheck 18→19；`tests/ui/approval-degrade.test.tsx` 等 +6 处被吞断言恢复）+ `scripts/scan-i18n-coverage.mjs --classify`（仅 `--scope=tests`；文本 + JSON）；`tests/scripts/i18n-scan.test.ts` 43 → **63 条**（+20：TSX 回归 3 / 分类器 11 / 优先级排序 3 / CLI 3）；变异探针 M4 4 failed、M5a 5 failed、M5b 7 failed、M6 8 failed、M7 1 failed，还原 sha 一致 `8e5f1d1e8496`；复尺读数 `--scope=tests --classify` files=206 modules=142 occurrences=1262（exact 186 / loose 527 / neither 549）`classify a=695 b=22 c1=215 c2=245 c3=85 filesWithA=58`；三数对账 **A=621 / B=650 / C=695**（B = `git archive 6272d64` 到 `os.tmpdir` 现算；尺子差 +29 = +55 −26、代码漂移 +45 = 新文件 7 个 +33 + 既有文件被测模块补 t/fmt +12；恒等式 74 = 29 + 45）；`docs/15` 追加 **§八「(a) 类复尺与批次表」**（58 行：P0 19 文件 / 340 处、P1 28 / 281、P2 11 / 74；`(b)` 类 0 处进批次表的机械判据 = 逐文件重算 + 断言 (b) 字面量不在 (a) 处数里）；README **206 文件 / 3038 用例**（三环境同数）；`docs/14` 与 `src/` 零改动；执行日志 [`execution-log-20261217-0024.md`](../execution-log-20261217-0024.md)；**T3.2（第一批）未开工**）· 上一版：2026-12-16（**v5.7 M2 收尾（C-3 分拣：T2.1 扫描口径 + 入库扫描脚本 / T2.2 docs/15）**：T2.1 `scripts/lib/i18n-scan.mjs` + `scripts/lib/i18n-scan.d.mts` + `scripts/scan-i18n-coverage.mjs` + `tests/scripts/i18n-scan.test.ts`（43 条；变异探针 M1 2 failed / M2 22 failed / M3 1 failed，还原 sha 一致）；读数 `--scope=src` files=202 modules=102 occurrences=1094 noI18n 81/881 kinds=literal:1069,jsx-text:25；`--scope=tests` occurrences=1244 exact 186 / loose 517 / neither 541；README 回填 **206 文件 / 3018 用例**（三环境同数）；T2.2 新建 [`docs/15-本地化覆盖分拣.md`](../15-本地化覆盖分拣.md)（四桶 A 465 / B 252 / C 216 / D 161 + 每桶 12 条抽样 + Top 20 + 建议优先级 + 已知边界）；执行日志 [`execution-log-20261216-2145.md`](../execution-log-20261216-2145.md)）· 上一版：2026-12-16（**v5.7 M1 收尾（C-1 补记 + C-2 一行）**：看板新建 v5.7 段（按任务书列 M1–M4 + T1.1–T4.1，不是候选队列）；T1.1 `be53867` C-1 补记：`v5.4-v5.6-iteration-log.md` 原文不动 + 三处指针（按锚句，唯一匹配）+ 文末 `§十、补记（2026-12-16，v5.7 轮）`，`node scripts/check-iteration-log.mjs` exit 0 三项全绿（范围外引用 6 → 14，允许列出不判红）；T1.2 `1e02b98` C-2 一行：`TASKS.md` 第 99 行第 3 格 `⏳ **待裁决**` → `✅ **已完成（2026-12-07）**`（1 增 1 删、行数 1904 不变、口径格未动）；`node scripts/check-doc-links.mjs` exit 0（19 文件 / local=80 / dead=0）；`npm run verify` **205 文件 / 2975 用例**；`U+FFFD = 0`；执行日志 [`execution-log-20261216-0246.md`](../execution-log-20261216-0246.md)；任务书 §0.5 记一处偏离（T1.2 验收 8 的「该行 `待裁决` 0 次」实测做不到 ⇒ 判据改以「`⏳ **待裁决**` 全文 0 次 + 第 3 格 === 已完成」为准，口径格描述文字里那 1 处不动））· 上一版：2026-12-15（**v5.6.0 发版轮（C）**：18 条发布门逐条取证（见 [`execution-log-20261215-2125.md`](../execution-log-20261215-2125.md) §二）+ 版本 bump `5.4.0 → 5.6.0`（`package.json` / `package-lock.json` 两处 / `src/version.ts` / `README.md` 状态行）+ `[Unreleased]` 落成 `## [5.6.0] — 2026-12-15`。读数：三环境 verify `C14a/b/c` 均 **205 文件 / 2975 用例**；`smoke:global` **6/6**（tarball，version=5.6.0）；`npm pack --dry-run` **183 文件** / 1.08 MB，违规 **0**（分组 4/8/171 与 v5.4.0 逐项相同）；真机 doctor **10/10**（sha 恒 `128e06136eadf800`，正例自证 `065e10ba7429422a` + `.v3.bak`）；真 PTY **12/12**（`> 退出原因: interrupted`）；门 11 本轮重跑（`isToolErrorContent` 恒 false ⇒ handoff.test.ts 5 failed、还原 sha 一致 ⇒ 34 passed）；`npm whoami` = **mmclqx**。**发版轮抓到一条新事实并修复**：`npm audit` 报 1 high（`ink@7.1.1 → ws@8.21.3`，GHSA-37g9-w4hg-h9qr，运行时依赖）⇒ 沿用 5.4.0 做法 `overrides` 加 `"ws": "^8.23.2"` ⇒ `ws@8.23.2 overridden`、`npm audit` **0 漏洞**、verify 复跑全绿。**已发布（2026-12-15，用户确认后执行）**：`npm publish` 成功（`npm view version` = `5.6.0`、`dist-tags.latest` = `5.6.0`、`time.5.6.0` = `2026-12-15T13:55:16.628Z`）、tag `v5.6.0` 打在 `f0d33be`、`node scripts/smoke-install.mjs --registry 5.6.0` ⇒ **6/6**、`git push origin main` + `v5.6.0` 后 `origin/main..HEAD` 为空）· 上一版：2026-12-15（**v5.6 候选 9 ✅ 证据 header 记 `# durationMs`、`verify-guard.mjs` 一行不改**：落地 `scripts/instruction-state.mjs` 两处——`runCriterion` 记 `startedAt` / `durationMs` 并回传（只测子进程那段）、`writeEvidenceLog` header 在 `# at:` 后加 `# durationMs: <毫秒>`；**JSON 证据条目未写 `durationMs`**（不进 digest / pass 判定）；`verify-guard.mjs` 零改动（通过行仍 `C9a OK N 文件 / N 用例`，源码无时钟调用）。用例 **+6**（`instruction-state.test.ts` T1/T2/T3/T4/T6 + `verify-guard.test.ts` T5）**修前 T1/T2/T3/T4/T6 红、修后 6 passed**；变异探针 **M1 ⇒ 红 4 条（T1/T2/T3/T4，比原计划多 T4——T4 也从 header 读耗时）/ M2 `durationMs=0` ⇒ T3+T4 / M3 进 pass 判定 ⇒ T4+T6**，还原 sha `cd9da14d5e137f8d` 一致；全量 verify **205 文件 / 2975 用例**（`npm run verify` 首跑抓到一个 biome 格式红并已修，`4047b44`）；**v5.6 候选至此全清（1/2/3/4/5/6/7/8/9/11/12/13 ✅）⇒ 下一步：发版**（整理 `[Unreleased]` + 18 条发布门 + 版本 bump + npm publish + tag））· 上一版：2026-12-15（**候选 9 方案确认，仅记录未开工**：用户裁决「做——耗时进证据 header、guard 不碰时钟」，方案已确认并已 `instruction-state write` 登记判据 C1 / C2 / C3 / C4a–C4c（`write` 覆盖候选 13 的 done 记录时**自动归档进 history** ⇒ 候选 12 的归档能力再次自证）；本轮只记录、未动代码，明天开工；顺序：先用例跑红 → 改两处 → 探针 → 收尾 → **发版**）· 上一版：2026-12-15（**v5.6 候选 13 ✅ `instruction-state` 的 `expectContains` 比对前先剥 ANSI（与摘要同源）**：2026-12-15 用户裁决取向 ①。落地 `scripts/instruction-state.mjs` 的 `runCriterion`——`plainOutput = stripAnsi(output)`（与 `digestOf` 同一份实现，来自 `scripts/lib/signal-lines.mjs`），`missing` 改用它；**只剥输出侧**，`run.output` 仍是原始带色文本（证据全文原样落盘）；期望值按屏幕可见文本写（期望自带颜色码不承诺命中）；三入口（`check` / `--step --status done` / `--set-status done` / `dedup`）都走 `runCriterion`，改一处同时生效。新增 `tests/scripts/instruction-state.test.ts` describe「候选 13」**5 条**（T1 带色命中 / T2 否定面缺期望仍 exit 20 / T3 带色 OK 但 exit(1) 仍 exit 20 / T4 终态入口同源 / **T5 证据全文保留原始带色——M3 的断言落点**）；修前 T1/T4/T5 红、修后 5 passed。变异探针 **M1/M2/M3 精确红 3/2/1（M3 恰好只红 T5）**、还原 sha `00909182ceff321b` 一致、基线 119/119；三环境 verify **205 文件 / 2969 用例**同数全绿（`C13a/C13b/C13c OK`）；提交 `85421d2`。**另如实记**：候选 13 的 `write` 覆盖了候选 12 的 `done` 记录——新版 `cmdWrite` 自动归档进 history（第 19 行，`status=done`）⇒ 候选 12 的归档能力当场自证。**下一步按用户裁决：候选 9（耗时进证据 header、guard 不碰时钟）→ 发版（整理 `[Unreleased]`）**）· 上一版：2026-12-15（**v5.6 候选 12 ✅ `instruction-state write` 覆盖旧记录一律归档**：2026-12-14 用户裁决取向 ① + `kind` 复用 `instruction-archived`。落地 `scripts/instruction-state.mjs` 的 `cmdWrite`——不论旧记录 status 都先 `appendHistory` 再覆盖；`done`/`blocked`/`abandoned` 不提问、不 exit；`status` 取旧记录真实值（不写死 `abandoned`）；`done` 附 `doneProof` 摘要（`at/head/reason/tiers`，不含逐条 criteria）；`blocked` 附 `blockedReason`；`in_progress` 分支原样不动。新增 `tests/scripts/instruction-state-write-archive.test.ts` **7 条**（含否定面「首次 write 不写空壳」+ in_progress 不回归）。变异探针 **M1/M2/M3 精确红 5/3/7**（M3 如实记：首次 write 也被污染故不止 T6 红）、还原 sha 一致；三环境 verify **205 文件 / 2964 用例**同数全绿（`C12a/C12b/C12c OK`）；提交 `3ab67e5`。**另登记候选 13**：`instruction-state` 的 `expectContains` 比对的是**含 ANSI 的原始输出** ⇒ plain 文本断言（如 `"Test Files  1 passed"`）在 vitest 带色输出下恒假红（本轮 C1/C2 实测 `dedup` 报 not-done 而单跑 7/7 全绿；本轮在 `NO_COLOR=1` 下推进判据，如实记））· 上一版：2026-12-14（**v5.6 候选 5 ✅ 非 deepseek 收到 `auto` ⇒ 启动期可读报错**：用户裁决取向 ①。落地 `src/cli/provider-runtime.ts`（非 deepseek + `isAutoModel` ⇒ `console.error` 三问 + `exit 1`；`defaultModelForProvider()` 唯一口径；**不静默改成默认模型**、**合法模型名照旧不拦**）+ `src/core/model-switcher.ts`（`MaybeSwitchModelOptions.provider`；非 deepseek 不展开、交下游唯一解析点报错——**同族第二处**，本轮读码发现：原先 `chat --provider ollama -m auto` 会把 `deepseek-v4-flash` 发给 ollama）+ `src/cli/index.ts`（`resolveStartupModel(cliModel, provider)` 接线）+ i18n `modelCmd.autoNotSupportedByProvider`（zh/en 同构，`modelCmd` 键数 **28 → 29**，`tests/cli/model-i18n.test.ts` G3 的键数守卫当场判红、已同步）。用例 **+15**（新 `tests/cli/provider-auto-nondeepseek.test.ts` 14 条 + 翻面 `provider-runtime-auto.test.ts` 旧否定面拆两条）⇒ **204 文件 / 2957 用例**三环境同数全绿（`C5a/C5b/C5c OK`）；**变异探针 M1/M2/M3 精确红 6/2/1、还原 sha 一致**；**真 TTY**（node-pty）`base` 23/23（zh+en，en 屏上无 CJK，exitCode=1）/ `m3`（去掉 index.ts 传 provider 并重建 dist）⇒ 屏上无那句报错、反而进 chat 打「auto 预设：使用 DeepSeek V4 Flash」⇒ 读数抓得到「少接一处」。提交 `44836d7`。另：上一轮按用户授权把候选 11 的两条坏判据 `supersede` 为 `C2-g1`（`npx vitest run` 取代 npm 把 `--silent` 粘进 path 的假红）/ `C3-g1`（真读文件取代「跑死链检查」的假绿），8 条变异探针证明新判据有牙、`dedup` 已转 `verdict=done`。**但候选 11 的记录在候选 5 `write` 后被覆盖**：`write` 只在旧记录 `status === 'in_progress'` 时归档，候选 11 已是 `done` ⇒ 直接覆盖、**历史里查不到**（实测 `.git/concertoai-instruction-history.jsonl` 最后三条 `instruction-archived` 都是 2026-12-07 的，12-14 只有两条 `criteria-supersede`）⇒ 已登记为**候选 12**；候选 11 的结论以本看板与 `1791d75` 为准）· 上一版：2026-12-07（**候选 11 ✅ 文档死链装上闸门**：用户裁决取「只判活文档 + 修那 1 条」（② 全仓判红要批量修 177 条、动已归档审查记录，与「不重建原件」相冲）。落地 `scripts/lib/doc-links.mjs`（唯一口径）+ `scripts/check-doc-links.mjs`（只读入口，退出码 0/1/2/3 四档可分）+ `scripts/lib/doc-links.d.mts`（strict TS 能 import `.mjs`，先例 `cost-gate.d.mts`）+ `tests/docs/doc-links.test.ts` **11 条**（D1a/b/c、D2、D3、D4、D5a/b + 解析层 3 条）。**活文档 19 文件 / local=73 / dead=0**（原来是 1，已修 `TASKS.md` 那条多退一级）；`--scope=all` 兜底 `367 / 330 / 176`（全在历史文档：86 + 55 + 35）。**M1–M5 全部按预期、还原 sha 一致、还原后复绿**，其中三条是「读数本身在证明判据的必要性」：**M2 `exists` 恒 true ⇒ 只红 D4、D2 变绿**、**M4 正则永不匹配 ⇒ 红 D3+D4、D2 仍绿**（D3 的存在理由）、**M5 `stripFences` 变恒等 ⇒ 红 D4 + 其单测、D2 仍绿**（所以不许拿「M5 绿」当「`stripFences` 可删」）。**D4 上线第一天就抓到实现真缺陷**：`isExternalTarget` 把 `src/x.ts:22-40` 判成外链（`EXTERNAL_RE` 允许 scheme 带 `.`），使剥行号那段成为死代码 ⇒ 改成「先 normalize 再判外链」，`local` 4→5。**尺子坏过一次**：探针读取器只抓 `D*` 用例名，M5 红 2 条只报 1 条 ⇒ 改为「抓全部失败名 + 与 `N failed` 对数，不一致即判读数无效」。三环境 **203 文件 / 2942 用例**同数全绿（README 已回填）。另：候选 9 按裁决**排后**，但「guard 依赖时钟」已落 [`09-踩坑记录/2026-12-07-guard把耗时并进读数会让判据依赖时钟.md`](../09-踩坑记录/2026-12-07-guard把耗时并进读数会让判据依赖时钟.md)（**不进 AGENTS**）。**执行方式如实记**：写代码开工时发现 `scripts/lib/doc-links.mjs` / `scripts/check-doc-links.mjs` / 那条链接的修法**已在工作区出现且不是本会话所做**（mtime 落在我上一笔提交之后、本轮开工之前；参数与用户裁决一致）⇒ 按第 31 条取证后**采纳并逐项复核**（实测 `--scope=live` 为 `19/73/0`、`--scope=all` 为 `367/330/176`，与登记读数一致），本轮补齐缺的判据用例与文档）· 上一版：2026-12-06（**候选 10 ✅ 落盘缺口补齐**——用户报「最近很多天没有生成执行日志等」，盘上查出**两个形态**：① 12/02 那晚（候选 6 收尾 `6189ccd`）**没有新建** `execution-log-20261202-*.md`，只往 11/27 那份里追加 ⇒ 按文件名扫日志的人看不到那一晚做过什么；② `CHANGELOG.md` 的 `[Unreleased]` 从 5.4.0 起一直写着「暂无未发布变更」，而 v5.4.0 之后有 **36 笔**提交、含 **3 项用户可见修复**（`/model` 文案、`chat --model auto` 崩溃、状态条 `¥`/括号/角色标签）。**共性：两条都绿得看不出来**（`git status` 干净、看板全 ✅、verify 全绿），同族于 `biome check docs` 查 0 个文件仍 exit 0。落地：12/02 遗留先提交 `d066387`（踩坑记录 + 两处死链引用）、新建今日日志 `execution-log-20261206-1620.md`、`[Unreleased]` 按 36 笔逐项对账回填。**未做（如实记）**：「执行日志按会话新建」没有加机械判据——先要定义「什么算一次会话」，本轮不夹带。**同轮新登记候选 11**：文档相对链接指向不存在的文件（只读扫描 366 个 `.md` / 330 条本地链接 ⇒ **死链 177 条**，其中**活看板 1 条**、历史归档 176 条；`AGENTS`/`README`/`CHANGELOG` 均 0），**待裁决范围**）· 上一版：2026-11-27（**v5.6 候选 6 ✅ 19/19 收齐**：剩 13 个 spawn 类测试文件**逐个核对**后 **4 个加、9 个不加**（「见到 spawn 就加」是明确禁止的口径）——满载取证用 **2 个全量同跑 ×2 轮 + 3 个全量同跑 ×1 轮**，7 次读数每轮 202 文件 / 2931 用例全绿，按用例取最大耗时再与**它自己的逐条超时**算占用率（光看「谁慢」会把 `endpoint-unreachable` 的 20794ms 判成最危险，而它本就带 120s）；加阈值的 4 个统一 `vi.setConfig({ testTimeout: 30_000 })` + 注释写明满载读数与「不改判据」：`auto-low-option` **4954ms / 99%**、`preflight` 2659ms / 53%、`platform-e2e` 2407ms / 48%、`help` 的 `maybePrintWelcome` 两条 2272ms / 45%（同文件起真 CLI 的 8 条早有 200s/300s）。**变异探针 4/4 命中、还原 sha 一致**（`30_000`→`100` ⇒ 恰好红在预料的那条，无多余红）。**尺子坏过两次、都留痕**：① 读数没剥 ANSI ⇒ 三格全读成「绿=0 红=0」，修法加了「读不到汇总行 ⇒ 本次读数无效」的 fail-closed 判据；② 逐条超时扫描只认旧签名 `}, N)` ⇒ 误判 `suggestion` 需要加（它本就有 `{ timeout: 200_000 }`），已**完全还原**（`git diff` 为空）。用例数**不变**（本轮只加配置、没加断言）⇒ README 的 2931 不用回填；`CONCERTOAI_AGENT=concertoai-loop` 与 `LUMEN_LOCALE=en` 双环境 **202 文件 / 2931 用例**同数全绿，`verify-guard --id C6` 读数 `C6 OK 202 文件 / 2931 用例`；`instruction-state dedup` 终态重跑 7 条判据全 PASS（verdict=done）。**上一版：v5.6 候选 8 ✅**：`--followup --kind criteria` 现在能声明 `--must-be-tracked a,b`——**只补写入口，判定侧一行没加**（`runCriterion` / `digestOf` / `doneProof.tiers` 早就在判）；类型口径抽成 `assertMustBeTracked` 供 `write` 与命令行共用（错误文案一字未改）；**不传就不写这个键**（状态文件字节不变），无值 / 空项 / 非 criteria 同给 ⇒ exit 2。用例 **+7**（G1–G6）⇒ **202 文件 / 2931 用例**，默认 + `LUMEN_LOCALE=en` 双环境同数全绿；**变异探针 4/4 命中、无多余红，还原 sha `ac41139e611b3ea8` 一致**。加严了一处判据：G2 断言 digest 的 `^未入库：<完整相对路径>（`，不是「含『未入库』三个字」——后者在路径截断/弄错时照样绿。**上一版：v5.6 候选 7 ✅**（判据失败时不再「不可归因」——A 层 `a8e1a11` 新增 `scripts/verify-guard.mjs`（失败打信号行 ≤8 + 尾部 40 行 + 总行数；通过只一行）+ `scripts/lib/signal-lines.mjs` 作信号行唯一口径；B 层 `a5496cc` `digestOf` 失败补信号行（≤300 字 + 剥 ANSI 不破）、四处失败打印给「证据全文：<logPath>」；**升级判据** C4a/b/c → `superseded`（`--approved-by user`）换成 `C4x-g1`。用例 +18 ⇒ 202 文件 / 2924 用例，三环境同数全绿；**变异探针 14/14 命中、还原 sha 一致**。**新判据上线第一天就抓到真红**（信号行直指 `× Formatter would have printed…`，改前只会说「退出码=1」）。**新登记候选 8/9**）
>
> 上一版：2026-11-24 凌晨（**v5.6 候选 3 ✅ 三笔收齐**：① `3ee9125` 单位只说一次（`¥` 收进 `costValue`、删 `status.yuan`）/ ② `1401a2f` 括号形态交 `status.paren`（en 下全角括号清零）/ ③ `5b0a60f` 消息角色标签进 `ui.role*`。三环境 verify **201 文件 / 2906 用例**同数全绿；变异探针 M1（③ 改回硬编码中文）⇒ 恰好红 2 条且 zh 那条仍绿，还原 sha 一致。**同轮如实记两件事**：① `LUMEN_LOCALE=en` 全量**红过一次**（`commander-errors` 的 `en.stderr` 为空），单跑与前后两次全量复跑均绿 ⇒ **偶发、且原断言没有 message 无法归因**；已把「命令 + 退出码」补进断言消息（下次必点名是哪条、是否子进程没起来），**没有**用自动重试把它抹绿；② 尺子自证时坏过两次（`node -e` 内联注入把换行转义双吃成假红 / 探针脚本 off 分支 `from` 写反 ⇒ fail-closed 报「注入点未命中」），均已如实写进提交说明）· 上一版：2026-11-16 深夜（**v5.4.0 ✅ 已发版（C 完成，18 条发布门逐条取证）**：三环境 verify **192 文件 / 2843 用例**同数全绿 · smoke 6/6 · pack **183 文件**违规 0 · 真机 doctor **10/10** · 真 PTY **12/12**。**顺带抓到两件本该漏掉的事**：① `README.md` 状态行仍写着 v5.3.0 + 旧读数（手改 `package.json` 不会提醒你 README 也写着版本号，已修）；② **`v5.3.0` 的 git tag 从未打过**（本地与远端最高只到 `v5.2.0`，而 npm 上 5.3.0 已发布且是 `latest`，发布点锁定 `a85c823`——**用户裁决：不补**——理由不是「忘了打」，而是「补历史 tag 是改既有发版记录」，见下方候选）。**npm publish 已完成（用户裁决 1）：`npm view version` = `5.4.0`、`dist-tags.latest` = `5.4.0`、发布时间 `2026-11-16T15:56:43.373Z`；线上包真装冒烟 `--registry 5.4.0` ⇒ 6/6**）· 上一版：2026-11-15 深夜（**v5.4 候选 1 ✅ `b016e9b`**：prune 与守卫的「真实会话」判据统一为三态事实源 `sessionFileState()`（exists/absent/unknown，**禁用 existsSync**——实测它把错误吞成 false）；prune 侧 `unknown`⇒**保留·未核验**（新增第三态）、守卫侧 `unknown`⇒判红（取向各自保守）；汇总行分开计数 + `--yes` 前先念账；**真机读数：146 个目录里 145 个从「永不清理」变成「可清理」**，与改动前独立盘点逐项对上；变异探针 M1–M8 各自精确红、真实 home 目录数前后均 146；三环境 verify **191 文件 / 2839 用例**同数全绿）· 上一版：**v5.4 候选 2 ✅ `53ecfaa`**：AGENTS.md 已知边界 B4 从「不受守卫约束」改「已关闭」，原推荐的 `__setHomeForTest` 修法**保留但标「已被实测否决」**（不删词：将来凭记忆再提得能搜到否决记录）+ 文档事实护栏（变异探针 M1–M3 各自精确红、还原 sha 一致）+ user-guide 补 `handoff list / prune`（5.3.0 发版漏项）；三环境 verify **189 文件 / 2817 用例**同数全绿）· 上一版：**v5.3 收尾完成**：N1 ✅ `944c115` / N4 ✅ `1e85244` / T3.1 文档 ✅ `ae430e9` / A 测试隔离污染真实交接单 ✅ `9e10182` / **C = T4.1 收尾验证 + 18 条发布门 ✅（2026-11-15）**——C 抓到并修掉一个真缺陷（**Ctrl+C 退出时交接单 ④ 栏写「正常收尾」**：Ink 在 `useInput` 之前截走 Ctrl+C、raw mode 不产生 SIGINT ⇒ `App.tsx` 两处收尾调用是真机死代码；改用 `process.on('exit')` 兜底，真 PTY 12/12、变异删装配行 ⇒ 探针自己判红）。三环境 **187 文件 / 2781 用例**同数全绿 · smoke 6/6 · pack 179 文件三项排除 · 18 条发布门逐条取证。上一版：**✅ v5.2.0 已发布**：`npm publish` 成功、`latest` 已指向 5.2.0、tag `v5.2.0` 已在远端；线上包真装实测 6/6 冒烟 + 产物内容 10/10 + 真机行为 14/14）
> 当前里程碑：**✅ v5.7 已完结（2026-12-17 发版 / 2026-12-18 收尾）**——M1–M4 全 ✅（M1 C-1 补记 + C-2 一行 · M2 C-3 口径 + 扫描器 + `docs/15` · M3 C-4 复尺 + 批次表 + 第一批 2 文件 · M4 发版轮）；**实发 `5.6.1`**（plan §2.6 兜底：`src/` 零改动不升 minor；`npm publish` 成功、tag `v5.6.1` = `535fc21` 已推、registry `latest: 5.6.1`、线上包冒烟 6/6）；三环境 verify **206 文件 / 3045 用例**同数全绿；**闸门 1 未点选**（`docs/15` 模块点选留给 5.8）· 计划 [`v5.7-dev-plan.md`](./v5.7-dev-plan.md) · 任务书 [`v5.7-dev-tasks.md`](./v5.7-dev-tasks.md) · 上一里程碑：**✅ v5.6.0 已发版（2026-12-15）**——18 条发布门逐条取证 + 版本 bump + `npm publish`（`npm view version` = 5.6.0、`dist-tags.latest` = 5.6.0、`time.5.6.0` = `2026-12-15T13:55:16.628Z`）+ tag `v5.6.0` 打在 `f0d33be`（`--registry 5.6.0` 线上包真装冒烟 6/6）；v5.6 候选全清（1/2/3/4/5/6/7/8/9/11/12/13 ✅） · 上一发版里程碑 **✅ v5.4.0 已发版（2026-11-16）**——候选 2 ✅（文档 B4 与事实相反）/ 候选 1 ✅（prune 判据三态事实源）/ 候选 3 ✅（文案断言同源）/ B ✅（`detail` 走 i18n）/ A ✅（1122 处分类盘点）/ **C ✅（18 条发布门逐条取证）** · 三环境 **192 文件 / 2843 用例**同数全绿 · smoke 6/6 · pack 183 文件违规 0 · 真机 doctor 10/10 + PTY 12/12 · 上一里程碑 **v5.3.0（2026-11-15）**：N1 ✅ / N4 ✅ / T3.1 文档 ✅ / A ✅ / **C ✅**（T4.1 三环境 verify + 18 条发布门逐条取证；C 顺带修掉「Ctrl+C 退出 ④ 栏写成正常收尾」的真缺陷）· 三环境 **187 文件 / 2781 用例**同数全绿 · smoke 6/6 ——**⚠️ 该版 npm 已发布但 git tag 漏打**（见下方候选）· 再上一里程碑 **✅ v5.2.0 已发布（2026-11-13）**（G1 ✅ + N1 ✅ + N2 ✅ + N3 ✅ + N4 ✅ + N6 ✅ · 线上 `@concertoai/cli@5.2.0`）
> 基于：[v5.0 开发计划](./v5.0-dev-plan.md) · [v5.0 开发任务](./v5.0-dev-tasks.md) · 历史：[v4.2 开发任务（已并入 v5.0 M1）](./v4.2-dev-tasks.md) · [v4.1 开发任务](./v4.1-dev-tasks.md) · [v4.0 开发任务](./v4.0-dev-tasks.md)

---

## 🆕 v5.9（**i18n 第二批 + plain 大 diff 折叠** · 有 plan / tasks 的版本：M0–M3 + T0.1–T3.1，**不是候选队列**）

> 计划：[`v5.9-dev-plan.md`](./v5.9-dev-plan.md) · 任务书：[`v5.9-dev-tasks.md`](./v5.9-dev-tasks.md)（**2026-12-26 用户已确认**，三处闸门已点）
> 依据：用户 2026-12-26 裁决（**选 A（i18n 第二批，头部 3–5 个 A 桶文件、排除 D 桶 `guide-render.ts` / `handoff.ts`）+ C ② 叉（plain 大 diff 折叠，可读性修改、不宣称修好 #11）**；**B 不动 ／ D 下一轮打包 ／ E 维持不动**）+ 同轮**三处闸门**（**A = A1** ／ **B = B1** ／ **C = C1**）；2026-12-27 用户「**按已确认的 A1 / B1 / C1 开工——instruction-state write → T0.2 建看板 v5.9 段 → T1.x**」+ 2026-12-27 21:0x 用户裁决（**第八次 #11 复现后：C ② 叉（M2）提到 A1 之前 —— 先修 C ② 叉再继续 A1**；理由：A1 的 i18n 迁移会频繁触发 `edit_file` 大 diff）
> 基线 `2ed50b3` · verify **210 文件 / 3129 用例**（v5.8 `prepublishOnly` 现跑）· 已发布 `@concertoai/cli@5.7.0` · 发版目标 **5.8.0**（minor）· 预估 **8.6h**
> 闸门裁决落点（不重开）：**A1** —— 5 个文件 = `src/cli/slash/agent.ts` 34 + `src/workflow/parser.ts` 28 + `src/cli/project.ts` 23 + `src/ui/ReviewReport.tsx` 21 + `src/cli/account.ts` 19 = **125 处**（未选：A2 3 个 85 / A3 4 个 106 / A0 不做）；**B1** —— plain 也认 `[v]`（折叠行复用 `dict.diffFold`，展开上限 `MAX_FULL_DIFF_LINES` = 500 + `diffTruncated` 行 ⇒「按 v 查看完整 diff」第一次为真）；**C1** —— 复用 `COLLAPSED_DIFF_LINES` = **12**（不新增常量；代价：§0.4-3 那条 21 行 plain 断言按新口径改并写明原因）
> **红线**：**#11 维持 ⏸ 挂起**（C ② 叉是**可读性修改**，**不宣称修好 #11**；`App.tsx` 的按键分发 / `useInput` / raw mode / `SessionPicker` 一个字不动）
> **顺序调整（用户 2026-12-27，第八次 #11 复现后）**：**M2（T2.1–T2.4）先做 → 再继续 M1 剩余（T1.3 收尾 / T1.4）→ M3**（原「M1 → M2」顺序作废）；闸门 A1 / B1 / C1 与任务书内容不变；已落地：T1.2 迁移 `20bf6b2`（occurrences 1048 → 923、5 文件命中 0）、T1.3 的 5 个同源测试文件 `3065515`（双语护栏 / 变异探针 / 真链路读数未做 ⇒ T1.3 仍 🔄）

| 里程碑 | 任务 | 状态 | 出口（做到哪算完） |
|---|---|---|---|
| **M0** | T0.1 流程闸门 + T0.2 看板建段 | ✅ **已完成（2026-12-27）** | 判据登记（`.git/concertoai-current-instruction.json`，C1–C3 RED / C5 GREEN 红线守卫）+ 本段落盘 |
| **M1** | T1.1 文案表 / T1.2 迁移 125 处 / T1.3 同源 + 双语护栏 + 变异探针 / T1.4 复尺 | 🔄 **进行中**（T1.2 ✅ `20bf6b2` ／ T1.3 部分 `3065515` ／ T1.1 表只在 `.tmp` 未落盘 ／ T1.4 未做） | 验收 1–9（闸门 A1） |
| **M2** | T2.1 现状取证（只读）/ T2.2 `renderPlainLines` 折叠 / T2.3 用例 + 探针 / T2.4 文档 | ✅ **已完成（2026-12-28）** —— T2.1 ✅（只读）／ T2.2 ✅ + T2.3 ✅（改码与用例同批提交 `7b65749`）／ T2.4 ✅（`CHANGELOG [Unreleased]` + `ARCHITECTURE` **D100** + 看板 #11 第 4 格追加） | 验收 10–16（闸门 B1 / C1） |
| **M3** | T3.1 发版轮（**5.8.0**） | ⬜ 未开工 | 验收 17–20 |

| 任务 | 内容 | 状态 |
|---|---|---|
| **T0.1** | 流程闸门：plan + tasks 同批提交 → 用户确认（2026-12-26）→ `instruction-state write` 登记 C1–C5 | ✅ **已完成（2026-12-27）** —— 写盘成功（判据 5 / 步骤 4 / currentStep=1）；基线 C1 RED（v5.9 段 0）／C2 RED（5 文件 34/28/23/21/19）／C3 RED（plain 850 行 = 3 行）／C4 RED（未推）／C5 GREEN（红线守卫） |
| **T0.2** | 看板新建 v5.9 段（标题行 + 里程碑表 + 任务表 + 闸门裁决一行） | ✅ **已完成（2026-12-27）** —— v5.9 段标题全文 1 次、v5.8 段标题仍 1 次、`check-doc-links` exit 0 |
| **T1.1** | 5 文件 125 处**文案表** + 边界核对 + 词典分组落点（docs-only） | 🔄 **部分（2026-12-27）** —— 125 处清单已跑出（34 / 28 / 23 / 21 / 19 逐条带 `行:列 [kind] 原串`），**只存在于 `.tmp-c59-t11-inventory.txt`、未落盘为文档**；本轮把清单原文转录进 `docs/execution-log-20261227-2100.md` §三（**文档侧补齐**）；**未做**：逐条「进不进词典 / 复用键」判断列 + 分组落点表 |
| **T1.2** | 迁移：`i18n/{zh,en}.ts` + 5 个模块（`slash/agent.ts` / `workflow/parser.ts` / `cli/project.ts` / `ui/ReviewReport.tsx` / `cli/account.ts`） | ✅ **已完成（2026-12-27，`20bf6b2`）** —— 新增 `slashAgent`（33 键）+ `projectCmd`（20）+ `accountCmd`（19）；扩 `workflow`（+27）+ `reviewer`（+14）；复尺 **occurrences 1048 → 923**、5 文件命中 **0/0/0/0/0**；`promptSecret` 提问句算进局部变量两处共用；`DEPENDENCY_RULES` 改 `reasonKey`；typecheck 零错误 / biome 通过 / verify 210 文件 3129 用例全绿 |
| **T1.3** | 测试同源 + 双语护栏（双向）+ 变异探针 + 真链路读数 | 🔄 **部分（2026-12-27，`3065515`）** —— 5 个同源测试文件改读词典 + 各补 `beforeEach setLocale('zh')`（`account` / `project` / `slash-agent` / `parser` / `review-report`）；定向 5 文件 **89 passed**；`npx biome check --write tests/cli/project.test.ts`（格式 1 处）；`npm run verify` **210 文件 / 3130 用例**全绿（默认环境）；5 文件 `U+FFFD` = 0；**未做**：双语护栏（`tests/i18n/batch2-coverage.test.ts`）／变异探针 M1–M3 ／ `beforeEach` 承重 M 型探针 ／ 真链路读数（`LUMEN_LOCALE=en` 屏幕）／ `tests/cli/project-isolation.test.ts` 同源 ／ 三环境 verify |
| **T1.4** | 复尺（1048 → 923）+ `docs/15` §8.9 进度行 + en 表头对齐登记 | ⬜ 未开工 |
| **T2.1** | plain 现状 + 阈值取证（**只读**） | ✅ **已完成（2026-12-27，只读）** —— 八档读数（探针 `.tmp-c59-t21-plain-probe.mts`）：**全是 3 行**（`title,detail,buttons`）、**0 fold**；**Ink 帧** 850 ⇒ 859 行 / 86546 字符 / 首帧 **37.22ms**（min 3）、2000 ⇒ 2009 行 / 202696 字符 / 71.51ms ⇒ 结论 = `renderPlainLines` 把整段 detail 作为**一行**推出、由 Ink 折成 859 行；`fullDiff:true` 下 plain 仍 3 行 ⇒ 「按 v 查看完整 diff」**是假话**（复证 B1）；**8 条被锁断言**逐条现状 = 5 个测试文件 **100 passed**；第 6 条（`approval-text.test.ts:100-105`）今天 3 行绿、阈值 12 ⇒ **必红**（改口径、不删断言）；**rich 折叠卡 17 行**（不传 intent）对拍 ✓；`git status --short` 里 `src/` `tests/` 零改动；读数原文 = 执行日志 `docs/execution-log-20261227-2331.md` §三 |
| **T2.2** | 改码：`src/ui/approval-text.ts` 一个文件（`renderPlainLines` 的 detail 折叠 + 认 `fullDiff`） | ✅ **已完成（2026-12-28，`7b65749`）** —— 新增纯函数 `renderPlainDetailLines(options, dict)`：`raw = detail.split('\n')`（**不 `parseDiff`**）／**≤ `COLLAPSED_DIFF_LINES`(12) 仍单行逐字节**／超阈值前 12 行 + `diffFold` 行／`fullDiff:true` 前 500 行 + `diffTruncated` 行；不新增词典键与常量；`renderDetailLines` / `parseDiff` / `selectCollapsedIndices` / `modals.tsx` / `App.tsx` 零改动 ⇒ `git diff --name-only` = 该文件 + 2 个测试文件 |
| **T2.3** | 用例（台阶自证 + 否定面）+ 变异探针 3 枚 + 帧读数 + 改口径那一条 | ✅ **已完成（2026-12-28，`7b65749`）** —— `tests/ui/approval-text.test.ts` 52 条（台阶自证：阈值−1 / 阈值 / 阈值+1 / 60 / 850；否定面「≤ 阈值仍单行」；`fullDiff` 展开 60 / 600 / 2000；shell / model 同规则；双语 en 零 CJK）+ `approval-degrade.test.tsx` 补 1 条（小 detail 仍是单行原貌）；**改口径 1 条**（原 21 行 plain 三行 ⇒ 改成 ≤ 阈值时三行 + 就近折叠用例，注释写明边界变了）；**变异探针 3 枚实测**：M1 `<=` → `<` ⇒ 3 failed ／ M2 删 `fullDiff` 分支 ⇒ 2 failed ／ M3 fold 文案写死中文 ⇒ 1 failed，三次还原后 sha256 一致（`f106efff096559ba`）；**帧读数**：850 行 plain ⇒ **15 行 ApprovalLine / 帧 19 行 / 1 694 字符 / 首帧 8.63ms**（T2.1 基线 859 行 / 86 546 字符 / 37.22ms）、2000 行 ⇒ 19 行 / 1 694 字符 / 5.84ms；**rich 折叠卡 17 行不变**；三环境 verify **210 / 3139** 同数 |
| **T2.4** | 文档：`CHANGELOG [Unreleased]` / `ARCHITECTURE` **D100** / 看板 #11 行**只追加**一句 | ✅ **已完成（2026-12-28）** —— `CHANGELOG [Unreleased]` → `### Changed` 一条（写明「可读性修改 / 不是 #11 的修复」）；`ARCHITECTURE` §4 新增 **D100**（回查过最大编号 = D99）；看板 #11 第 4 格末尾追加「C ② 叉已落地（可读性修改；不改变挂起状态）」，**第 5 格仍是 `⏸ 挂起`** |
| **T3.1** | 发版轮（**5.8.0**）：20 条发布门 + bump + publish + 版本行二次修正 | ⬜ 未开工 |

---

## 🆕 v5.8（**收口** · 有 plan / tasks 的版本：按任务书列 M0–M6 + T0.1–T6.1，**不是候选队列**）

> 计划：[`v5.8-dev-plan.md`](./v5.8-dev-plan.md) · 任务书：[`v5.8-dev-tasks.md`](./v5.8-dev-tasks.md)（2026-12-21 用户确认）
> 依据：用户 2026-12-21「盘上没有 v5.8 的 plan/tasks，这是真实缺口……以「收口」为主题」+ 同轮**三处闸门裁决**（**闸门 A 全选 A** ／ **闸门 B 选 B1** ／ **闸门 C 认同**）
> 基线 `2424bf9` · 三环境 verify **208 文件 / 3104 用例** · 已发布 `@concertoai/cli@5.6.3` · 发版目标 **5.7.0**（兜底 5.6.4）· 预估 **9.1h**（plan 8.9h + T0.2 看板建段 0.2h，见任务书 §0.5） → **实发 5.7.0（2026-12-26 已发布；registry `latest = 5.7.0` + 线上包冒烟 6/6；读数见 M6 行 / 执行日志 §三十三–§三十四）**
> 闸门裁决落点（不重开）：**A 全选 A** —— 两处 `render()` 加 `{ exitOnCtrlC: false }`（+ `PromptInput` 的 `key.ctrl` 守卫）／ 空闲 Ctrl+C 退出码 **130** ／ `SessionPicker` 的 Ctrl+C = **取消**；**B1** —— `category` 不进词典（`reflections.jsonl` 契约不变）⇒ 只迁 `nature` / `why` / `suggestion`（60 → 45 处），**B3 登记「将来可做」**；**C** —— ARCHITECTURE 版本行先写当前真实状态，M6 发布后再改一次
> **B3 登记（将来可做，未排期；T3.4 落盘）**：`category` 进 i18n + 写盘存稳定 id（改 `reflections.jsonl` 盘格式 ≡ 代码行为变化、工作量最大）—— 用户 2026-12-21 闸门 B 裁决「B1 本轮、B3 登记为将来可做」⇒ 不排期、不实现、不新开候选编号

| 里程碑 | 任务 | 状态 | 出口（做到哪算完） |
|---|---|---|---|
| **M0** | T0.1 流程闸门 + T0.2 看板建段 | ✅ **已完成（2026-12-21）** | 判据登记（`.git/concertoai-current-instruction.json`，C1–C3 基线 RED）+ 本段落盘 |
| **M1** | T1.1 裁决落盘 / T1.2 按裁决改码 / T1.3 护栏 + 真 PTY + verify | ✅ **已完成（2026-12-21）**（T1.1 ✅ / T1.2 ✅ `58bf613` / T1.3 ✅ `76fc6b1`） | 验收 1–6（#12 全选 A） |
| **M2** | T2.1 同步面 / T2.2 流控面 / T2.3 落盘（**只读**） | ✅ **已完成（2026-12-21）**（T2.1 ✅ / T2.2 ✅ / T2.3 ✅ —— 全程只读，`git diff 8cb479a..HEAD -- src/ tests/` 为空） | 验收 7–9（`src/` `tests/` 零改动） |
| **M3** | T3.1 字段表 / T3.2 迁移 45 处 / T3.3 测试同源 / T3.4 复尺 | ✅ **已完成（2026-12-21 ~ 12-25）**（T3.1 ✅ / T3.2 ✅ / T3.3 ✅ / T3.4 ✅） | 验收 10–16（闸门 B = B1） |
| **M4** | T4.1 ARCHITECTURE 四处改对 | ✅ **已完成（2026-12-25）**（T4.1 ✅ —— `docs/` only，改 1 文件） | 验收 17–18（闸门 C） |
| **M5** | T5.1 文档欠账不补（一格） | ✅ **已完成（2026-12-25）**（T5.1 ✅ —— docs-only，一笔一格） | 验收 19 |
| **M6** | T6.1 发版轮（**5.7.0**） | ✅ **已完成（2026-12-26）** —— **5.7.0 已发布**（`npm publish` + tag `v5.7.0` 已推 + registry `latest = 5.7.0` + 线上包冒烟 6/6） | 验收 20（18 条发布门 + bump + publish） |

| 任务 | 内容 | 状态 |
|---|---|---|
| **T0.1** | 流程闸门：plan + tasks 同批提交 → 用户确认（2026-12-21）→ `instruction-state write` 登记 C1–C4 | ✅ **已完成（2026-12-21，`ef3b6bb` 确认）** |
| **T0.2** | 看板新建 v5.8 段（标题行 + 里程碑表 + 任务表 + 闸门裁决一行） | ✅ **已完成（2026-12-21）** |
| **T1.1** | 候选 #12 行三格翻裁（第 3 格全选 A / 第 4 格追加裁决落点 / 第 5 格 未开工（已裁决）） | ✅ **已完成（2026-12-21）** |
| **T1.2** | 按裁决改码：`chat.tsx` 两处 `render` / `PromptInput` 守卫 / 退出码 130 / `SessionPicker` 取消（+ 取消路径体面化） | ✅ **已完成（2026-12-21，`58bf613`）** |
| **T1.3** | 护栏 + 单测 + 变异探针 + 真 PTY + 三环境 verify | ✅ **已完成（2026-12-21，`76fc6b1`）** —— 源码护栏 W1–W4（9 条）+ 4 组用例 + 真 PTY 三场景 A/B/C PASS + 变异探针 M1–M4 按预期红（还原 sha 一致）+ 三环境 verify **209 文件 / 3121 用例**同数；文档：`CHANGELOG [Unreleased]` / `ARCHITECTURE` D99 / 踩坑记录 |
| **T2.1** | #11 B 叉：审批路径同步面逐调用点（只读） | ✅ **已完成（2026-12-21，只读）** —— 结论 = **没有能把事件循环卡住的同步重活**（逐调用点读数见执行日志 §二十四） |
| **T2.2** | #11 B 叉：终端流控面（只读） | ✅ **已完成（2026-12-21，只读）** —— `src/` 无 XOFF / XON；Ctrl+S 流控属终端层；QuickEdit 只能真机确认（读数见执行日志 §二十五） |
| **T2.3** | #11 B 叉：结论落盘（`src/` `tests/` 零改动） | ✅ **已完成（2026-12-21，只读）** —— #11 第 4 格追加「B 叉静态排查读数」；状态格（第 5 格）维持 `⏸ 挂起`；执行日志 §二十六 |
| **T3.1** | 字段 → 展示面 / 入盘 表 + B1 落盘 | ✅ **已完成（2026-12-21，docs-only；`src/` 零改动）** —— 字段表四条带 `文件:行号`（`approval-insight.ts:170/171/197`、`App.tsx:851`、`reflection-store.ts:183/194/217`、`approval-text.ts:527/551/577`）；`category` **入盘不进词典**（B1），B3 登记「将来可做」；复尺 60 = 15×4（目标 45）；执行日志 §二十七 |
| **T3.2** | 迁移 `nature` / `why` / `suggestion`（45 处）进词典 | ✅ **已完成（2026-12-21）** —— 6 文件（`i18n/{zh,en}.ts` 新增 `riskRules` 45 键 + `risk-rules.ts` 删 45 行文案 + `approval-insight.ts` 新增 `riskRuleText(ruleId)` 消费处取 + 2 个测试同源）；复尺 `risk-rules.ts` **60 → 15**（= 60 − 45；剩的全是 `category`）、`occurrences` 1093 → 1048；规则结构零改动（删除行 51 = 45 文案 + 6 声明/JSDoc，新增 4 行注释）；verify 209 文件 / 3121 用例全绿；执行日志 §二十八 |
| **T3.3** | 测试同源（含任务书 §0.4-2 两条）+ 双语护栏 + 变异探针 | ✅ **已完成（2026-12-25）** —— 新建 `tests/core/risk-rules-i18n.test.ts`（8 条：真链路双语护栏 + 字典契约 + B1 钉住）；`approval-text` / `approval-modal` / `approval-degrade-notice` 三处同源；残留扫描真残留 1 → 0；变异探针 5 枚按预期 + 还原 sha 一致；三环境 verify **210 文件 / 3129 用例**同数；执行日志 §二十九 |
| **T3.4** | 复尺（60 → 45）+ `docs/15` 进度行 + B3 登记「将来可做」 | ✅ **已完成（2026-12-25，docs-only）** —— 复尺 `scan-i18n-coverage.mjs --scope=src --json` exit 0 / `ok=true` / files 202 / modules 102 / occurrences **1048** / `risk-rules.ts` 命中 **15**（全是 `category`）⇒ 记 **60 → 15（减 45）**；`docs/15` 追加 §8.8 进度行（只追加）；看板 v5.8 段新增 B3 登记一行；`docs/14` 零改动；执行日志 §三十 |
| **T4.1** | ARCHITECTURE 四处改对（L3 / L15 / L739 / 补 v5.6.x–v5.7 一句） | ✅ **已完成（2026-12-25，docs-only）** —— ① 版本行 → **v5.7 完结 · 已发布 @concertoai/cli@5.6.3**（闸门 C：先写现在，M6 发布 5.7.0 后再改一次）；② §1 测试现状 → **210 个测试文件 / 3129 用例**（落地时现跑三环境同数）；③ §5 目录树 tests 计数 → 同读数；④ §1 新增 `v5.6.x – v5.7` 能力条目（5.6.1 扫描器 + `docs/15` ／ 5.6.2 渲染判据 ／ 5.6.3 `macos-rerun` + `docs/16` ／ v5.7 收尾读数 ／ v5.8 进行中）；`check-doc-links` exit 0（local 151 → 154、dead=0）、U+FFFD = 0；执行日志 §三十一 |
| **T5.1** | 文档欠账一格：`⬜ 待裁决` → `⏸ 不补（用户 2026-12-21 裁决）` | ✅ **已完成（2026-12-25，docs-only）** —— 「文档欠账」段状态格 → `⏸ **不补**（用户 2026-12-21 裁决：不重建既有记录）` + 理由一句话（与 v5.7 C-1 同取向：事后重写的「当时报告」不是证据）；该段 `待裁决` / `⏳` / `⬜` 各 **0** 次；原文其余一字不动；执行日志 §三十二 |
| **T6.1** | 发版轮（**5.7.0**）：18 条发布门 + bump + publish + 版本行二次修正 | ✅ **已完成（2026-12-26）** —— **已发布 5.7.0**：`npm publish`（prepublishOnly verify 210 / 3129 全绿 88.41s）→ tag `v5.7.0`（打在 `3e90d31`）→ `git push origin main` + tag → registry 核 **t+194s 转 5.7.0** / `dist-tags { latest: 5.7.0 }` / `time.5.7.0 = 2026-12-25T17:10:21.783Z` → 线上包冒烟 **6/6**；执行日志 §三十四。历史（发布前）：发版号 **5.7.0**（M1 行为变更 + M3 i18n）；bump 6 处（`package.json` / `package-lock.json` ×2 / `src/version.ts` / `README` 状态行 / `CHANGELOG [5.7.0]`）；闸门 C 第二次：`ARCHITECTURE` L3 → **v5.8 完结 · 已发布 5.7.0**；**新发现并修**：`npm audit` 1 high（`es-toolkit` <1.53.1，GHSA-mc5p-3gj7-h877）⇒ `overrides` 加 `es-toolkit: ^1.53.1` ⇒ 实测 1.54.0、audit 0 漏洞、三环境 verify 210 / 3129 同数；20 门取证见执行日志 §三十三、发布后读数见 §三十四 |

**v5.8 M1 T1.3 收尾读数（2026-12-21 19:4x，`76fc6b1`）** —— 下面先写收尾读数；其后的四条 = 05:3x 暂停时登记的「半成品状态」原文（保留，供对照）：

- **收尾做了什么（`76fc6b1`，6 文件 +421 −32）**：① `npx biome check --write src tests`（修 1 文件 format —— 上一轮 verify 是**卡在第一步 lint** ⇒ test 段没跑）→ ② 定向 6 文件 `93 passed (93)`；③ **三环境 verify 209 文件 / 3121 用例同数**（默认 90.35s ／ `LUMEN_LOCALE=en` 89.95s ／ `CONCERTOAI_AGENT=concertoai-loop` 89.71s；对 T1.2 的 208 ／ 3104 ⇒ +1 文件 +17 用例 ✓ 对得上）；④ **真 PTY 三场景全 PASS**（A 审批框 Ctrl+C = 拒绝且留在会话 ／ B 流式中断并保留已生成内容 ／ C 空闲 Ctrl+C = 退出码 130；`mockHits=3` ／ `PTY_OK` ／ `CLEANED exists=false`）；⑤ **变异探针 M1–M4 按预期红 + 还原 sha 一致**（M1 删一处 `exitOnCtrlC: false` ⇒ W1 红；M2 删 `key.ctrl` 守卫 ⇒ 输入框否定面 2 条红；M3 空闲 130 改回 `exit()` ⇒ W3 两条 + app 1 条红；M4 client 的 abort 监听改回「拿到响应头即摘」⇒「挂住的流」红）；⑥ 文档：`CHANGELOG [Unreleased]` ／ `ARCHITECTURE` **D99**（落地前回查现最大 = D98）／ 踩坑记录 [`2026-12-21-流式中断的abort监听在拿到响应头就被摘掉.md`](../09-踩坑记录/2026-12-21-流式中断的abort监听在拿到响应头就被摘掉.md) ／ 执行日志 §二十二。

**v5.8 M1 T1.3 半成品状态（2026-12-21 05:3x 用户裁决登记：今日不继续做 T1.3、明天再说；当时只读确认 + 记看板，**不提交那 6 个文件**）—— 19:4x 已收尾，下列四条为历史原文**：

- **`instruction-state dedup --targets <6 文件> --no-save` 读数**（基线 `ef3b6bb` / HEAD `8b9712b`）：`产物变更 0 个文件`、`期间提交 0 个`、`工作区未提交 6 项` —— `M src/model/client.ts` / `M tests/model/client.test.ts` / `M tests/ui/app.test.tsx` / `M tests/ui/prompt-input.test.tsx` / `M tests/ui/session-picker.test.tsx` / `?? tests/scripts/chat-ctrl-c-wiring.test.ts` ⇒ **T1.3 一笔都还没提交**（`58bf613` 只含 T1.2）。
- **已写（工作区，未提交）**：
  - `src/model/client.ts`：`fetchWithTimeout` 返回 `{ response, release }`；`onAbort` 的摘除挪到 `release()`（整条流读完之后）—— 修「流式半途按 Ctrl+C 时外部信号已被摘 ⇒ `reader.read()` 永远等下一块」（真 PTY 场景 B 实测：Ctrl+C 后 10s 屏上仍是「思索中」）。
  - `tests/model/client.test.ts`：+1 条（挂住的流、不自我报错；断言 `abort()` 后 fetch 的 signal 仍 `aborted`、`gen.next()` 以 `AbortError` 拒绝）。
  - `tests/ui/app.test.tsx`：流中中断后仍在会话（否定面）、空闲 Ctrl+C → `process.exit(130)`（spy）、审批态 Ctrl+C = 拒绝且会话仍活着（否定面）。
  - `tests/ui/prompt-input.test.tsx`：+3 条（Ctrl+C / Ctrl+A 不往输入框塞字符；裸 `c` 照常可打）。
  - `tests/ui/session-picker.test.tsx`：+3 条（Ctrl+C 触发 `onCancel()`；裸 `c` 不算；Ctrl+C 不影响 Enter 选定）。
  - `tests/scripts/chat-ctrl-c-wiring.test.ts`（untracked，196 行）：源码护栏 W1–W4（两处 `render()` 各自 `exitOnCtrlC: false` / `PromptInput` 的 `key.ctrl` 守卫在 `key.return` 分支前 / `App.tsx` 退出形态 `process.exit(130)`×2 + 裸 `exit();`×1 / `SessionPicker` 认 `c + ctrl` ⇒ `onCancel()`），各配判据阶梯自证否定面。
- **已在盘（`.tmp-*` 探针，未落盘为正式产物）**：`.tmp-c58b-pty.mjs`（真 PTY 三场景）、`.tmp-c58b-mut.mjs` ／ `.tmp-c58c-probes.mjs`（M1–M4 变异探针）、`.tmp-c58c-stream-abort.mjs`、`.tmp-c58c-preexist.diff`。
- **未做（05:3x 时）**：变异探针读数落盘 ／ 三环境 verify（T1.3 改动**未跑** verify）／ 提交 6 文件 ／ `CHANGELOG [Unreleased]` ／ `ARCHITECTURE` D99 ／ 踩坑记录。**—— 以上已在 19:4x 补齐（见上）**。
- **口径（05:3x 时）**：6 个文件原样留在工作区（未 add、未 commit、未 revert）；当时只改 `TASKS.md` + 执行日志尾部补记（2026-12-21 05:3x）。

**v5.8 轮级产物补齐（2026-12-26 22:3x，docs-only）** —— 用户 2026-12-26 指示「先补 v5.8 的 REVIEW + 手工测试报告（07.x + 11 原文）」；**盘上核过**：按版本号的三份早已在盘（`docs/07.16-手工测试报告-v5.7.0.md` ／ `docs/11-手工测试结果/v5.7.0-test-result.md` ／ `docs/08-审查记录/REVIEW-v5.7.0-self-review-2026-12-26.md`，`1b3b935` 落盘）；**真正缺的两处本轮补**：

- **轮级自审**（按轮号命名，先例 `REVIEW-v5.7-self-review-2026-12-18.md`）：新建 [`REVIEW-v5.8-self-review-2026-12-26.md`](../08-审查记录/REVIEW-v5.8-self-review-2026-12-26.md) —— 审**整轮 M0–M6 的过程与证据链**（版本级那份看「用户四问 + 读数对拍」，**两份不重复**）；含 6 条轮级发现（L1 plan 读数会漂 ／ L2 开工时看板没 v5.8 段 ／ L3 T2.1 越位写 #11 状态格已撤回 ／ L4 #11 四次复现没抓现场 ／ **L5 本轮补的对拍缺口** ／ L6 历史欠账不补）。
- **对拍缺口**：`07.16` §六 的发布链读数（shasum `c6e95a3c…` ／ `+ @concertoai/cli@5.7.0` ／ tag `3e90d31` ／ push `82aa016..1b3b935` ／ `latest = 5.7.0`）此前**只在执行日志 §三十四**、11 原文里查不到 ⇒ 11 追加 **探针 10（发布后补记 · 对拍补齐）**（`npm publish` 输出逐字节选 + tag/push/registry 本轮只读复核，口径写明「哪段是当时 stdout、哪段是重算」）；`07.16` §六 加一行对拍指引。

---

## 🆕 v5.7（**有 plan / tasks 的版本**：按任务书列 M1–M4 + T1.1–T4.1，**不是候选队列**）

> 计划：[`v5.7-dev-plan.md`](./v5.7-dev-plan.md) · 任务书：[`v5.7-dev-tasks.md`](./v5.7-dev-tasks.md)（2026-12-16 用户确认）
> 依据：2026-12-15 候选队列裁决（**C-1 / C-2 先做、C-3 / C-4 再谈**）+ 2026-12-16 五条确认 + 追加条（`check-iteration-log.mjs` 仍三项全绿 = 硬判据；P1/P2/P3 锚句唯一匹配；`npm run verify` 三者都不盖新 `docs/15` 写进验收）
> **v5.3 之后第一个带 plan / tasks 独立成档的版本**（v5.4 / v5.5 / v5.6 是「发布后修复的轮次代号、候选发现即登记」——见 [`v5.4-v5.6-iteration-log.md`](./v5.4-v5.6-iteration-log.md) §〇.1）
> 基线 `545f927` · 三环境 verify **205 文件 / 2975 用例** · 发版目标 **5.7.0**（兜底：C-3 只分拣无产品改动 ⇒ 按 CHANGELOG 实况降 5.6.1）→ **实发 5.6.1（2026-12-17，兜底生效；读数见 M4 读数与收尾读数）** · 预估 8.3h

| 里程碑 | 任务 | 状态 | 出口（做到哪算完） |
|---|---|---|---|
| **M1** | T1.1 C-1 补记 + T1.2 C-2 一行 | ✅ **已完成（2026-12-16）** | 见下表 + 执行日志 [`execution-log-20261216-0246.md`](../execution-log-20261216-0246.md)；任务书 §0.5 记一处偏离 |
| **M2** | T2.1 C-3 口径 + 入库扫描脚本 / T2.2 新建 `docs/15-本地化覆盖分拣.md` | ✅ **已完成（2026-12-16）** | **闸门 1**：用户点选模块（不自动进 5.7）——**未点选（用户确认 2026-12-18：`docs/15` 模块点选留给 5.8，不自动进 5.7）**；[`docs/15`](../15-本地化覆盖分拣.md) · 执行日志 [`execution-log-20261216-2145.md`](../execution-log-20261216-2145.md) |
| **M3** | T3.1 C-4 复尺 + 批次表 / T3.2 第一批 1–2 文件 | ✅ **已完成（2026-12-17）** | **闸门 2**：本版只锁第一批（`tests/cli/doctor-metrics.test.ts` + `tests/ui/approval-modal.test.tsx`），批次表其余登记不改；见执行日志 [`execution-log-20261217-1205.md`](../execution-log-20261217-1205.md) |
| **M4** | T4.1 发版轮（18 条发布门 + 19 发版号判定 + 20 publish 前确认） | ✅ **已完成（2026-12-17）** | 发版号 **5.6.1**（按 plan §2.6 兜底：`src/` 零改动）；20 条发布门见执行日志 [`execution-log-20261217-2019.md`](../execution-log-20261217-2019.md)；**已发布（`npm publish` + tag `v5.6.1` 已推 + registry `latest: 5.6.1` + 线上包冒烟 6/6）** |

| 任务 | 内容 | 状态 |
|---|---|---|
| **T1.1** | C-1 补记：`v5.4-v5.6-iteration-log.md` 原文不动 + 三处指针（P1 §〇.2 / P2 §五 268 行 / P3 §九 359 行，按锚句唯一匹配）+ 文末 `§十、补记（2026-12-16，v5.7 轮）` | ✅ **已完成（2026-12-16，`be53867`）** |
| **T1.2** | C-2 一行：`TASKS.md` 第 99 行（v5.6 候选 11）第 3 格 `⏳ **待裁决**` → `✅ **已完成（2026-12-07）**` | ✅ **已完成（2026-12-16，`1e02b98`）** |
| **T2.1** | C-3 口径 + 入库扫描脚本（`scripts/lib/i18n-scan.mjs` / `scripts/scan-i18n-coverage.mjs` / `tests/scripts/i18n-scan.test.ts`） | ✅ **已完成（2026-12-16，`ebea7aa` → `229c452` → `130d32e`）** |
| **T2.2** | C-3 分拣产物 `docs/15-本地化覆盖分拣.md` | ✅ **已完成（2026-12-16）** |
| **T3.1** | C-4 复尺 + 批次表（仅作清单；**(b) 类 0 处进批次表**） | ✅ **已完成（2026-12-17）** |
| **T3.2** | C-4 第一批（1–2 文件）+ 双语护栏 + 变异探针 | ✅ **已完成（2026-12-17）** |
| **T4.1** | 发版轮（5.6.1，按 plan §2.6 兜底） | ✅ **已完成（2026-12-17）**（bump / 20 条门 / 日志 / `npm audit` critical 已修 / `npm publish` 已发 / `v5.6.1` tag 已推 / registry 核 `latest: 5.6.1` / 线上包冒烟 6/6） |

**M1 读数（2026-12-16）**：T1.1 `be53867`（+16/-2，行数 360 → 374；`check-iteration-log.mjs` exit 0 三项全绿，范围外引用 6 → 14 允许列出；三处指针各 1 次 / 三条锚句各 1 次；U+FFFD = 0）；T1.2 `1e02b98`（1 增 1 删，行数 1904 不变，CR/LF 1903/1903；全文 `⏳ **待裁决**` 1 → 0；口径格描述文字未动）；`check-doc-links.mjs` exit 0（19 文件 / local=80 / dead=0）；`npm run verify` **205 文件 / 2975 用例**（verify-guard 实跑 99.2s / 99.8s）；instruction-state 判据 T1.1 与 T1.2 各 C1–C6，改前 RED → 改后 6/6 PASS。**`CHANGELOG [Unreleased]` 不写**（M1 是仓库内文档对齐、无用户可见改动 ⇒ 维持「暂无未发布变更」）。

**M2 读数（2026-12-16 收尾）**：T2.1 扫描器 `ebea7aa` → `229c452` → `130d32e`（`scripts/lib/i18n-scan.mjs` / `.d.mts` / `scripts/scan-i18n-coverage.mjs` / `tests/scripts/i18n-scan.test.ts` 43 条；变异探针 M1 2 failed / M2 22 failed / M3 1 failed，还原 sha 一致）；`--scope=src` files=202 modules=102 occurrences=1094 noI18n 81/881 kinds=literal:1069,jsx-text:25；`--scope=tests` occurrences=1244 exact 186 / loose 517 / neither 541；README **206 文件 / 3018 用例**（三环境同数）；T2.2 [`docs/15-本地化覆盖分拣.md`](../15-本地化覆盖分拣.md)（四桶 A 465 / B 252 / C 216 / D 161；每桶 12 条抽样；Top 20；建议优先级 P0/P1/P2 + 不做 B/D；已知边界 8 条含「没有机械闸门」）；方案与用户确认落点：[`execution-log-20261216-0355.md`](../execution-log-20261216-0355.md) §二、§四；当次执行日志：[`execution-log-20261216-2145.md`](../execution-log-20261216-2145.md)。**`CHANGELOG [Unreleased]` 不写**（M2 是只读分拣，无用户可见改动）。

**M3 读数（2026-12-17，T3.1 收尾；T3.2 未开工）**：方案（待确认时）见 [`execution-log-20261216-2251.md`](../execution-log-20261216-2251.md)，用户 2026-12-17 确认三点 + 补一条后开工：① 落 `scripts/lib/i18n-scan.mjs`（`DISK_FORMAT_LITERALS` 15 字面量、`priorityForTestFile`、`inspectTestModule`、`collectScriptLiteralTexts`、`classifyTestOccurrences`、`classifyProject`、selfCheck S19 = TSX 自闭合 `/>` 回归）+ `.d.mts` + `scripts/scan-i18n-coverage.mjs --classify`（仅 `--scope=tests`；文本 + JSON；配 `--scope=src` ⇒ exit 2）+ `tests/scripts/i18n-scan.test.ts` 43 → **63 条**（+20）② 变异探针 M4 4 failed / M5a 5 failed / M5b 7 failed / M6 8 failed / M7 1 failed，还原 sha 一致 `8e5f1d1e8496` ③ 复尺 `--scope=tests --classify`：files=206 modules=142 occurrences=1262（exact 186 / loose 527 / neither 549）`a=695 b=22 c1=215 c2=245 c3=85 filesWithA=58` ④ 三数对账 **A=621 / B=650 / C=695**（B = `git archive 6272d64` → `os.tmpdir` 现算；尺子差 +29 = +55 −26；代码漂移 +45 = 新测试文件 7 个 +33 + 既有文件被测 `src/` 模块补 `t`/`fmt` +12；恒等式 `74 = 29 + 45`）⑤ [`docs/15-本地化覆盖分拣.md`](../15-本地化覆盖分拣.md) 追加 **§八「(a) 类复尺与批次表」**（58 行：P0 19 / 340 处、P1 28 / 281、P2 11 / 74；`(b)` 类 0 处进批次表的机械判据 = 逐文件重算 + 断言 (b) 字面量不在 (a) 处数里）⑥ README 回填 **206 文件 / 3038 用例**（三环境同数）；`docs/14` 与 `src/` 零改动；当次日志 [`execution-log-20261217-0024.md`](../execution-log-20261217-0024.md)。**闸门 2**：批次表只作清单，T3.2 只认第一批（1–2 文件）。

**M3 读数（2026-12-17，T3.2 收尾 = M3 完结）**：`tests/cli/doctor-metrics.test.ts`（12 条，原 9）与 `tests/ui/approval-modal.test.tsx`（16 条，原 13）两文件**只改断言、`src/` 零改动**（`git diff --stat HEAD -- src/` 空）；同源落点 = `t()` / `fmt()` 拼整行（否定面针从模板按 `{rate}` 截标签 `rateLabel` / `tplHead`，不抄产品词；保留字面量的仅 fixture 串与文案纪律否定面 `危险` / `0 个引用` / `无影响`）；双语护栏 = **真跑 `runDoctorCommand` / 真渲染 `<ApprovalModal>`** 后 en 屏上整行 === `DICTS.en.*` + zh 否定面 + 字典契约（approval 51 键 / metrics 12 键同键、非空、不同、占位符集合一致；同形键仅 `diffFocusMark` / `noVerbs`）；locale 隔离 `beforeEach` 承重 + `afterEach` 复位；变异探针 **M1 仍绿 28 / M1b 红 1（旧字面量）/ M2a 红 1（`src/cli/metrics.ts` 写死中文 ⇒ en 护栏）/ M2b 红 3 / M5a 仍绿 28（`afterEach` 非承重）/ M5b 红 2（恰好两条 `zh 正向`）**，还原 sha 一致、复绿 28；复尺 `--scope=tests --classify` a=695 → **643**（−52 = doctor-metrics 21→0 + approval-modal 35→4；4 处为保留的否定面 `危险` / `0 个引用` / `无影响`×2），b/c1/c2/c3 不变、filesWithA 58→57、batch P0 19→18；[`docs/15`](../15-本地化覆盖分拣.md) 追加 **§8.6（复尺差额）** 与 **§8.7（T3.2 发现的两处 `src/` 硬编码中文：`src/cli/metrics.ts:144` 标题尾、`src/ui/approval-text.ts:430` 路径分隔符 `、`；T3.2 不许动 `src/` ⇒ 只登记）**；三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）**206 文件 / 3044 用例**同数（README 已回填）；`CHANGELOG [Unreleased]` 不写（只改测试断言，无用户可见改动）；当次日志 [`execution-log-20261217-1205.md`](../execution-log-20261217-1205.md)。**M3 完结 ⇒ 下一步 T4.1 发版轮（未开工）**。

**M4 读数（2026-12-17，T4.1 发版轮 = 发版号 `5.6.1`）**：判据四条 = `CHANGELOG [Unreleased]` 空 + `git diff --stat v5.6.0..HEAD -- src/` 空 + `files` 不含 `scripts/` + plan §2.6 兜底 ⇒ **不升 minor**。`npm audit` 首跑 **1 critical**（`vite` 8.3.0–8.3.6 `GHSA-p4f5-76q4-ffq7` RCE；`vitest@4.1.12 → vite@8.3.6 overridden`，devDependency 不进包）⇒ `overrides.vite` `^8.2.4` → `^8.3.7` ⇒ `npm install` 解析到 **`vite@8.4.4`**（连带 22 个 lock 条目全 `dev: true`：`rolldown` 1.2.16 → 1.5.1 / `@rolldown/*` / `@oxc-project/types` / `postcss`；包数 168 → 169）⇒ `npm audit` **0 漏洞**。bump 6 处：`package.json` 5.6.1 / `package-lock.json` 两处 5.6.1 / `src/version.ts` `VERSION='5.6.1'` / README 状态行 `v5.6.1` + 依赖审计（2026-12-17、`vite ≥8.3.7`）/ `CHANGELOG` 新节 `## [5.6.1] — 2026-12-17`（明写「本版无用户可见产品改动」）。20 条门：门 1/2 `migration.ts` / `config.ts` 零改动；门 3/4 doctor 真机 **10/10**（sha 恒 `128e06136eadf800`、无 `.v3.bak`，正例自证 `065e10ba7429422a`）；门 5 定向 4 文件 **72 条** + 真机首行「ConcertoAI 环境诊断」；门 6/13 PTY **12/12**（`> 退出原因: interrupted`）；门 7–10/12 `handoff.test.ts` **34 条**；门 11 变异探针重跑（`isToolErrorContent` 恒 false ⇒ **5 failed / 29 passed**，还原 sha 一致 `2fdc2b764b74d086` ⇒ 34 passed）；门 14 三环境 verify **206 文件 / 3044 用例**同数（exit 0 ×3）；门 15 `smoke:global` **6/6**（version=5.6.1）；门 16 `npm pack --dry-run` **183 文件** / 1,137,116 B / unpacked 3,783,872 B / 违规 **0** / 分组 4·8·171 不变 + **逐文件 sha256 比对 registry 5.6.0**（6 个 chunk 因 `VERSION` 改名、chunk 内只差 `VERSION` 行；另差 `dist/cli/index.js` 3 行 import 名 / `dist/index.js` 1 行 / `dist/index.d.ts` 1 行 / `package.json` `version`+`overrides.vite` / README 状态行）⇒ **overrides 未导致 dist 漂移**；门 17 文档齐（本行 + 日志 [`execution-log-20261217-2019.md`](../execution-log-20261217-2019.md)）；门 18 发版提交后 `git status --short` 空；门 19 发版号 5.6.1；**门 20 已执行**：`npm publish` ⇒ `+ @concertoai/cli@5.6.1`（`prepublishOnly` verify 206 / 3044 全绿；tarball 183 文件 shasum `b11c9b32cb664b8b34340c16853456c1e2a43b9f`）→ `npm view --prefer-online` 核 `version` = 5.6.1 / `dist-tags` = `{ latest: '5.6.1' }` / `versions` 含 5.6.1 / `time.5.6.1` = `2026-12-17T12:31:13.713Z`（轮询：0–130s 仍 5.6.0，~138s 才转 5.6.1）→ `smoke-install --registry 5.6.1` **6/6**；tag `v5.6.1` = `535fc21` 已推。

**v5.7 收尾读数（2026-12-18）**：M1–M4 全 ✅、T1.1–T4.1 全 ✅；**发版 `5.6.1` 已发布**（`npm publish` 成功、tag `v5.6.1` 已推、registry `latest: 5.6.1`、线上包冒烟 6/6）；三环境 verify **206 文件 / 3045 用例**同数全绿；`git diff --stat v5.6.0..HEAD -- src/` 只差 `src/version.ts`（`VERSION` 常量 1 行）。**两处闸门**：闸门 1（`docs/15` 模块点选）**未点选** ⇒ 用户 2026-12-18 确认留给 **5.8**；闸门 2 按裁决只锁第一批 2 文件（`tests/cli/doctor-metrics.test.ts` + `tests/ui/approval-modal.test.tsx`），批次表其余登记不改。**`CHANGELOG [Unreleased]` 保持「暂无未发布变更」**：v5.6.1 之后 14 笔提交全是开发侧（`tests/` / `scripts/` / `.gitattributes` / `docs/`；`git diff --stat v5.6.1..HEAD -- src/` 空、`scripts/` 不在 npm `files`）⇒ 无用户可见改动，按任务书「收尾清单」第 2 条不写。**CI 候选队列**（三平台矩阵长期红，另账）**不进 v5.7 的账**，已于 2026-12-18 全清（#1 ✅ / #2 ✅ / #3 ✅ / #4 ⏸ 不做）。收尾执行日志 [`execution-log-20261218-0230.md`](../execution-log-20261218-0230.md)。

**v5.7 自审与手工测试产物落盘（2026-12-18 03:31）**：用户裁决「REVIEW-v5.7 补得对 … 提交」后，把上一轮工作区里未提交的改动按主题拆 3 笔提交（全 docs-only、`src/` / `tests/` / `scripts/` 零改动）—— ① **规范落点**（`531e4dc`）：手工测试两类产物写进 `AGENTS.md` 文档规范（**报告** `docs/07.{版本}-手工测试报告-v{版本}.md` / **结果原文** `docs/11-手工测试结果/v{版本}-test-result.md`，同名同号两处放、读数须能在 11 对拍）+ 「编号规范（01-09）」过期读数改成 **01–15 逐目录清单** + `CARBON.md` / `docs/04-发布流程.md` 前置检查同步 + 新建 `docs/11-手工测试结果/README.md`；② **手工测试**（`037ef60`）：[`07.13-手工测试报告-v5.6.1.md`](../07.13-手工测试报告-v5.6.1.md) + [`11-手工测试结果/v5.6.1-test-result.md`](../11-手工测试结果/v5.6.1-test-result.md)；③ **自审**（`0e54293`）：[`REVIEW-v5.7-self-review-2026-12-18.md`](../08-审查记录/REVIEW-v5.7-self-review-2026-12-18.md) + 5 篇踩坑记录（2026-12-17 ×4 / 2026-12-18 ×1）。**REVIEW 结论**：四问全过、无阻断项；新发现 2 条（07.13 的 A2 读数在 11 号原文对拍不到、数可复算；批次表 P0 仍含已做完的 `approval-modal`，残余 4 处刻意保留）、口径提醒 2 条（`doctor` 的「永不写盘」应写成「配置文件零改写」；历史欠账见下一段）。执行日志 [`execution-log-20261218-0331.md`](../execution-log-20261218-0331.md)。

**文档欠账（2026-12-18 登记，不重建）**：**v5.3 / v5.4 / v5.6.0 / v5.6.1 四轮没有 `docs/07.x` 手工测试报告、也没有 `docs/08-审查记录/REVIEW-*`**（盘上上一份报告是 [`07.12-手工测试报告-v5.2.md`](../07.12-手工测试报告-v5.2.md)、上一份 REVIEW 是 [`REVIEW-v5.2-self-review-2026-11-13.md`](../08-审查记录/REVIEW-v5.2-self-review-2026-11-13.md)）。v5.7 轮只补 v5.7 这一份（`07.13` + `REVIEW-v5.7`）；历史四轮**不重建**（不重写既有记录），要补需用户裁决。状态：⏸ **不补**（用户 2026-12-21 裁决：不重建既有记录；不是待办；`REVIEW-v5.7` §5.4 的「欠账仍在看板登记」指的就是本段）。理由一句话（与 v5.7 C-1「不重建原件」同取向）：**事后重写的「当时报告」不是证据，是编出来的合规感**。

---

## 🆕 CI 候选队列（2026-12-17 登记；**不进 v5.7 已完结的账**）

> 来源：v5.6.1 发布后核对 GitHub Actions —— CI 从 **2026-08-09 起就没绿过**，最近 100 次 run 全部 `failure`
> ⇒ **长期没人看 CI，不是 5.6.1 的回归**。证据：run 113 @ `348faaf` 三平台 annotation（`.tmp-ci-ann-ubuntu.json` / `.tmp-ci-ann-macos.json` / `.tmp-ci-ann-win.json`）。
> 执行日志：[`execution-log-20261217-2135.md`](../execution-log-20261217-2135.md)。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **1** | **CI 三平台矩阵长期红（ubuntu / macOS / windows）** | ✅ **已裁决**（2026-12-17：**按 A → B → C 修**，先 A；批 B 改测试、限定 win32；批 C 等 Windows 日志确认后再动） | **批 A（只改测试、不动 `src/`）**：`tests/scripts/githooks.test.ts`（`writeExecutable()` = `writeFileSync` + `chmod 0755`，POSIX 上 git 看工作区可执行位）/ `tests/core/approval-insight.test.ts`（该条显式 `isCI: false`，CI runner 天然带 `CI=true`）/ `tests/agents/qa.test.ts`（`process.platform` spy 钉 win32 + `finally` 还原）/ `tests/cli/handoff-home-guard-teardown.test.ts`（落点改 `handoffPath(process.cwd())`，macOS `/var` → `/private/var` 符号链接）。**批 B（改测试、限 win32）**：`tests/core/reflection-store.test.ts:127` 与 `tests/e2e/platform-e2e.test.ts:104` 的跨平台断言收进 `process.platform` 平台分支（仅 win32 断言；不改 `src/`）。**批 C（CRLF × biome）**：等用户贴 windows-latest 的「Run npm run verify」输出确认，确认后走 `.gitattributes` `eol=lf`（或 `biome.json` 里 `lineEnding` 设为 `lf`），**不是先改 `testTimeout`**。做到哪算完 = CI 三个 job 实际转绿（本机 Windows 不能替代 ubuntu / macOS 的实机读数） | ✅ **已完成（2026-12-18，三平台矩阵实机全绿）**：**run 118 `50109165017`（`9750e9d`）attempt 3 三平台全绿、`conclusion = success`**——ubuntu ✅（17:05:16→17:06:44）/ windows ✅（17:05:16→17:08:42）/ **macOS ✅（attempt 3，job `154536936916`，17:58:59→18:01:29）**；此前 macOS 的 3 次 `cancelled`（run 118 attempt 1 / attempt 2 + run 119 `5412126`，均 `runner_id: 0` / `steps: []`、annotation `The job was not acquired by Runner of type hosted even after multiple attempts` + `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`）全是 **GitHub 容量、不是测试红**，第 4 次拿到 runner 一次过；macOS 实机读数：`tests/ui/observability-panel.test.tsx (4 tests) 1068ms`、`Test Files 206 passed (206)` / `Tests 3045 passed (3045)` / `Duration 110.69s`；`smoke` 为 workflow 条件 `skipped`（非失败） |
| **2** | **run 114（`7c6e46c`）剩余 7 类红**（`--log-failed` 全量读；biome 已清） | ✅ **已裁决**（2026-12-18：**按 ⓐ→ⓖ 修**；ⓐ–ⓕ 只改 `tests/` + `scripts/`、不动 `src/`；ⓖ 先只改测试、产品侧另登记候选 #4） | **新暴露（2）**：ⓐ `tests/scripts/githooks.test.ts`「PATH 里没有 node ⇒ 静默」**三平台全红** —— 用例只剔 `dirname(process.execPath)`，CI runner 上 PATH 还有第二个 node（预装 nodejs + setup-node 的 hostedtoolcache）⇒ hook 的 `command -v node` 仍命中、打印提醒；修法：剔掉**所有**含 `node`/`node.exe`/`node.cmd` 的 PATH 目录。ⓑ `tests/scripts/instruction-state.test.ts`「状态文件被 git 跟踪 ⇒ exit 2」**Windows + macOS** —— 「同一个目录，两种路径写法」：macOS `/var/folders/…` vs git 回的 `/private/var/…`；Windows runner 一侧 8.3 短名 `RUNNER~1` 另一侧 `runneradmin` ⇒ `path.relative` 出 `..\..\…` ⇒ `isGitTracked` 判不跟踪；修法：测试用 `fs.realpathSync.native(repo)`（或 scripts 侧 `isGitTracked` 两边 canonicalize）。**旧 #2（4）**：ⓒ `i18n-scan.test.ts` ×3（`emitJson` = `console.log(大 JSON)` + `process.exit` 在 POSIX 管道截断 ⇒ scripts 侧 `process.stdout.write(json, cb)`）；ⓓ `verify-guard.test.ts` 边缘④（假 emitter `process.exit(1)` 截断 ⇒ 改 `process.exitCode = 1`；run 114 里 M2 那条偶然绿 ⇒ 间歇）；ⓔ `accounts.test.ts`（非 win32 分支对不存在的 `root/x` chmod ⇒ ENOENT ⇒ 删该行）；ⓕ `projects.test.ts` UNC 大小写（POSIX 把前导 `//` 压成 `/` ⇒ 测试侧限 win32）。**新发现（1）**：ⓖ `tests/store/session.test.ts:113`（ubuntu）—— `newSessionId()` 是毫秒级纯时间戳（`src/store/session.ts:339` 无随机位），用例连 3 次 `create` 同毫秒 ⇒ 10 次重试全撞；修法：测试侧让出时间，**或**产品侧另议（动 id 形状，须 `isRealSessionIdShape` 一起看）。做到哪算完 = CI 三平台实机转绿 | ✅ **已完成（2026-12-18，`c5c2a95`）**：ⓐ–ⓖ 全修（ⓐ `stripNodeDirs` + helper 自证、ⓑ `realpathSync.native`、ⓒ `writeStdoutSync`、ⓓ `process.exitCode`、ⓔ 验 0600、ⓕ 反斜杠跨平台 + 正斜杠限 win32、ⓖ `nextMillisecond()`）；变异探针 ⓐ 红 1 条 / 还原 sha 一致；run 115 attempt 2：**ubuntu ✅ / macOS ✅**、windows 仅剩 perf（候选 #3）；产品侧 `newSessionId()` 见候选 #4 |
| **3** | **`tests/ui/observability-panel.test.tsx` 性能基准「50 个节点流程树渲染 < 100ms」在 CI windows 上红**（run 115 两次 attempt 都超：115.39ms / 128.72ms；ubuntu / macOS 绿） | ✅ **已裁决**（2026-12-18：**取向 ①** —— 阈值 100 → 250ms + 改名「健壮性冒烟（不是 benchmark）」；候选 #4 另登记、不做） | **事实**：三条 `render()` 取最小仍 > 100ms（v5.0 T1 已从单次改「3 次取最小」）；阈值是**绝对毫秒**、对共享 runner 速度敏感；run 114 windows 没红（被更早的 ⓐⓑ 遮住/或当次更快）⇒ 本轮**未修、不夹带**。**三选一（待裁决）**：① 只放宽阈值（如 `< 250ms` 或改名「健壮性冒烟」，写明不是 benchmark）；② 移出 `verify` 门禁（挪进 `bench:*` 类脚本）；③ CI 上跳过（`it.skipIf(process.env.CI)`，不推荐：等于少测）。做到哪算完 = 读到用户裁决并落地 | ✅ **已完成（2026-12-18，用户裁决取向 ①）**：阈值 100 → **250ms**（常量 `RENDER_BUDGET_MS`），describe / 用例名改「渲染健壮性冒烟（不是 benchmark）」，注释写明 CI 三次读数 + 本机 min 15ms（`.tmp-i-measure.mts`：69.15 冷 / 15.96 / 15）；变异探针 `250 → 0.001` 恰好红 1 条、还原 sha 一致（`3ed6794a3e07`）；三环境 verify **206 文件 / 3045 用例**同数；`src/` 零改动；**CI 侧三平台实证补齐**：windows 放宽后第一次读数即过（run 118 attempt 1）、**macOS 250ms 实机也过**（run 118 attempt 3：`observability-panel.test.tsx (4 tests) 1068ms`） |
| **4** | **产品侧：`newSessionId()` 是毫秒级纯时间戳、无随机位 ⇒ 同一毫秒两次 `create` 会撞**（`src/store/session.ts:339`；ⓖ 的根因） | ⏸ **不做**（2026-12-18 用户裁决：另登记、不夹带；属 `src/` 设计问题） | **事实**：run 114 ubuntu 实测「创建会话失败：id 碰撞过多」；ⓖ 已在测试侧 `nextMillisecond()` 让出时间（`c5c2a95`），**产品侧未动**（用户裁决「属 src 设计问题、不夹带」）。**若要做**：id 加随机位或 `create` 重试带退避 —— 注意 `isRealSessionIdShape` 的定长正则（`src/store/session.ts:44`）与 `session.test.ts:46` 的 `^\d{8}-\d{6}-\d{3}$` 断言要一起看；要改就是 `src/` 改动 + 三环境 verify + 新版本。做到哪算完 = 用户裁决 | ⏸ **未开工（按用户裁决不做，另登记）** |
| **5** | **候选 #3 复修：`tests/ui/observability-panel.test.tsx` 的渲染预算是绝对毫秒（250ms）⇒ CI windows 反复贴线（run 50140198849 实测 252.118ms，超 2.118ms）** | ✅ **已裁决**（2026-12-18：**只修这一件 —— 判据改相对比值（A）**；macOS `cancelled` 是 GitHub 容量不动 / D（`paths-ignore`）不做 / 同族绝对毫秒断言不动） | **改法（只动 `tests/ui/observability-panel.test.tsx`，`src/` 零改动）**：判据改成 **`exceedsScaleBudget(T5, T50)` = `T50 >= T5 × RENDER_SCALE_BUDGET`（8）** —— 5 节点与 50 节点**交错**各量 3 次取最小，另留 `RENDER_DISASTER_MS`（5000）灾难上限，`minSmall > 0` 防 NaN/Infinity；旧常量 `RENDER_BUDGET_MS` 删除；`vi.setConfig({ testTimeout: 30_000 })`（现在 6 次 render）。**为什么不是绝对毫秒**：同一 windows runner 上该文件整文件耗时 704ms ↔ 2484ms（3.5×），绝对线只是抬到分布中间；机器整体慢 ⇒ 分子分母一起慢 ⇒ 比值不变。**自证**：新增「判据阶梯自证」用例（1.98 倍过 / 7.99 倍过 / 恰好 8 倍红 / 25 倍红）+ 变异探针 M1 `8→1.05` 红 2 条、M2 恒 false 红阶梯自证 1 条（主判据仍绿 ⇒ 阶梯自证承重）、M3 `src` 注入 O(n²) ⇒ 比值 10.03 红且 `T50 = 61.51ms < 250ms`（**旧绝对判据会绿**）；三条还原 sha 一致。做到哪算完 = 三环境 verify 全绿 + push | ✅ **已完成（2026-12-18）**：本机比值 **2.17 / 2.43 / 2.62**（min / 中位 / max，`.tmp-obs-ratio.mts` 5 轮）；定向 `observability-panel.test.tsx` **5 passed (5)**；三环境 verify **206 文件 / 3046 用例**同数（默认 / `LUMEN_LOCALE=en` / `CONCERTOAI_AGENT=concertoai-loop`）；`git diff --stat 293e5df -- src/` 空；执行日志 [`execution-log-20261218-1258.md`](../execution-log-20261218-1258.md)；**push 后首跑 run 50299720317（`0af2407`）**：**windows ✅ success（attempt 1）/ ubuntu ✅ success**（**相对判据在 windows 上第一次读数即过**）/ macOS ❌ `cancelled`（GitHub arm64 容量，与前 3 次同因） |
| **6** | **`src/ui/ObservabilityPanel.tsx` 头注释仍写「性能基准（§6.1）：50 个节点渲染 < 100ms」（旧值）** | ✅ **已裁决**（2026-12-18 用户：**从候选 #6 接 —— 只动注释 + 三环境 verify + 发版**） | **事实**：候选 #3 把测试阈值 100 → 250 时只动 `tests/`，那句 100ms 从那时起就过期；候选 #5 又把测试判据改成相对比值（`T50 < T5 × 8`）⇒ 注释现在两头都不对（既不是 benchmark，也不是绝对毫秒）。**若要做**：改 `src/ui/ObservabilityPanel.tsx` 第 10 行那条头注释（改成「渲染健壮性冒烟：50 节点 ≤ 5 节点的 8 倍，见 `tests/ui/observability-panel.test.tsx`」）；**已核：没有任何测试断言这句注释文本**（`git grep` ⇒ 只出现在 `src/` 与 docs）。属 `src/` 改动 ⇒ 要三环境 verify + 版本（`src/` 变动才进包，单独修正注释按惯例也发一次 patch）；另 `src/observable/audit.ts:9` 那句「性能基准（§6.1）单条 < 10ms」是**另一个模块**、仍与 `tests/observable/audit.test.ts` 一致（不改）。做到哪算完 = 用户裁决 | ✅ **已完成（2026-12-18，随 5.6.2 发布）**：改 3 行头注释（只动注释、不动逻辑）+ `src/version.ts` `VERSION = '5.6.2'`；三环境 verify **206 文件 / 3046 用例**同数；tarball 逐文件比对（对 registry 5.6.1）⇒ 183 文件同数、chunk 只因 `VERSION` 改名（归一化 101/102）、唯一 `sourcesContent` 差异就是这段注释；`smoke-install` 6/6、doctor 10/10、PTY 12/12、s4 7/7、门 11 变异探针 5 红 + 还原一致；报告 [`07.14`](../07.14-手工测试报告-v5.6.2.md) / 原文 [`11/v5.6.2-test-result.md`](../11-手工测试结果/v5.6.2-test-result.md) / 自审 [`REVIEW-v5.6.2`](../08-审查记录/REVIEW-v5.6.2-self-review-2026-12-18.md) |
| **7** | **CI 的 macOS job 因 GitHub hosted runner 容量排队 15:00 后 `cancelled`（`runner_name` 空 / `steps` 0）⇒ 每次都要人工重跑**（2026-12-17→19 最近 15 个 run：success 7 / cancelled 8 / **failure 0**） | ✅ **已裁决**（2026-12-19 用户：**选 B —— `workflow_run` 触发的补跑 workflow**，「要专业的、彻底的」；C/D/E 不做、A 不算彻底） | **口径（做什么 / 做到哪算完）**：`.github/workflows/macos-rerun.yml`（`workflow_run` / `workflows: ["CI"]` / `types: [completed]`，`if:` 限 `push`→`main` 且 `run_attempt == 1` 的 `failure`）+ `scripts/lib/macos-rerun.mjs`（**判据唯一实现**：`decideRerun` 纯函数 + `driveReruns` 可注入）+ `scripts/macos-rerun.mjs`（入口，`--apply` 签名分开只读/动作，退出码 0/1/2/3）+ `tests/scripts/macos-rerun.test.ts`。**判据**：只对「`cancelled` + `runner_name` 空 + `steps` 空」的 `verify` job 发 `POST …/rerun-failed-jobs`；**真红（failure/timed_out/startup_failure）永不重跑**；**上限 2 次**（按 `run_attempt` 节流：1/2 允许、3 起停）；`--watch` 在本 job 内等新 attempt 出结论再判；**必须 repo secret `MACOS_RERUN_PAT`**（fine-grained：Actions=Read and write + Metadata=Read）——`workflow_run` 的 `GITHUB_TOKEN` 没有 `actions: write`，缺失/过期 ⇒ job 红（fail-closed）。**不改 macOS 覆盖、不用 `continue-on-error`**（用例 F2 钉死）。做到哪算完 = 三环境 verify 全绿 + 发版 + 用户在 GitHub 配好 secret（本地无法代配） | ✅ **已完成 + 已发布（2026-12-19，5.6.3）**：发版提交 `b983971` + tag `v5.6.3` 已推；`npm publish` ⇒ `+ @concertoai/cli@5.6.3`（shasum `cee2d6cd64572a264f33665185b0840e19320170` 与 dry-run 一致）；registry `[+187s]` 转 `latest = 5.6.3`；线上包真装冒烟 `smoke-install --registry 5.6.3` ⇒ **6/6**；**repo secret `MACOS_RERUN_PAT` 已由用户 2026-12-19 02:5x 配置（本地无法读取 secret 验证 —— 取证档位：用户告知）**；**第一次真触发（`workflow_run` run `50358419090`，配之前）= fail-closed 缺 PAT**（`if:` 放行 → 跑 → `env.MACOS_RERUN_PAT` 空 ⇒ `::error … 缺 PAT …` exit 1）⇒ §六 fail-closed 实测生效。**`--apply` 真发 POST 已验（2026-12-19 03:20；用户指示本机 `gh run rerun 50358419090 --failed` ⇒ attempt 2）**：driver job `155382085679` `rerun` **success**（19:00:24Z→19:18:48Z，step 4 `success`）；CI run `50355609221` `run_attempt` **1→2→3**（attempt 2 只重排 macOS、ubuntu/windows 的 `started_at` 仍是 18:00:3x；attempt 3 macOS **success** 19:15:47Z→19:18:42Z ⇒ run 结论 **success**）；日志 `attempt 1 ⇒ rerun（capacity-cancelled）` / `attempt 2 ⇒ rerun（capacity-cancelled）` / `attempt 3 ⇒ skip（all-green）`、`outcome=done reruns=2（上限 2）`、`MACOS_RERUN_PAT: ***`。**⚠ 未取证一格**：Step Summary 那张表（GitHub 页面对 PAT 只回 logged-out、API 无 summary 字段 ⇒ 只能靠「日志无 `写 summary 失败`」+ 本地复现）；**`run_attempt == 1` 那条闸仍未端到端验过**（attempt 2 的 workflow_run 被 concurrency 顶掉、没 job；attempt 3 是 all-green）——但 GitHub 确会为每个 rerun attempt 再发 `workflow_run`（本轮 2 次）⇒ 闸不能删。读数原文：`execution-log-20261219-0140.md` §九 / `11/v5.6.3-test-result.md` 探针 15；**后续 CI run `50372548280`（`bf28bf9`，push）三平台全绿 —— macOS 这次拿到 runner（排队 ~5 分钟、`1000000478`、19:38:20Z→19:41:16Z）⇒ 随之 `workflow_run` run `50373978349` job `skipped`（第 5 次「全绿即拦」）⇒ 「完整无人自动化端到端」仍未验到（条件未出现，不是失败）**明细：38 条用例（D 判据 12 / E 驱动 10 / F YAML 护栏 8 / G CLI 回放 7 + 1 探针通电）全绿；变异探针 **M1–M6 全部按预期红、还原 sha 一致**（M1 steps 条件 ⇒ D4b / M2 上限 `>`→`>=` ⇒ D6+E3+E10 / M3 去真红支 ⇒ D2+D2b+E5+G2 / M4 去 apply 闸 ⇒ E1+G1 / M5 未推进恒 false ⇒ E7 / M6 YAML `--max-reruns 2→3` ⇒ F1c）；离线回放 4 个**真实 run**（`50339751584` 容量⇒rerun、`50140198849` 真红⇒skip/real-failure、`50341425568` 全绿⇒skip/all-green、`50109165017` attempt3⇒skip/max-attempts）；方案与 PAT 步骤见 [`16-CI容量补跑-macOS.md`](../16-CI容量补跑-macOS.md) |
| **8** | **`tests/orchestrator/scheduler.test.ts` 的「指数退避」用例是计时 flake**：`retryBaseDelayMs: 10` ⇒ 第 2 次重试等 20ms，而 `expect(gap2).toBeGreaterThanOrEqual(20)`（:365）用 `Date.now()` 量同一个 20ms ⇒ **阈值 = 标称值、零余量**，`setTimeout(20)` 提前 1ms 触发就是 19。真机实测：CI run `50374248679`（`b5a697f`）ubuntu `AssertionError: expected 19 to be greater than or equal to 20`（19:44:47Z，`Tests 1 failed ／ 3083 passed (3084)`）；同 run windows 绿 | ✅ **已裁决**（2026-12-19 用户：**从候选 #8 接 —— 取向 ①**；只改测试、`src/` 零改动；三环境 verify + 提交 + push） | **事实**：`src/orchestrator/scheduler.ts:427` 的 `delay = retryBaseDelayMs * 2 ** (attempts - 1)` 本身没错（10 → 20 是设计）；错在**用例把断言钉在标称值上**。**修法取向（待裁决，不许夹带）**：① 放宽阈值（`>= 20` → `>= 12`，或 `gap2 > gap1`）——仍守住「指数增长」这条否证面（把 `2 ** (attempts-1)` 改成常量 ⇒ `gap2 ≈ gap1 ≈ 10` 仍红）；② 改用假时钟 / 注入 sleep ⇒ 确定性，但要动用例结构；③ 基数 10 → 100ms ⇒ 更慢、治标不治本。**取向 ①** 最小且否证面仍在。**3 条 annotation 逐条对号（2026-12-19 09:40 匿名 REST API 取证；check-run `155408878021`，原文 `.tmp-c66-ann-b5.out`）**：`[0] warning .github:2` Node 20 弃用告警（每次 run 都有、非失败）／`[1] failure .github:655` `Process completed with exit code 1.`（job 通用收尾）／`[2] failure scheduler.test.ts:365` `expected 19 to be greater than or equal to 20` ⇒ **3 条里只有 1 条是真失败**；四类对照：**① 命中**、②③④ 不命中 ⇒ **不是新问题**（执行日志 §十三） | ✅ **已完成（2026-12-19，`7124a7a`）**：只改 `tests/orchestrator/scheduler.test.ts`（`src/` 零改动，`git diff HEAD -- src/` 空；接手时 `src/orchestrator/scheduler.ts` 残留上一实例的 M2 探针变异 `2 ** (attempts - 1)` → `1`，已 `git checkout --` 还原，sha `835acfaf8686c3ff` = HEAD 版本）——① 阈值 = 标称 60%：`BACKOFF_ASSERT_RATIO = 0.6` + `exceedsBackoffFloor(measured, nominal)`（旧 `>= 20` 钉在标称值 ⇒ ubuntu 实测 19 判红）；② 退避基数 `10 → 30ms`（标称 30 ／ 60、下限 18 ／ 36）：**Windows 定时器粒度 ~15.6ms** ⇒ 基 10 时常量退避 gap1≈gap2≈15.6 ≥ 12 下限 ⇒ 本机实测 **12 ／ 12 放过**（`.tmp-c67-sample.mjs 10`）；基 30 后正常读数 30–42 ／ 61–64、常量退避 31–32 ／ 31–32 ⇒ **12 ／ 12 判红**（`.tmp-c67-sample.mjs 30`）；③ 新增「判据阶梯自证」用例（19 ／ 20 放行、36 ／ 60 放行、35 ／ 60 判红、常量 32 ／ 30 判红、零退避 0 判红）。变异探针：M1（`BACKOFF_ASSERT_RATIO 0.6→1`）红阶梯自证、M2（src 退避指数 → 常量 1）红时序用例，还原 sha（tests `d1520a9b271e7750` ／ src `835acfaf8686c3ff`）一致（`.tmp-c67-teeth.mjs`）；定向 `scheduler.test.ts` **27 passed**；三环境 verify **Test Files 207 passed (207) ／ 3085 用例**同数（默认 69.21s ／ `LUMEN_LOCALE=en` 69.52s ／ `CONCERTOAI_AGENT=concertoai-loop` 68.43s）；**push 后 CI 实测**：run `50461593393`（`7124a7a`）+ `50461723078`（`227d932`）**三平台全绿、attempt 1**（ubuntu annotation 只剩 Node 20 `warning`、**无 failure** ⇒ 与修前那次的 `[2] failure … expected 19 >= 20` 对照；macOS 两次都拿到 runner）；执行日志 §十四 |
| **9** | **GitHub 侧网络抖动 ⇒ `actions/checkout@v4` 失败、`verify` 根本没跑**（CI run `50378530372`，`12c3814`，2026-12-19 20:08Z）：ubuntu job `155424217644` + windows job `155424217138` 的 **step 2 `actions/checkout@v4` = failure**（后三步 setup-node / npm ci / `npm run verify` **全 skipped**）；annotation：`The process '/usr/bin/git' failed with exit code 128` + 3 次 `unable to access 'https://github.com/mmclqx/concertoai/': Failed to connect to github.com port 443 after 38 / 42 / 45 ms: Could not connect to server`（windows：`git.exe` exit 128 + 2313 / 2312 / 2295 ms）；同 run 的 macOS job `155424217726` **success**（verify 全过）；`smoke` skipped | ✅ **已裁决**（2026-12-19 用户：**取向 ②** —— 方案 1 内联 bash 重试，不引第三方 action；**4 处全上**：`ci.yml` verify / `ci.yml` smoke / `macos-rerun.yml` / `publish.yml`；5 次尝试 + 退避 10·20·30·40s（总 100s）；③ 不做、**不改** `REAL_RED_CONCLUSIONS`） | **不是测试红、也不是代码问题**（`12c3814` 是 docs-only）：`actions/checkout@v4` 自己重试 3 次全失败、几十 ms 就返回（瞬时连不上、不是超时）⇒ GitHub runner → github.com 的网络抖动（20:08Z 那两分钟；macOS 那份 checkout 20:08:08→20:08:11 恰好过去）。**三选一（待裁决）**：① 接受偶发（重跑即可：`gh run rerun 50378530372 --failed` —— 本机 `gh` 未登录，需用户敲；注意这会把 12c3814 的 attempt 变 2，`run_attempt == 1` 那道闸不再放行 ⇒ 不会二次触发补跑）② workflow 里给 checkout 加重试（现只用了官方 `checkout` / `setup-node`；要么引第三方 action、要么自写脚本重试）③ 把「基础设施类失败」与「真红」区分开（动的是 `scripts/lib/macos-rerun.mjs` 的 `REAL_RED_CONCLUSIONS` 判据「真红永不重跑」——**须用户点头**；本轮不改判据）。做到哪算完 = 用户裁决 | ✅ **已完成（读数已回填）**（2026-12-20，落地提交 `5bdbad7`，读数提交 `2aa3426`）：4 处 workflow 已换**内联 git 重试**（`ci.yml` verify / `ci.yml` smoke / `macos-rerun.yml` / `publish.yml`）——5 次尝试 + 退避 10·20·30·40s（总 **100s**，`if [ "$i" -lt 5 ]`；写成 `-le 5` 会 150s）+ 认证 extraheader + `safe.directory` + 三道「不许弹窗」的闸（`GIT_TERMINAL_PROMPT=0` / `unset GIT_ASKPASS` / `git -c credential.helper= fetch`）；结构护栏 `tests/scripts/workflow-checkout-retry.test.ts` **19 条**（W1–W9；W9 = 重试预算 5 次 / 100s，新增 `parseBackoffBudget()` 解出对照；W5 = 三份 workflow **各自**注入 `continue-on-error` 都判红 + 锚点自证）；真网络探针 A/B/C/D 全绿（`.tmp-c69-local-run3.log`）；变异探针 **M1–M11** 各自预期红 + 还原 sha 一致（`.tmp-c69-teeth.log`）；三环境 verify **208 文件 ／ 3104 用例**同数（`src/` 零改动）；执行日志 §十五；**push 后 CI 实测**：run `50512559618`（`5bdbad7`，push，`attempt=1`）= **`completed/success`**，三平台 verify 全 ✅（ubuntu `155859863998` / windows `155859863724` / macOS `155859864051`），**三平台 step 2 `Checkout（git 重试 5 次，退避 10/20/30/40s）` 均第 1 次尝试即 `success`**（16:42:07→08Z 1s ／ 16:42:03→08Z 5s ／ 16:42:39→40Z 1s），step 5 `npm run verify` 全 success；annotation 逐条：ubuntu 1 条 Node 20 `warning`、windows 1 条（同）、macOS 2 条（同 + 容量 `notice`）⇒ 无 `failure`；`smoke` `skipped`（条件）；`workflow_run` 补跑 `50512908639` = `skipped`（全绿即拦）；**读不到的两处**：`smoke` 的 checkout 步骤（push 不触发）、`macos-rerun.yml` 的 checkout 步骤（只在 macOS 容量 cancelled 时才跑）—— 事前声明、不是失败；job 逐字日志匿名 API 403（没有日志原文） |
| **10** | **`tests/ui/approval-integration.test.tsx:257`「狂按 v 10 次 ⇒ 最终收起态」是固定 `sleep(250)` 的计时 flake**（CI run `50513592068`，`2aa3426`，**docs-only**，2026-12-20 00:52Z）：ubuntu ✅ / macOS ✅ / **windows ❌** —— `AssertionError: expected ' 你\n 改一下\n ⠙ 第 1 步 · 执行工具: edit_file …' to contain '[v] 完整 diff'`（收到的帧是**展开态** diff `+line 1 … +line 27+`）；annotation 3 条里 1 条真失败；`workflow_run` 补跑 `50513931758` = success 但**没重跑**（real-failure 支第 3 次） | ✅ **已裁决**（2026-12-20 用户：**取向 ①** —— `waitFor` 替代固定 `sleep(250)`；与同文件 246 行既有写法一致、不假设 runner 迟滞上界、正常路径不增耗时；修完后取一次真 runner 读数确认 flake 消除，按 #9 的收尾流程走：变异探针 + 三环境 verify + 提交 + 读数） | **事实**：用例第 252–255 行 10 次连按后 `await sleep(250)`，第 257 行断言帧含 `[v] 完整 diff`（收起态）。`createToggleThrottle`（`src/ui/toggle-throttle.ts`）语义 = 距上次应用 ≥80ms **立即应用**（第 1 次连按 ⇒ 展开态），其余 9 次合并成 pending（最后意图 `false`）+ 80ms 定时器 ⇒ 需在 250ms 内完成「flush + React 渲染」。**机理探针**（`.tmp-c610-probe.mts`）：阻塞事件循环 300ms（> 250）后读状态 = `diffFull: true`（仍展开）+ `hasPending: true` ⇒ 只要 runner 迟滞 >170ms，断言 257 就红；收到的帧正是展开态（与 leading apply 一致）。**本机不复现**：整文件 5/5 次 `12 passed`、单跑该用例 10/10 次 pass；**同一文件三次 run 1 红 2 绿**（`50512559618` 绿 ／ `50513592068` 红 ／ `50515014663` 绿）⇒ 间歇性坐实。**三选一（待裁决）**：① 第 255 行 `sleep(250)` 换 `await waitFor(() => expect(app.lastFrame()).toContain('[v] 完整 diff'), 1_500)`（同文件 246 行已经这么写；等状态落地、不等时长）；② 放宽 sleep 到 1000ms（治标）；③ 用假时钟 / 注入 `schedule`（动用例结构）。做到哪算完 = 用户裁决。**落地（2026-12-20，取向 ①）**：`tests/ui/approval-integration.test.tsx:252–270` 固定 `sleep(250)` → **两步 waitFor**（① `app.frames.slice(framesBefore)` 里出现 `[v] 收起 diff`（第 1 次按键的 leading apply 落地）→ ② `app.lastFrame()` 含 `[v] 完整 diff`（尾沿 flush 把最后一次意图落地），各 1_500ms）；**为什么必须两步**：按键与断言同一个 tick，此刻帧还是「按键前那一帧（收起态）」⇒ 只写 ② 会在第一次检查就通过 = **空转**（变异探针 M1「flush 不 apply」实测：单条 waitFor 版 **12 passed**、两步版 **1 failed**）；`src/` 零改动；三环境 verify **208 文件 ／ 3104 用例**同数；执行日志 §十六 | ✅ **已完成（读数已回填）**（2026-12-20，落地提交 `bd114c1`，读数提交 = 紧随其后的 docs-only 提交 `docs(ci): 候选 #10 收尾`）：两步 waitFor（① 展开态帧 ② 回收起态）+ 变异探针 M1 红 / M1b 绿（**单条 waitFor 是空转**）/ M2a 红 / M2b 绿 + 还原 sha 一致；三环境 verify **208 文件 ／ 3104 用例**同数；`src/` 零改动；**真 runner 读数**：run `50636946545`（`bd114c1`，attempt 1）= `completed/success`，ubuntu / macOS / **windows** 三平台 verify 全 ✅、annotation 无 `failure`（对照修前 `failure tests/ui/approval-integration.test.tsx:257`）；`workflow_run` `50637301109` = `skipped`（全绿即拦）；**不夸大成「flake 已消除」**：该 flake 本就 1 红 2 绿，证明在结构侧（M2a/M2b） |
| **11** | **审批框（`ApprovalModal`）按键全部无响应 —— `y` / `n` / `v` / `?` 无反应，`Esc` 与 `Ctrl+C` 亦无反应，只能强杀**（2026-12-20 **真机复现**，不是推断：**本会话卡死的直接原因** —— 审批框已弹出，屏上显示的命令是 `node .tmp-c610-ci-read.mjs cefe122 200 > …`（候选 #10 收尾取 CI 读数那条 `run_command`）；`y` / `n` / `v` / `?` 一律无响应，`Esc` 与 `Ctrl+C` 也没反应（连「退出会话」都不发生）⇒ 最后只能强杀进程）；**第二次真机复现（2026-12-21，用户读数）**：屏上最后停在 `edit_file docs/03-开发计划与任务/TASKS.md` + JSON diff，**没有 `[y] 批准` 那一行**（第一次停在 `run_command` `node .tmp-c610-ci-read.mjs …`）；**QuickEdit 排除**（确认清单 ①②③ 全否：标题栏无「选择」字样 / 屏幕无高亮 / Esc 无效）；**内存 1.1 GB（PID 30836，上次 332 MB）**；**终端文字都是灰的**；工作区干净（`git status` 无改动 —— 审批框未批准 ⇒ diff 没落盘）；**终端类型未提供**（确认清单第 4 条；用户 2026-12-21 裁决：维持「未提供」、不用本会话 env 推断）；**第三次真机复现（2026-12-21 05:3x，用户读数）**：**审批框在、输入框在，但按键无响应**（与第一、二次同）；内存 **682 MB**（PID 31912；第一 332 MB ／ 第二 1.1 GB）；`process._debugProcess` attach 不上（**没带 `--inspect`**）；标题栏无「选择」字样、屏幕无高亮（**QuickEdit 第三次排除**）；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `1.144.1`、`SESSIONNAME=Console`、`COMSPEC=cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设；**口径：本会话 env、非卡死进程取证**）；**本次未记录**：审批框的 `[y]` 那行在不在、diff 是折叠还是展开、终端文字是不是灰的（用户未提供 ⇒ 记「未记录」、不当成「否」）；PID 31912 已不在（`tasklist` 无此进程）、`crash.log` mtime 仍 2026-12-17、无第三次复现那次的会话 JSONL；**第四次真机复现（2026-12-21 21:3x，用户读数）**：审批对象 `edit_file docs/execution-log-20261219-0140.md` + JSON diff；**没有 `[y]` 那行、没有输入框**（与第二次形态一致：审批框被 diff 淹没）；内存 **861 MB**（PID 5500；第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB）；`--inspect` **未带**（命令行是 `tsx preflight ...`）⇒ attach 不可行；标题栏无「选择」字样、屏幕无高亮（**QuickEdit 第四次排除**）；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `1.144.1`；**口径：本会话 env、非卡死进程取证**）；**未记录**：终端文字是不是灰的（用户未提供 ⇒ 记「未记录」、不当成「否」）；PID 5500 已不在（`tasklist` 无此进程）、`crash.log` mtime 仍 2026-12-17、无第四次复现的会话 JSONL | ⏳ **挂起 · 等真机复现**（2026-12-20 用户：先登记、先查机理；2026-12-21 用户裁决：**阶段 1 取证结果健康、三条机理假设不成立 ⇒ 先挂着等复现，不按 QuickEdit 假设改代码**；候选 #12 继续挂着）；**2026-12-21 第二次真机复现已发生 ⇒ 确认清单 ①②③ 全否（QuickEdit 选择态排除）**；新线索（大段 diff 淹没 / 内存暴涨 / 文字灰）**机理方向待查、不是结论**；**下一步（用户 2026-12-21 裁决）：不做 A 的静态排查、等第三次复现时抓现场（进程还活着时抓 `process._getActiveHandles()` 或堆快照）**；**第三次真机复现已发生（2026-12-21 05:3x）**：QuickEdit 第三次排除；`process._debugProcess` attach 不上（没带 `--inspect`）⇒ **现场未抓到**（无 handle / heap 快照）；用户裁决 = **只登记、不续做 T1.3** | **与候选 #12 的关系**：同源但不同表现 —— #12 是「Ctrl+C 按了会退出会话，而不是拒绝该操作」（**语义不对**），#11 是「审批框根本收不到按键」（**按键不可达**）；两者可能同源（Ink `useInput` 订阅者竞争，或 raw mode 的 refcount 归零导致输入管道静默失效），**分开登记**。**机理假设（待取证，不是结论）**：① Ink `useInput` 订阅者竞争／回调失效 —— 审批框的 `y` / `n` / `v` / `?` / `Esc` 全在 `src/ui/App.tsx:2065` 那个顶层 `useInput` 里（`:2081-2098` 处理 `phase === 'approval'`）；同时还挂着 `src/ui/PromptInput.tsx:75` 的 `useInput`（不传 `isActive` 选项，只在回调里 `!active` 才 return）；Ink 的 `input` 事件是 `EventEmitter.emit` **广播**给所有订阅者 ⇒「竞争」这个假设本身需要取证。② raw mode refcount 归零 —— `node_modules/ink/build/components/App.js` 的 `handleSetRawMode` 用 `rawModeEnabledCount` 引用计数 + `pendingDisableRawModeRef`（`queueMicrotask` 延迟 teardown，`:236-248`）；归零时 `disableRawMode()` 会 `stdin.setRawMode(false)` + `stdin.unref()` + `clearInputState()`（`:134-140`）⇒ 之后按键静默收不到。③ `attachReadableListener` / `detachReadableListener`（`stdin.addListener('readable', …)`）或 `suspendInputStateRef` 路径把输入管道摘掉。**需要取证的三件事（用户点名）**：① **注册顺序** —— 审批框弹出时到底哪些 `useInput` 挂着（App / PromptInput / 其他）、各自 `options.isActive` 是什么、`attachReadableListener` / `detachReadableListener` 的真实调用顺序；② **refcount** —— 抓 `rawModeEnabledCount` 与 `pendingDisableRawModeRef` 在「进入 approval」（以及任何同帧 unmount / mount 的相位切换）前后的值，看有没有「减到 0 而同一渲染里没有 `+= 1`」的序列；③ **真 PTY 复验** —— 用项目既有真 PTY 脚本（`.tmp-c-handoff-e2e.mjs` / `.tmp-c2-pty*.mjs`）复现「chat → 触发审批（跑一条需审批的 `run_command`）→ 按 `y` / `n` / `v` / `?` / `Esc` / `Ctrl+C`」，记录屏幕；**单测绿不算**（`ink-testing-library` 硬编码 `exitOnCtrlC: false`，与生产默认相反，见候选 #12 的假绿口子）。**为什么更紧迫**：审批框是产品的核心交互，每次编辑 / 命令都要经过它 —— `y` / `n` 在真机上不可靠 ⇒ 整个审批安全基线是空的。**做到哪算完**：待用户裁决；用户建议的次序 = #11 先查（同源则顺带把 #12 的机理查清）。**B 叉静态排查读数（2026-12-21，只读；`src/` `tests/` 零改动）**：① **审批路径同步面（T2.1，逐调用点）** = `App.requestApproval`（`App.tsx:924-966`，同步段只有 seq++ / dispose / 5 个 setState / `Date.now()`）→ `analyzableDetail`（`approval-text.ts:622`，edit 是 O(1)）→ `analyzeApproval` 同步段（`approval-insight.ts:266`：`parseDiff` → **`> 500` 行标 `huge-diff` 直接返回** → `analyzeDiff`（`:155`，行 ≤ 500 × 规则 15，正则全字面量）→ `sort` → `changeNaturesFrom` / `focusLinesFrom`）→ `scanImpact`（`impact-scan.ts:307`，**异步 `fs/promises` + 300ms 超时 + 文件 ≤ 2000 + 并发 ≤ 32**）→ `renderApprovalLines`（`approval-text.ts:603`，折叠 ≤ 12 行 / 展开 ≤ 500 行，`useMemo`）；**实测**：`parseDiff` 0.01–0.08ms（100–2000 行）／`analyzeDiff` 500 行 P95 1.22ms／`analyzeApproval(skipImpact)` ≤ 1.07ms／`scanImpact` 200 文件 max 11.59ms（异步）／`renderApprovalLines` 0.05–0.07ms；`execSync` 3 处**逐调用者**确认不在审批路径（`App.tsx:1479-1480` 在 autofix 审批 resolve **之后**；`engine.ts:179` 在 `/review` 主流程；另 `execFileSync` 3 处是内置示例插件的**字符串字面量**）⇒ **一句话结论：没有能把事件循环卡住的同步重活**；② **终端流控面（T2.2）** = `src/` **205 文件 / 1 898 313 字节**：`0x13`（XOFF）**0** ／ `0x11`（XON）**0** ／ `\x13` `\u0013` `\u0011` 字面量 **0** ／ 文本 `XOFF` `XON` `DC3` **0** ／ `setRawMode` **0** ／ `stdin.pause` / `stdin.resume` **0** ／ `SIGTTOU` **0** ／ ctrl+s 分支 **0**（控制字符字面量全枚举 = `0x00` 6 ／ `0x03` 3 **全是注释** ／ `0x1b` 19 **全是 SGR 颜色与剥 ANSI 的正则**）；`node_modules/ink/build` 122 文件对照：XOFF/XON 0、`setRawMode` 21、`stdin.ref/unref` 4、无 `stdin.pause()`；Ink `App.js:148-159` 只截 `\x03`（且只在 `exitOnCtrlC`），`0x13` 走 `parse-keypress.js:448-450` ⇒ `input='s'` + `key.ctrl=true` ⇒ 本程序无该分支 ⇒ 忽略 ⇒ **Ctrl+S 流控属终端层、不是程序侧**；**探针不能测**：conhost QuickEdit 选择态（node-pty/ConPTY 复现不了，2026-12-20 已记）+ 真机 Ctrl+S 暂停输出；**不作「已排除」的越界结论**；③ **两条面都健康 ⇒ 仍无一条成立的机理假设**（三次登记机理假设此前已证否；QuickEdit 四次排除）；**只登记不夹带**：T2.1 顺带记到「初始帧 `pendingInsight === null` 走 plain ⇒ `renderPlainLines` 的 detail 不折叠」（850 行 ⇒ 帧 857 行 / 81244 字符 / 首帧 86.22ms；2000 行 ⇒ 2007 行 / 155.34ms）——与线索 A 形态吻合但**未证实归因、不结论、不修**；读数原文见执行日志 §二十四 / §二十五 / §二十六 ／ **第六次真机复现（2026-12-27 04:3x，用户读数）**：内存 **1.2 GB**（PID 12452；对照：第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB ／ 第四 861 MB）；`--inspect` **未带** ⇒ attach 不可行；屏幕停在 `edit_file` + diff、**没有 `[y]` 那行**（与第二、四次同形态：审批框被 diff 淹没）；**QuickEdit 第六次排除**；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `1.144.1`、`SESSIONNAME=Console`、`COMSPEC=C:\WINDOWS\system32\cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设；**口径：本会话 env、非卡死进程取证**）；**文字是否灰 = 未记录**（用户未提供、无法从环境推断 ⇒ 不当成「否」）；**编号口径如实记**：盘上此前只落盘到「第四次」，**第五次没有书面记录**（不重编号、不补造读数） ／ **渲染层内存泄漏两条静态排查（2026-12-27，只读 + 探针；`src/` `tests/` 零改动；`dev:inspect` 已加）**：① **NODE_ENV 在 `npm run dev` 下 unset**（`npm run env` 130 行 / `^NODE_ENV=` **0 条**；正例对照 `NODE_ENV=production` 读到 1 条）⇒ `react` 19.2.8 / `react-reconciler` 0.33.0 入口的 `=== 'production'` 精确比较不成立 ⇒ 走 **development** 版（`src/` 搜索 `NODE_ENV` **0 处** ⇒ 线上 `node dist/cli/index.js` 同样 unset）；Node v22.23.2 的 `console.timeStamp` + `performance.measure` 都是 function ⇒ dev reconciler 的 `supportsUserTiming = true`，`createFiberRoot` 的 HostRoot fiber `mode` 恒带 ProfileMode 位（源码：`tag` 先取 1、再按位或 2 ⇒ 3）⇒ `(mode & 2)` 闸门放行 ⇒ 每次渲染都写 measure 条目：探针实测 **400 次重渲染 ⇒ +3602 条**（≈9 条/渲染、堆 +4.7 MB）／**4000 次 ⇒ +36002 条**（+33.1 MB，线性、≈963–1355 B/条）；**`NODE_ENV=production` 对照（200 次）⇒ 0 条**；Node 在 **1 000 001** 条时打 `MaxPerformanceEntryBufferExceededWarning`（**不丢弃**：1.2M 条实测 count=1200000、堆 123.5 MB / RSS 195.3 MB），`performance.clearMeasures()` 可清但 `src/` 无该调用（`clearMeasures` / `performance.measure` / `getEntriesByType` 命中 0）⇒ **无界**；② **Ink 7.1.1 无上游 #986 补丁**（`node_modules/ink` = 7.1.1；`npm view ink versions` 尾 = `7.1.0, 7.1.1, 8.0.0`；`npm view ink@8.0.0 dependencies` 含 `quick-lru ^7.3.0`，7.1.1 依赖表无、`node_modules/quick-lru` 不存在）⇒ `node_modules/ink/build/wrap-text.js:3` 模块级 `const cache = {}`（key = 整串 `text + String(maxWidth) + String(wrapType)`，value = 折行串）与 `measure-text.js:2` 模块级 `const cache = new Map()` **都无上限**（探针：同串 ×5000 ⇒ **+0.0 MB** = 命中缓存的正例自证；唯一串 30 行 diff ×500 ⇒ **+2.2 MB**；唯一串 850 行 diff ×200 ⇒ **+23.8 MB ≈ 119 KB/条**；`measureText` 唯一串 ×20000（80 B）⇒ +4.1 MB；再灌一轮 ×500 ⇒ 再 +2.2 MB 线性）；`output.js` 的 `OutputCaches` 是 `renderer.js:22` 每帧 `new Output()` 新建 ⇒ **不在累积面**；**两条都未证实是 #11 那 1.2 GB 的成因**（可证伪判据：perf buffer 若是主因，跨 1e6 条时屏上应出现那条 Warning —— 六次复现均未记到） ／ **第七次复现取证准备（2026-12-27 开工前，已实测）**：`tsx --inspect` 的 inspector 端口**恒 9229**（连跑 4 次都是 `ws://127.0.0.1:9229/<uuid>`，uuid 每次变）；**9229 被占时不会报错退出** —— stderr 打一行 `Starting inspector on 127.0.0.1:9229 failed: address already in use`、程序照常跑（exit 0、`--version` 照常打 5.7.0）⇒ 这时 attach 会 `ECONNREFUSED`，**看到 attach 失败先看主终端 stderr 有没有这行**；attach 流程已落成脚本 [`scripts/inspect-attach.mjs`](../../scripts/inspect-attach.mjs)（默认从 `http://127.0.0.1:9229/json/list` 取 target → WebSocket → `Runtime.evaluate` 只读表达式：`measures` = `performance.getEntriesByType('measure').length` ／ `mem` = `process.memoryUsage()` ／ `handles` ／ `requests` ／ `nodeEnv` ／ `uptimeS`；`--expr` 自定、`--ws` 直给；5 秒无响应 exit 2 = 事件循环卡住本身是读数）；实测：起 `npx tsx --inspect` 长活进程 → attach 返回 `{"measures":0,"handles":2,"requests":0,"nodeEnv":null,…}`（exit 0）；端口无监听时 exit 1 并打印三条检查项。**用法**：主终端 `npm run dev:inspect` 起 → 复现后**先别杀进程**、另开终端 `node scripts/inspect-attach.mjs` → 读数抄回本行；**并看主终端 stderr 有没有 `MaxPerformanceEntryBufferExceededWarning`**（有 ⇒ perf buffer 方向证实；无 ⇒ 削弱） ／ **第七次真机复现（2026-12-27 18:5x，用户读数；只登记、不改代码）**：屏幕被 `edit_file scripts/inspect-attach.mjs` 的 diff 填满、**没有 `[y]` 那行**、**没有输入框**（与第二 / 四 / 六次同形态 = 审批框被 diff 淹没）；**内存 40 MB**（PID 14584；前六次 332 MB–1.2 GB）⇒ **修正「内存涨到 1 GB 才卡死」的推断：「任何内存水平都可能卡死」**（内存跑到 1.1 GB 可能只是「卡死前已经跑了很多次渲染」的结果、不是前提）；**「滚动条滚不动」= 新读数**（说明**整个 UI 冻结**，不只是按键无响应）；`--inspect` **未带** ⇒ attach 不可行、**现场仍未抓到**（`npm run dev:inspect` + [`scripts/inspect-attach.mjs`](../../scripts/inspect-attach.mjs) 已就绪，这次没用上）；**QuickEdit 第七次排除**；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `1.144.1`、`SESSIONNAME=Console`、`COMSPEC` = cmd.exe、`COLORTERM=truecolor`、`TERM` 未设、`WT_SESSION` 未设；**口径：本会话 env、非卡死进程取证**）；**文字是否灰 = 未记录**（用户未提供、无法从环境推断 ⇒ 记「未记录」、不当成「否」） ／ **第八次真机复现（2026-12-27 21:0x，用户读数；只登记、不改代码）**：审批对象 = `edit_file src/cli/slash/agent.ts`；**审批框被 diff 填满、没有 `[y]` 那行、没有输入框**（与第二 / 四 / 六 / 七次同形态）；**内存 850 MB**（PID 15464；对照：第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB ／ 第四 861 MB ／ 第五 无书面记录 ／ 第六 1.2 GB ／ 第七 40 MB）⇒ 40 MB–1.2 GB 全范围都出现过 ⇒ 与内存水平无关；**`--inspect` 未带**（这次是 `npm run dev` 起的、**不是 `npm run dev:inspect`**）⇒ attach 不可行、**现场仍未抓到**（八次复现八次没带）；**QuickEdit 第八次排除**（用户口径）；终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设；**口径声明：本 agent 会话 env、不是卡死进程取证**，同第三 / 四 / 六 / 七次）；**文字是否灰 = 未记录**；**用户判断（2026-12-27，照录、非结论）**：八次复现几乎都是「`edit_file` 的审批框被 diff 填满、没有 `[y]` 那行」⇒「不是随机『按键无响应』，是 **plain 渲染不折叠大 diff 导致审批框被顶出视野**」⇒ 建议 **C ② 叉（plain 渲染大 diff 折叠）提到 A1 之前**（A1 的 i18n 迁移会频繁触发 `edit_file` 大 diff，先修 C ② 叉再继续 A1）；**下次复现请用 `npm run dev:inspect` 起**（`--inspect` 已加） ／ **C ② 叉已落地（2026-12-27，`7b65749`，可读性修改；不改变挂起状态）**：plain 卡大 detail 折叠（≤ `COLLAPSED_DIFF_LINES` = 12 行）+ plain 认 `fullDiff`（`[v]` 展开前 500 行 / `diffTruncated`）⇒ 850 行 diff 的初始帧从 **859 行 / 86 546 字符 / 37.22ms** 降到 **19 行 / 1 694 字符 / 8.63ms**（只是可读性修改，**不是 #11 的修复**；按键可达性不由此验证） | ⏸ **挂起（第八次真机复现已回填（2026-12-27）；QuickEdit 八次均排除；`--inspect` 八次都没带（第八次是 `npm run dev` 起的）⇒ 现场仍未抓到（取证步骤已就绪 = `npm run dev:inspect` + `node scripts/inspect-attach.mjs`，端口 9229 实测稳定）；用户 2026-12-27 判断方向 = plain 不折叠大 diff（**照录、非结论、未证实**）；**用户裁决（2026-12-27）：C ② 叉（M2）提到 A1 之前 —— 先做 M2 再继续 A1**；第七次两条读数仍有效（内存 40 MB ⇒「任何内存水平都可能卡死」／「滚动条滚不动」⇒ 整个 UI 冻结）；渲染层内存泄漏两条静态读数未证实；不按 QuickEdit 假设改代码；修法未定）** |
| **12** | **Ctrl+C / `exitOnCtrlC` / `SessionPicker` 语义**（上一轮 2026-12-19 23:31 会话（`20261219-233158-565`）的执行总结提出，**看板本轮（2026-12-20）首次落盘**；用户当时裁决「先收尾 #9，Ctrl+C 那件事先挂起」；属**行为变更**，不是纯 bugfix） | ✅ **已裁决（2026-12-21）** —— 三个裁决点**全选 A**：① 生产 `render()` 关 `exitOnCtrlC`（连带 `PromptInput` 的 `key.ctrl` 守卫）② 空闲 Ctrl+C 退出码 **130** ③ `SessionPicker` 的 Ctrl+C = **取消**（`onCancel()`） | **事实（上一轮读数；本轮复核：`src/cli/chat.tsx:243` 与 `:375` 的 `render(...)` 都不传第二参 ⇒ `node_modules/ink/build/render.js` 默认 `exitOnCtrlC: true`；`node_modules/ink-testing-library/build/index.js` 硬编码 `exitOnCtrlC: false`）**：`src/ui/App.tsx` 四处 Ctrl+C 处理里 **三处真机不可达** —— ① `:2073`（plan-approval 相位 Ctrl+C = 拒绝计划，不退出）→ 真机 = 退出整个会话；② `:2086`（approval 相位 Ctrl+C = 拒绝该操作，fail-closed，不退出）→ 真机 = 退出整个会话；③ `:2101-2106`（流式中 Ctrl+C = 中断生成并保留内容；空闲 Ctrl+C = 写交接单后退出）→ 真机 = 一律直接退出、未走 `abort()`；④ `:2116-2123`（Esc 分支）**可达**（Ink 不截 Esc）⇒ `n` / `Esc` 是安全的，`Ctrl+C` 不是。**根因**：`ink/build/components/App.js:151` `if (input === '\x03' && exitOnCtrlC) { handleExit(); return; }` 在 `emit('input')` 之前 return ⇒ `useInput` 永远看不到 Ctrl+C；raw mode 下 `\x03` 是字节不是信号 ⇒ `process.on('SIGINT')` 的 130 兜底也不触发；`handleAppExit` 只 unmount 不 `process.exit` ⇒ **退出码 0**（`concertoai chat && …` 会把 Ctrl+C 退出当成功）。**连带两处**：`PromptInput.tsx:75` 的 `useInput` 不判 `key.ctrl` ⇒ 若改 `exitOnCtrlC: false`，`input = 'c'` 会被当字符塞进输入框（必须连带改）；`SessionPicker.tsx:28` 用 `_input` 不判字符 ⇒ Ctrl+C 变「无反应」，`onCancel` 不调、promise 永不 settle（`chat.tsx:375` 的 render 同样不传第二参）。**假绿口子**：`ink-testing-library` 硬编码 `exitOnCtrlC: false`（与生产默认相反）⇒ `tests/ui/app.test.tsx:417` / `:341` 测的是真机不可达的分支（与 `2026-11-15-源码护栏钉住了死代码.md` 同族、更隐蔽）。**待用户裁决两点**：① 是否按方案修（含空闲 Ctrl+C 退出码要不要写 130）；② `SessionPicker` 的 Ctrl+C 是「取消」还是「退出」。方案原文 = 上一轮会话 20261219-233158-565 的执行总结（「从专业角度看…」，未落盘文档）。**2026-12-21 裁决落点（闸门 A · 全选 A）**：① `chat.tsx:243` / `:375` 两处 `render(...)` 加 `{ exitOnCtrlC: false }` + `PromptInput.tsx:75` 的 `key.ctrl` 守卫；② `App.tsx:2105-2106` 的空闲支改 `process.exit(130)`（`key.escape` 支**不动**，仍 `exit()` 退出码 0）；③ `SessionPicker.tsx:28` 认 `input === 'c' && key.ctrl` ⇒ `onCancel()`；另有「取消路径体面化」（任务书 §0.1-8：先实测 Esc 取消今天的屏幕输出，是堆栈就在 T1.2 内一并修） | ✅ **已完成（2026-12-21，改码 `58bf613` + 护栏与否定面 `76fc6b1`）** |
| **13** | **流式半途 Ctrl+C 打断不了 `reader.read()`：`fetchWithTimeout` 在**拿到响应头**就把外部 `abort` 监听摘掉**（v5.8 M1 T1.3 真 PTY 场景 B 暴露；既有「流中中断」用例假绿 —— mock 流自己 `controller.error`） | ✅ **已随 T1.3 落地**（不单独立项 —— 本条是 #12 裁决点 2「流式中 Ctrl+C = 中断生成并保留内容」落地的必要修补；用户 2026-12-21 19:xx「继续」授权执行 T1.3） | `fetchWithTimeout` 返回 `{ response, release }`，`onAbort` 的摘除挪到 `release()`（整条流读完之后）；新增「挂住的流」否定面用例（不 enqueue / 不 close / 不 error，只有 abort 穿透才可能结束）；变异探针 M4 精确红 ⇒ 还原 sha 一致 | ✅ **已完成（2026-12-21，`76fc6b1`）** —— 真 PTY 场景 B `B_VERDICT=PASS`；踩坑记录 [`2026-12-21-流式中断的abort监听在拿到响应头就被摘掉.md`](../09-踩坑记录/2026-12-21-流式中断的abort监听在拿到响应头就被摘掉.md)；执行日志 §二十二 |

**候选 #11 取证读数（2026-12-20，只读探针 + 真 PTY；`src/` `tests/` 零改动；三件事按用户裁决只取证、**未选修复取向**）**：探针 `.tmp-c611-observe.mjs`（①② 时间线）／`.tmp-c611-preload.mjs`（preload 影子计数）／`.tmp-c611-pty.mjs`（真 PTY 五场景）／`.tmp-c611-stack.mjs`（订阅者归属）；读数落盘 `.tmp-c611-order.log` ／ `.tmp-c611-rawmode.log` ／ `.tmp-c611-pty.log` ／ `.tmp-c611-stack.log`。**① 注册顺序（`SUBSCRIBERS_OK`）**：Ink `internal_eventEmitter` 上的 `'input'` 订阅者 = **3**，建立后一直不变 —— 2 个来自 `useInput`（`ink/build/hooks/use-input.js:119` ← `src/ui/App.tsx:2065` 顶层按键分发 + `src/ui/PromptInput.tsx:75`；`<PromptInput active={…}>` 在 `App.tsx:2269` 常驻渲染、其 `useInput` 不传 `isActive` ⇒ hook 一直挂着）+ 1 个 Ink 内部 tab 导航（`ink/build/components/App.js:380`）。时间线读数：起始 **3** ／ 审批框弹出时 **3** ／ 写 `y` 时 **3** ／ 模型收尾时 **3**，**退出前退订 0 次**；`y` 确实到达 `stdin.read`（`stdin.read -> "y"`）。**② refcount（`REFCOUNT_OK`）**：`stdin.ref()` → `stdin.setRawMode(true)`（**全程仅 1 次**）→ `addListener('readable')`；审批框段 `shadow=1 / readable=1 / isRaw=true`（写 `y` 段、收尾段同）；**退出前 0 次 `setRawMode(false)`、0 次摘 readable 监听**；直到 Ctrl+C 才 `setRawMode(false)`（shadow→0）→ `unref()` → `removeListener('readable')` → `emitter.off('input')`×3 → exit 0。**③ 真 PTY 复验（`PTY_OK`；Windows / node-pty→ConPTY；`dist/cli/index.js chat` + mock SSE 零网络 + 临时 HOME）**：5 个场景全过 —— A 基线 `y`（批准→第二回复）／B `v`（展开 diff）·`?`（说明）·`n`（拒绝→仍走完一轮）／C 审批框里 Ctrl+C（**退出进程、exitCode=0** —— 与候选 #12 一致：真机可达的是 Ink `exitOnCtrlC` 那条路）／D 连批 5 次 `y`（5 次都生效）／E 审批框里 Esc（= 拒绝、不退出）。**「审批框出现但按键全无响应」在 5 个场景里一次都没复现**。**定性**：登记时列的三条机理假设（useInput 订阅者竞争 ／ raw mode refcount 归零 ／ readable listener 被摘）在正常路径下**读数全健康、均不成立** ⇒ 真机那次卡死是**某个条件的产物**、不在常态链路里。**尚未取证的候选条件（下一轮先验这个，修法仍未定）**：**A. Windows 控制台「快速编辑 / 选择」态（QuickEdit）** —— 在 conhost 里点击终端窗口 / 拖选文本 ⇒ 控制台进入选择态，**所有按键（含 Ctrl+C）被控制台截走、屏幕冻结**，表现正是「审批框还停在屏上、按什么都没反应、只能强杀」；node-pty/ConPTY 探针**无法**复现 conhost 的 QuickEdit 输入态；判据 = 下次卡死时看终端是否在「选择」态（按 Esc 退出选择）、或先在终端里按 Enter 有无回显。**B.** 事件循环被同步阻塞：`/review --fix` 的 `runVerify` 有两处 `execSync('npm run lint' / 'npm run typecheck', { timeout: 60_000 })`（`src/ui/App.tsx:1479-1480`）—— 但那是 slash 命令路径，**不是 shell 审批路径** ⇒ 与这次不符。**C.** Ink 树已卸载而进程仍活着（屏幕停在最后一帧）—— 若如此，cooked 模式下 Ctrl+C 会触发 SIGINT（`App.tsx:533-542` 的兜底 / 默认终止），与「Ctrl+C 也没反应」不符。**证据缺口（如实记）**：卡死那一次的会话 JSONL 不在 `~/.concertoai/sessions/`（只有 `20261220-212231-035` 与 `20261220-230100-587` 两份）；`~/.concertoai/crash.log` 最后写入仍是 2026-12-17（**没有崩溃记录**）。原文：执行日志 §十七。

**候选 #11 复现时确认清单（2026-12-21 用户裁决：**先挂着等真机复现，不按 QuickEdit 假设改代码** —— 清单是「复现那一刻该看什么」，不是修复方案）**：QuickEdit 假设**目前看最合理但未证实**（症状吻合、程序侧读数全健康、探针复现不了）。下次再出现「审批框在屏上、按什么都没反应、只能强杀」时，**先看这几条再动手（不要急着 Ctrl+C / 杀进程）**：

1. **标题栏有没有「选择」字样** —— Windows conhost（cmd / PowerShell 窗口）进入选择态时标题栏前缀是 `选择 `（英文 `Select `）。有 ⇒ 直接指向 QuickEdit 选择态。
2. **屏幕上是否有被高亮选中的区域**（拖选出的反白块）。有 ⇒ 同上。
3. **按一下 `Esc`（或右键 / 点一下窗口空白处）退出选择态，再按 `y` / `n` 看是否立刻恢复** —— 恢复 ⇒ 证实选择态；仍无反应 ⇒ 选择态被排除，回来重开机理调查。
4. **记录终端类型**：Windows Terminal（新版标签页）／ conhost（cmd / PowerShell 窗口）／ VS Code 集成终端 —— 三者 QuickEdit 行为不同。
5. **先别急着杀进程**：若上面 1/2 成立，退出选择态后会话可能直接恢复；杀之前记一下时间点与最后屏幕（截图优先）。

**注意（区分两种「选择」）**：若只是「鼠标划过 / 点了一下」而标题栏**没有**「选择」字样，那不是 QuickEdit —— 别按这条结案。另外 QuickEdit 选择态**也会截走 Ctrl+C**（所以「Ctrl+C 也没反应」与该假设一致，**不是**排除理由）。

**候选 #11 第二次真机复现（2026-12-21，用户读数回填；只登记、未开工；`src/` `tests/` 零改动）**：**现象** —— 审批框停在屏上、按键无响应（与第一次同）；本次屏上最后显示 `edit_file docs/03-开发计划与任务/TASKS.md` + JSON diff，**没有 `[y] 批准` 那一行**（第一次的审批对象是一条 `run_command` `node .tmp-c610-ci-read.mjs …`）；工作区干净（`git status` 无改动 —— 审批框没被批准，diff 没落盘，与现象一致）。**确认清单逐条（对照 2026-12-21「候选 #11 复现时确认清单」5 条）**：① 标题栏有没有「选择」字样 → **无**（否）；② 屏幕是否被高亮选中 → **无**（否）；③ 按 Esc 退出选择态后再按 `y` / `n` 是否恢复 → **Esc 无效**（否）；⇒ **QuickEdit 选择态被排除**（清单 ①②③ 三条同时不成立）。④ 终端类型 → **维持「未提供」**（用户 2026-12-21 裁决：卡死那次记不清了；**不用本会话的 env 推断** —— 上一版那条「本会话 agent 进程 env 读数」只属于本会话、已从证据里删去、不再作疑似（撤回原文见执行日志 §十八 补记）；三候选 Windows Terminal / conhost / VS Code 集成终端，留着等将来有现场再补）。⑤ 先别急着杀进程 → 已强杀（PID 30836 已不在）⇒ 无进程快照。**读数**：内存 **1.1 GB**（PID 30836；第一次卡死那次 **332 MB** ⇒ 本次约 3.3×）；**终端文字都是灰的**（原文照录）；末屏 = `edit_file docs/03-开发计划与任务/TASKS.md` + JSON diff（无按键提示行）。**新线索（机理方向待查，不是结论）**：**A. 审批框被大段 diff 淹没** —— 本次审批对象是 `edit_file` 改 `TASKS.md`（本轮开工时读数 **2028 行**），屏上是大段 diff、且**按键提示行（`[y] 批准` 那一行）没有出现**；「大 diff 是否绕过折叠/截断、或用超长行把卡片 / 提示行挤掉」**待查**（**静态定位，只作定位、不作结论**：`src/ui/approval-text.ts:112-116` 默认折叠 ≤ 12 行 `COLLAPSED_DIFF_LINES` / `[v]` 展开 ≤ 500 行 `MAX_FULL_DIFF_LINES`；`:450-458` 按键行注释写「**不截断**：安全相关按键必须完整可读」；`:343-347` diff 行按宽度截断；`src/tools/edit.ts:205` `detail = plan.diff`）。**B. 内存暴涨** —— 1.1 GB vs 上次 332 MB ⇒ 是否存在渲染 / 重渲染 / 大字符串处理的内存放大**待查**（本轮无进程、无堆快照，无法归因）。**C. 文字灰** —— 「终端文字都是灰的」原文照录；是终端配色 / ANSI 颜色丢失 / `dimColor` 渲染 / 屏幕残留，**待查**。**证据缺口（如实记）**：**0 字节会话 JSONL 已查实（2026-12-21 03:4x）—— 不是卡死那次**：`~/.concertoai/sessions/20261221-024650-646.jsonl` 第 1 行 = 用户本轮「#11 第二次真机复现读数」那条消息、本轮 03:28:08 已涨到 563 KB ／ 167 行 ⇒ 它是**本 agent 会话自己的会话文件**（02:46:50 建文件时确实 0 字节 ⇒ 上一版读到的是本会话的中途快照）⇒ **与卡死无关**，不能用它说明「卡死在建文件之后、写第一条消息之前」（这条线索作废）；卡死那次的会话 JSONL 仍不在 `~/.concertoai/sessions/`；`~/.concertoai/crash.log` 最后写入仍为 2026-12-17T05:06:43Z（无新崩溃记录）；终端类型未填；已强杀 ⇒ 无进程快照。**定性**：QuickEdit 假设**已被本次复现排除**（不再是「目前看最合理」）；2026-12-20 三条登记机理假设（useInput 竞争 / refcount 归零 / readable listener 被摘）此前读数已证否 ⇒ **目前没有一条成立的机理假设**；新线索三条（**审批框被大段 diff 淹没 / 内存暴涨 / 文字灰**）**是待查方向、不是结论**。**下一步（用户 2026-12-21 裁决）**：**不做 A 的静态排查**（同一条消息里先写「先做 A 的静态排查、不要等第三次复现」、随后改为「先不做 A 的静态排查」⇒ 按后一句）；**等第三次复现时抓现场** —— 进程还活着时抓 `process._getActiveHandles()` 或堆快照（比事后推断更有价值）；CI 读数不用补（docs-only）；不按线索直接改代码。

**候选 #11 第三次真机复现（2026-12-21 05:3x，用户读数回填；只登记、不改代码；`src/` `tests/` 零改动）**：**现象** —— **审批框在、输入框在，但按键无响应**（与第一、二次同）。**确认清单逐条（对照 2026-12-21 清单 5 条）**：① 标题栏有没有「选择」字样 → **无**（否）；② 屏幕是否被高亮选中 → **无**（否）；⇒ **QuickEdit 选择态第三次被排除**（三次复现三次全否）；③ 按 Esc 退出选择态后再按 `y` / `n` 是否恢复 → **本次未记录**；④ 终端类型 → **VS Code 集成终端**（用户「（你填）」⇒ 取证 = 本会话进程 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COMSPEC=cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设；**口径声明**：这是本 agent 会话的 env、**不是**卡死进程现场取证（PID 31912 已不在）；与 2026-12-21 03:4x「撤掉本会话 env 推断」的差别 = **本轮用户明确点名「（你填）」**，照录并标口径）；⑤ 先别急着杀进程 → PID 31912 已不在（`tasklist /FI "PID eq 31912"` = 无任务）⇒ 无进程快照。**读数**：内存 **682 MB**（PID 31912；对照：第一次 332 MB ／ 第二次 1.1 GB）；`process._debugProcess` attach 不上（**没带 `--inspect`** ⇒ 抓不到 `process._getActiveHandles()` / 堆快照）；**本次未记录项（用户未提供 ⇒ 记「未记录」，不当成「否」）**：审批框的 `[y]` 那行在不在、diff 是折叠还是展开、终端文字是不是灰的。**证据缺口（如实记）**：`~/.concertoai/crash.log` 最后写入仍为 2026-12-17T05:06:43Z（无新崩溃记录）；`~/.concertoai/sessions/` 最新 = `20261221-052724-438`（0 字节，本 agent 会话）／ `20261221-040732-380`（上一轮 agent 会话），**无第三次复现那次的会话 JSONL**（同前两次）。**定性**：QuickEdit 三次排除；三条登记机理假设此前已读数证否；第二次三条新线索（大段 diff 淹没 ／ 内存暴涨 ／ 文字灰）本次**均未记到可判读数**；**目前仍无一条成立的机理假设**。**下一步（用户 2026-12-21 05:3x 裁决）**：**只把读数补进 #11、不继续做 T1.3**；下次复现要先带 `--inspect`（或先确认启动参数再 `process._debugProcess`）—— 本次 attach 失败原因就是没带 `--inspect`，现场抓不到。

**候选 #11 第四次真机复现（2026-12-21 21:3x，用户读数回填；只登记、不改代码；`src/` `tests/` 零改动）**：**现象** —— 审批对象 = `edit_file docs/execution-log-20261219-0140.md` + JSON diff；**没有 `[y]` 那行、没有输入框**（用户原文：「与第二次形态一致：审批框被 diff 淹没」）。**确认清单逐条（对照 2026-12-21 清单 5 条）**：① 标题栏有没有「选择」字样 → **无**（否）；② 屏幕是否被高亮选中 → **无**（否）；⇒ **QuickEdit 选择态第四次被排除**（四次复现四次全否）；③ 按 Esc 退出选择态后再按 `y` / `n` 是否恢复 → **本次未记录**；④ 终端类型 → **VS Code 集成终端**（用户「（你填）」⇒ 取证 = 本会话进程 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COMSPEC=C:\WINDOWS\system32\cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设；**口径声明**：这是本 agent 会话的 env、**不是**卡死进程现场取证 —— 与第三次同一口径）；⑤ 先别急着杀进程 → PID 5500 已不在（`tasklist /FI "PID eq 5500"` = 无任务）⇒ 无进程快照。**读数**：内存 **861 MB**（PID 5500；对照：第一次 332 MB ／ 第二次 1.1 GB ／ 第三次 682 MB）；**`--inspect` 未带**（用户原话：「命令行是 tsx preflight ...，没有 --inspect」）⇒ `process._debugProcess` attach 不可行、现场未抓到（无 handle / heap 快照）；**未记录项（用户未提供 ⇒ 记「未记录」，不当成「否」）**：终端文字是不是灰的。**证据缺口（如实记）**：`~/.concertoai/crash.log` 最后写入仍 2026-12-17T05:06:43Z（无新崩溃记录）；`~/.concertoai/sessions/` 最新 = `20261221-212005-759.jsonl`（0 字节，本 agent 会话）／ `20261221-052724-438.jsonl`（上一轮 agent 会话），**无第四次复现那次的会话 JSONL**（同前三次）。**定性**：QuickEdit 四次排除；三条登记机理假设（useInput 竞争 / refcount 归零 / readable listener 被摘）此前已读数证否；第二次三条新线索（大段 diff 淹没 ／ 内存暴涨 ／ 文字灰）中 **「审批框被大段 diff 淹没（没有 `[y]` 行、没有输入框）」第四次复现到**（与第二次同形态），另两条本次未记到可判读数；**目前仍无一条成立的机理假设**。**下一步**：仍等真机复现时抓现场（进程还活着时先确认启动参数带 `--inspect` 或能 attach）；B 叉静态排查 T2.1 读数见执行日志 §二十四（只读；结论 = 无同步重活）。

**候选 #11 第六次真机复现（2026-12-27 04:3x，用户读数回填；只登记、不改代码；`src/` `tests/` 零改动）+ 渲染层内存泄漏两条静态排查（只读 + 探针）**：**编号口径（如实记）** —— 用户称「第六次」；盘上此前只落盘到「第四次」，**第五次没有书面记录**（不重编号、不补造读数）。**现象与读数** —— 屏幕停在 `edit_file` + diff、**没有 `[y]` 那行**（与第二、四次同形态：审批框被 diff 淹没）；内存 **1.2 GB**（PID 12452；对照：第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB ／ 第四 861 MB）；`--inspect` **未带** ⇒ `process._debugProcess` attach 不可行、现场未抓到。**确认清单** —— ① 标题栏「选择」字样 / ② 屏幕高亮：**无**（用户口径「QuickEdit 第六次排除」；③ Esc 恢复未单记）；④ 终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话进程 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COMSPEC=C:\WINDOWS\system32\cmd.exe`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设、`SHELL` 未设；**口径声明：本 agent 会话 env、不是卡死进程取证**，同第三 / 四次）；⑤ 文字是否灰 = **未记录**（用户未提供、无法从环境推断 ⇒ 记「未记录」、不当成「否」）；⑥ 先别急着杀进程 → PID 12452 状态未记（无进程快照）。**下一步准备（已落地）**：`package.json` 新增 `"dev:inspect": "tsx --inspect src/cli/index.ts"`（**不改运行时行为**；实跑 `npm run dev:inspect -- --version` ⇒ `Debugger listening on ws://127.0.0.1:9229/…` + `5.7.0`）。**渲染层内存泄漏 · 静态排查一（NODE_ENV / React dev reconciler 的 `performance.measure()` 累积）**：`npm run env` 输出 130 行、`^NODE_ENV=` **0 条**（正例对照：`set NODE_ENV=production` 后同命令读到 1 条 ⇒ 探针通电）；本机 `C:\Users\mmc\.npmrc` 无 NODE_ENV 相关项、项目无 `.npmrc`；`src/` 搜 `NODE_ENV` **0 处** ⇒ 连 `node dist/cli/index.js` 的线上包也是 unset；`react` 19.2.8 与 `react-reconciler` 0.33.0 入口都是 `process.env.NODE_ENV === 'production'` **精确比较** ⇒ 走 **development** 版；dev 版 reconciler 有 **13 处 `performance.measure`**、production 版 **0 处**（`findstr` 实测）；dev 版 `supportsUserTiming = typeof console.timeStamp === 'function' && typeof performance.measure === 'function'` —— Node **v22.23.2** 两者都是 function ⇒ true；`createFiberRoot` 的 HostRoot fiber `mode = 1 | 2`（ProfileMode 位**恒置**）⇒ `logComponentRender` / `logComponentTrigger` 的 `(mode & 2)` 闸门对每个渲染过的组件放行；**探针实测**（`.tmp-c611-perf-probe.tsx`，`node --expose-gc --import tsx`，5 组件树 + Ink 内部 `Text` / `InternalApp` / `InternalErrorBoundary`）：400 次重渲染（401 帧）⇒ measure 条目 0 → **3602**（top：`​Leaf` 800 / `​Text` 800 / `Update` 401 / `​InternalApp` 400 / `​InternalErrorBoundary` 400 / `​Root` 400 / `​Mid` 400 / `Mount` 1）、堆 16.9 → 21.5 MB（**+4.7**）；4000 次 ⇒ **36002 条**、堆 16.7 → 49.8 MB（**+33.1**，线性、≈963–1355 B/条含其它增量）；**否定面**：`cmd /c "set NODE_ENV=production&& node …"`（200 次）⇒ **0 条**（**踩了一下、如实记**：`set NODE_ENV=production && node …` 在 cmd 下值带尾空格 `"production "` ⇒ `=== 'production'` 不成立、仍走 dev 版、实测照样 3603 条 ⇒ 对照必须写成 `production&&` 无空格）；**Node 全局 buffer 无上限**：1 200 000 条实测 `count=1200000`、堆 123.5 MB / RSS 195.3 MB、257 ms，**1 000 001 条时打 `MaxPerformanceEntryBufferExceededWarning: Possible perf_hooks memory leak detected. 1000001 measure entries added to the global performance entry buffer. Use performance.clearMeasures to clear the buffer.`**（**不丢弃旧条目**）；`performance.clearMeasures()` 能清（清后 0 条），但 `src/` 里 `clearMeasures` / `performance.measure` / `getEntriesByType` 命中 **0**。**渲染层内存泄漏 · 静态排查二（Ink 7.1.1 的模块级文本缓存，上游 #986 未含）**：`node_modules/ink/package.json` = **7.1.1**；`npm view ink versions` 尾 = `7.1.0, 7.1.1, 8.0.0`（latest = **8.0.0**）；`npm view ink@8.0.0 dependencies` 含 **`quick-lru ^7.3.0`**，7.1.1 依赖表**无**、`node_modules/quick-lru` 不存在 ⇒ 上游 #986（quick-lru maxSize 4096）**不在 7.1.1**；三处缓存点逐处读源：`ink/build/measure-text.js:2` 模块级 `const cache = new Map()`（key = 原文整串）、`ink/build/wrap-text.js:3` 模块级 `const cache = {}`（key = `text + String(maxWidth) + String(wrapType)`，**整串拼进 key**，value = 折行后的串 ⇒ 每个唯一串 ≈ 2× 文本字节）、`ink/build/output.js:4` 的 `OutputCaches`（`styledChars` / `widths` / `blockWidths`）—— **`renderer.js:22` 每帧 `new Output(...)` ⇒ 随帧消亡、不在累积面**；**探针实测**（`.tmp-c611-inkcache-probe.mjs`，`node --expose-gc`，直接调 `wrapText` / `measureText` 单独归因）：同串 ×5000 ⇒ 4.5 → 4.6 MB（**+0.0** = 命中缓存的正例自证）；唯一串 ×500（30 行 diff ≈2.4 KB）⇒ **+2.2 MB**；唯一串 ×200（850 行 diff ≈68 KB）⇒ 6.8 → 30.7 MB（**+23.8 ≈ 119 KB/条**）；`measureText` 唯一串 ×20000（80 B）⇒ **+4.1 MB**（≈205 B/条）；再灌一轮 ×500 ⇒ **再 +2.2 MB**（线性、无上限）。**定性**：两条都是「**渲染层内存泄漏**」的可测静态证据（都无界、程序都不清理 / 无法清理），**但都未证实是 #11 那 1.2 GB 的成因**（量级推算：按 perf buffer ≈1 KB/条要 ~1.2M 条 ⇒ 会先跨过 1e6 那条 Warning；六次复现都没记到这条 Warning ⇒ 该方向**被削弱但未排除**）；QuickEdit 六次排除；三条旧机理假设读数已证否 ⇒ **仍无「已成立」的机理假设，新增两个候选方向**。**下一步（第七次复现时抓现场）**：用 `npm run dev:inspect` 起，复现时 attach 后读 `performance.getEntriesByType('measure').length` 与 `process.memoryUsage()`，并看 stderr 有没有 `MaxPerformanceEntryBufferExceededWarning`（有 = perf buffer 方向被证实；无 = 被削弱）。**探针不能测**：按键可达性（#11 本体）—— 这里只量内存 / 缓存行为。**探针原文读数**：执行日志 `docs/execution-log-20261227-0445.md`。

**候选 #11 第七次真机复现（2026-12-27 18:5x，用户读数回填；只登记、不改代码；`src/` `tests/` 零改动）**：**现象** —— 屏幕被 `edit_file scripts/inspect-attach.mjs` 的 diff 填满、**没有 `[y]` 那行**、**没有输入框**（与第二 / 四 / 六次同形态：审批框被 diff 淹没）；**内存 40 MB**（PID 14584；对照：第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB ／ 第四 861 MB ／ 第五 无书面记录 ／ 第六 1.2 GB）⇒ **修正「内存涨到 1 GB 才卡死」的推断：「任何内存水平都可能卡死」**（内存跑到 1.1 GB 可能只是「卡死前已经跑了很多次渲染」的结果、不是前提）；**「滚动条滚不动」= 新读数**（**整个 UI 冻结**，不只是按键无响应）；`--inspect` **未带** ⇒ attach 不可行、**现场仍未抓到**（第七次的取证步骤 05:15 已文档化、[`scripts/inspect-attach.mjs`](../../scripts/inspect-attach.mjs) 已落盘，这次没用上）；**确认清单** —— QuickEdit **第七次排除**（用户口径）；④ 终端类型 = **VS Code 集成终端**（用户「（你填）」⇒ 本会话进程 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设；**口径声明：本 agent 会话 env、不是卡死进程取证**，同第三 / 四 / 六次）；⑤ **文字是否灰 = 未记录**（用户未提供、无法从环境推断 ⇒ 记「未记录」、不当成「否」）；⑥ 先别急着杀进程 → PID 14584 状态未记（无进程快照）。**对推断的两条修正（本轮唯一产出）**：**「内存涨到 1 GB 才卡死」作废**（第七次 40 MB 就卡死）；**「按键无响应但界面还在」也作废**（滚动条滚不动 ⇒ 整个 UI 冻结）。

**候选 #11 第八次真机复现（2026-12-27 21:0x，用户读数回填；只登记、不改代码；`src/` `tests/` 零改动）**：**现象** —— 审批对象 `edit_file src/cli/slash/agent.ts`；**审批框被 diff 填满、没有 `[y]` 那行、没有输入框**（与第二 / 四 / 六 / 七次同形态）；**内存 850 MB**（PID 15464；对照：第一 332 MB ／ 第二 1.1 GB ／ 第三 682 MB ／ 第四 861 MB ／ 第五 无书面记录 ／ 第六 1.2 GB ／ 第七 40 MB）⇒ 40 MB–1.2 GB 全范围出现过 ⇒ 与内存水平无关；**`--inspect` 未带**（**这次是 `npm run dev` 起的、不是 `npm run dev:inspect`**）⇒ attach 不可行、**现场仍未抓到**（**八次复现八次没带 `--inspect`**）；**QuickEdit 第八次排除**（用户口径）；④ **终端类型 = VS Code 集成终端**（用户「（你填）」⇒ 本会话进程 env 读数：`TERM_PROGRAM=vscode` / `TERM_PROGRAM_VERSION=1.144.1`、`SESSIONNAME=Console`、`COLORTERM=truecolor`、`WT_SESSION` 未设、`TERM` 未设；**口径声明：本 agent 会话 env、不是卡死进程取证**，同第三 / 四 / 六 / 七次）；⑤ **文字是否灰 = 未记录**（用户未提供 ⇒ 记「未记录」、不当成「否」）；⑥ 先别急着杀进程 → PID 15464 状态未记（无进程快照）。**用户判断 + 裁决（2026-12-27，照录）**：八次复现几乎都是「`edit_file` 的审批框被 diff 填满、没有 `[y]` 那行」⇒「不是随机『按键无响应』，是 **plain 渲染不折叠大 diff 导致审批框被顶出视野**」⇒ **建议 / 裁决：把 C ② 叉（plain 渲染大 diff 折叠）的优先级提到 A1 之前 —— 先修 C ② 叉再继续 A1**（理由：A1 的 i18n 迁移会频繁触发 `edit_file` 大 diff）；**提醒**：下次复现请用 `npm run dev:inspect` 起（`--inspect` 已加），这样 attach 能抓现场。**口径**：上述「plain 不折叠大 diff ⇒ 审批框被顶出视野」是**用户判断方向（照录）**，不是本仓已证实的根因；**#11 状态格维持 `⏸ 挂起`**（C ② 叉仍是可读性修改，**不宣称修好 #11**）。原文：执行日志 `docs/execution-log-20261227-2100.md`。

**CI 读数 · run 50140198849（`ef24eee`，2026-12-18 03:37 推送）—— 候选 #3 的 flake 第二次出现（未修，等重跑）**：三平台 verify 中 **ubuntu ✅ / macOS ✅ / windows ❌**；windows 只红 1 条 = `tests/ui/observability-panel.test.tsx:115` ⇒ `AssertionError: expected 252.1183000000001 to be less than 250`（3 次取最小仍 252.118ms，超 2.118ms；annotation 原文）。**与 `ef24eee` 无关**：`git diff --name-only 52e7f54..ef24eee` = 14 个文件、全是 `.md`（docs-only）；本机单跑该文件 **4/4 passed（186ms）**。**处置（用户 2026-12-18 裁决）**：先重跑 —— `gh run rerun 50140198849 --failed`；**本机 `gh` 未认证**（`gh auth status` ⇒ `You are not logged into any GitHub hosts`；`gh` 不在 PATH，二进制在 `C:\Program Files\GitHub CLI\gh.exe`）⇒ 挂起等认证。**判据**：attempt 2 若 windows 转绿 ⇒ flake 实锤、不改；仍红 ⇒ 报方案给用户裁（① 阈值再抬 250 → 400；② 判据改成不依赖绝对毫秒）。**本轮不改测试、不改阈值**。

**候选 #3 复修落地（2026-12-18 12:58，待新 run 读数）—— 绝对毫秒判据下线**：改动只有 `tests/ui/observability-panel.test.tsx`（`src/` 零改动）+ 两份文档；判据 `T50 < T5 × 8`（5 / 50 节点交错 3 轮取最小）+ 5000ms 灾难上限 + 「判据阶梯自证」用例；本机比值 2.17–2.62（5 轮）；三环境 verify **206 文件 / 3046 用例**同数；`check-doc-links` / `check-iteration-log` exit 0。**待观察**：push 后新 run 的三平台读数（判据已不依赖绝对速度）。**另如实记**：`src/ui/ObservabilityPanel.tsx` 头注释仍写「性能基准（§6.1）：50 个节点渲染 < 100ms」（候选 #3 时就已过期）—— 本轮按「只修这一件」不动 `src/`。

**CI 读数 · run 50299720317（`0af2407`，2026-12-18 20:55 推送）**：**windows ✅ success（attempt 1）** / **ubuntu ✅ success** / **macOS ❌ `cancelled`**（GitHub arm64 容量；run 50140198849 之后第 4 次同因）。⇒ **本次要修的那条（windows `observability-panel`）已不再红**：改相对比值后 windows **第一次读数即过**（同一 runner 上 250ms 绝对线曾读到 252.118ms）。macOS 无实机读数（未拿到 runner）。`smoke` 按 workflow 条件 skipped。

**CI 读数 · run 50311829067（`1fb540d`，2026-12-18 14:07 推送；与 `4f92026` 同一次 push）—— 三平台全绿**：**ubuntu ✅ / macOS ✅（attempt 1，这次拿到 runner）/ windows ✅**；三平台 `tests/ui/observability-panel.test.tsx` 5 条全过（整文件耗时 ubuntu 475ms / macOS 1000ms / windows 1608ms）；`smoke` 按 workflow 条件 skipped。⇒ 相对判据在**三平台**各拿一次实测绿（windows 连续两次 attempt 1 绿）；**macOS 的 `cancelled` 是容量**（前 4 次同因），这次拿到 runner 一次过。

**候选 #6 落地 + 发版 5.6.2（2026-12-18 23:40）—— `src/` 头注释对齐现行判据**：① 改动两处 `src/`：`src/ui/ObservabilityPanel.tsx` 第 9 行头注释（旧值「性能基准（§6.1）：50 个节点渲染 < 100ms」→「渲染健壮性冒烟（§6.1，**不是 benchmark**）：判据是相对比值 T50 < T5 × 8（5 节点 vs 50 节点交错 3 轮取最小）+ 5000ms 灾难上限，不设绝对毫秒门槛；见 `tests/ui/observability-panel.test.tsx`」，**只动注释**）+ `src/version.ts` 的 `VERSION = '5.6.2'`。② 发版 5.6.2：`package.json` / `package-lock.json` 两处 / `src/version.ts` / `README.md` 状态行（并回填用例数 3044 → 3046）/ `CHANGELOG.md` 新节 `## [5.6.2] — 2026-12-18`。③ 读数：三环境 verify **206 文件 / 3046 用例**同数（92.92s / 94.84s / 90.70s）；定向 `observability-panel.test.tsx` 5 passed；`doctor` 真机 **10/10**（sha 恒 `128e06136eadf800`，正例自证 `065e10ba7429422a`）；PTY **12/12**（`> 退出原因: interrupted`）+ 首次运行 **7/7**；门 11 变异探针 `5 failed` 且还原 sha 一致 `2fdc2b764b74d086`；`smoke-install`（本地）**6/6**；`npm pack --dry-run` **183 文件** / 1,137,223 B / unpacked 3,784,050 B / 违规 0 / 分组 4·8·171 不变；`npm audit` 0 漏洞；tarball 对 registry 5.6.1 逐文件比 ⇒ 无代码行为改动。④ 文档：报告 [`07.14`](../07.14-手工测试报告-v5.6.2.md) + 原文 [`11/v5.6.2-test-result.md`](../11-手工测试结果/v5.6.2-test-result.md) + 自审 [`REVIEW-v5.6.2`](../08-审查记录/REVIEW-v5.6.2-self-review-2026-12-18.md) + 执行日志 [`execution-log-20261218-2309.md`](../execution-log-20261218-2309.md)。⑤ **已发布（2026-12-18 用户预授权「中途不用问我」）**：发版提交 `37e2c0b` + tag `v5.6.2`（同哈希）已推；`npm publish` ⇒ `+ @concertoai/cli@5.6.2`（`prepublishOnly` 的 verify **206 文件 / 3046 用例**、`Duration 96.43s`、shasum `f4320f92a92c8516bdaddd6240d0ba5cf89a285b` 与 dry-run 一致）；registry 轮询 `[+191s]` 读到 `version=5.6.2` / `dist-tags.latest=5.6.2`、`time.5.6.2 = 2026-12-18T16:30:39.367Z`；线上包真装冒烟 `smoke-install --registry 5.6.2` ⇒ **6/6**。**CI 读数 · run 50337762101（`37e2c0b` 发版提交）与 run 50339751584（`51bf71a` 发布后记）**：两条 run 都是 **ubuntu ✅ / windows ✅（attempt 1）**、**macOS `cancelled`（第 5 次同因：GitHub arm64 容量）**（第二条写成时 macOS 仍 `queued`）；ubuntu 日志实证 `Checked 417 files … No fixes applied.` + `observability-panel.test.tsx (5 tests) 812ms` + **`Test Files 206 passed (206)`**（与本机 206 文件同数）。前一版留档的 run `50315836532`（`20bb66c`）复核同形：ubuntu ✅ / windows ✅ / macOS `cancelled`。

**CI 候选 #7 落地 + 发版 5.6.3（2026-12-19）—— macOS 容量 cancelled 自动补跑**：① 新增 `.github/workflows/macos-rerun.yml`（`workflow_run` / `workflows: ["CI"]` / `types: [completed]`；`if:` 限 `push`→`main`、`conclusion == failure`、`run_attempt == 1`；`permissions: contents: read`；`concurrency` 按 run id 串行；`timeout-minutes: 60`；跑 `node scripts/macos-rerun.mjs --apply --watch --max-reruns 2`，凭据 `secrets.MACOS_RERUN_PAT`）+ `scripts/lib/macos-rerun.mjs`（判据唯一实现）+ `scripts/macos-rerun.d.mts` + `scripts/macos-rerun.mjs`（入口）+ `tests/scripts/macos-rerun.test.ts`（**38 条**）。② 判据三件套：`cancelled` + **`runner_name` 空** + **`steps` 空** ⇒ 容量；**真红（failure / timed_out / startup_failure）永不重跑**；**上限 2 次按 `run_attempt` 节流**（`reranSoFar = run_attempt - 1`）；读数无效（无 verify job / 无 run_attempt）fail-closed 为 `invalid`（exit 3）。③ 读数：定向 `macos-rerun.test.ts` **38 passed**；变异探针 **M1–M6 全按预期红 + 还原 sha 一致**（lib `b31a5459738798e2` / wf `39a53abae477a7bc`）；离线回放 4 个真实 run 判定正确（容量⇒rerun / 真红⇒skip·real-failure / 全绿⇒skip·all-green / attempt3⇒skip·max-attempts）；三环境 verify **207 文件 / 3084 用例**同数；`src/` 只改 `src/version.ts`（`VERSION = '5.6.3'`）。④ 文档：方案 [`16-CI容量补跑-macOS.md`](../16-CI容量补跑-macOS.md)（含 PAT 设置步骤）+ [`REVIEW-v5.6.3`](../08-审查记录/REVIEW-v5.6.3-self-review-2026-12-19.md) + 报告 [`07.15`](../07.15-手工测试报告-v5.6.3.md) + 原文 [`11/v5.6.3-test-result.md`](../11-手工测试结果/v5.6.3-test-result.md) + 执行日志 [`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md)。⑤ **待用户做**：在 GitHub 配 repo secret `MACOS_RERUN_PAT`（本地无法代配；未配时本 job 会红并点名 secret）。

**CI 读数 · run 50353914650（`b983971` 发版提交）= 三平台全绿**（macOS 这次拿到 runner `1000000456`，attempt 1；三平台日志各 `Test Files  207 passed (207)`）**+ run 50355325284（`workflow_run`）= 新 workflow 被触发、job `skipped`**（`conclusion == failure` 不成立 ⇒ `if:` 拦住；**触发链路实测通电**）。仍未验的是 `--apply`（需 PAT + 一次真 failure）。

**CI 邮件读数 · push `785d1e8` 之后那次 run（**run 号未查**，2026-12-19 04:0x 用户来信）—— ubuntu `Failed`（**3 条 annotation**）+ macOS `Cancelled`（容量）+ windows `Succeeded` + smoke `Skipped`**：用户明确「**ubuntu 这次是新的、不是容量**」。**今晚不查**（用户 04:06「明天再继续」）⇒ 本段**只登记**，没跑任何 `gh`；**未查证** = run 号 / 3 条 annotation 原文 / 用例名与断言读数 / `workflow_run` 那一侧这次的判定。**已核实的定位线索**：`785d1e8` 是 **docs-only**（`git show --stat 785d1e8` = 5 文件、`src/` `tests/` `scripts/` 零改动）⇒ 先按 flake 方向查，**但不得预设** —— 候选 #8（`scheduler` 指数退避 `expected 19 >= 20`）只解释得一条、解释不了 3 条。**下一轮开工第一件事 = 取 ubuntu 3 条 annotation 原文**，逐条对「同族 flake 四类」：① 绝对毫秒断言 ② `process.exit` 截断 stdout ③ 路径写法（`/var` vs `/private/var`、`RUNNER~1` vs `runneradmin`）④ env 泄漏（`CI=true` / `CONCERTOAI_AGENT`）；**四类之外 ⇒ 按「新问题」另开候选、不夹带**。执行日志 [`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md) §十二。

**CI 读数 · 2026-12-19 09:40–09:50 开工取证（匿名 REST API）—— 邮件那条 = run `50374248679`；另抓到一条新的：`50378530372` 的 checkout 网络失败**：

- **邮件那条 run = `50374248679`（`b5a697f`，push，attempt 1）= failure**（不是 `785d1e8`：那次 run `50377307002` 是 **三平台全绿**）。ubuntu check-run `155408878021` **annotations = 3** 逐条原文：
  `[0] warning .github:2` Node 20 弃用告警 ／ `[1] failure .github:655` `Process completed with exit code 1.` ／ `[2] failure tests/orchestrator/scheduler.test.ts:365` `AssertionError: expected 19 to be greater than or equal to 20`
  ⇒ **3 条里只有 1 条是真失败**；四类对照 **① 命中**（②③④ 不命中）⇒ **不是新问题 = 候选 #8**。
- **`785d1e8` 的 CI run `50377307002` = success**（ubuntu `155419650232` / windows `155419650319` / macOS `155419649714`（排队 ~5 分钟、runner `1000000488`）/ smoke skipped）⇒ 随之 `workflow_run` `50378623562` job `155424657426` **skipped**（**第 6 次「全绿即拦」**）。
- **新发现 → 候选 #9**：CI run `50378530372`（`12c3814`，docs-only，attempt 1）= **failure** —— ubuntu `155424217644` + windows `155424217138` 的 **`actions/checkout@v4` 失败**（`git` exit 128 + `Failed to connect to github.com port 443 after 38 / 42 / 45 ms`；windows `2313 / 2312 / 2295 ms`），**setup-node / npm ci / `npm run verify` 三步全 skipped**；macOS `155424217726` **success**。⇒ 四类之外、**非测试红**（GitHub 侧网络）。
- `workflow_run` `50378941493`（被 `50378530372` 触发）= job `155425799309` success、CI run 仍 **attempt 1** ⇒ **real-failure 支第 2 次**（**逐字日志取不到**：日志 API 匿名 403）。
- 工具限制（如实记）：**本机 `gh` 仍未登录**（`gh auth status` ⇒ not logged in）⇒ 改走 **匿名 REST API**（`api.github.com`，仓库公开）；**job 日志 API 匿名 403**（`Must have admin rights to Repository.`）⇒ 本轮只取 check-run annotations + jobs/run JSON。
- 原文：[`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md) §十三 · [`11`](../11-手工测试结果/v5.6.3-test-result.md) 探针 18。

**CI 读数 · 候选 #9 落地后 run `50512559618`（`5bdbad7`，2026-12-20 00:42 推送；匿名 REST API）—— 三平台全绿、attempt 1，三平台 Checkout 步骤（内联 git 重试）均第 1 次尝试即过**：

| 平台 | job | 结论 | runner | job 时间 | step 2 `Checkout（git 重试 5 次，退避 10/20/30/40s）` | step 5 `npm run verify` |
|---|---|---|---|---|---|---|
| ubuntu | `155859863998` | ✅ success | `1000000507` | 16:42:05→16:43:39Z | ✅ 16:42:07→16:42:08Z（1s） | ✅ 16:42:20→16:43:36Z |
| windows | `155859863724` | ✅ success | `1000000505` | 16:42:01→16:45:23Z | ✅ 16:42:03→16:42:08Z（5s） | ✅ 16:42:30→16:45:21Z |
| macOS | `155859864051` | ✅ success | `1000000506` | 16:42:37→16:45:08Z | ✅ 16:42:39→16:42:40Z（1s） | ✅ 16:42:51→16:45:02Z |
| smoke | `155860932919` | `skipped`（条件 `if: github.event_name == 'workflow_dispatch'`） | — | — | —（未触发） | — |

- **annotation 逐条**：ubuntu = 1 条 `warning`（Node 20 弃用）；windows = 1 条（同）；macOS = 2 条（同 + `notice`「macOS arm64 容量可能排队」）⇒ **无 `failure`**（与候选 #8 修前 ubuntu 的 `[2] failure … expected 19 >= 20` 对照）。
- 随之 `workflow_run` 补跑 run `50512908639` = `completed/skipped`（job `155860995630` `skipped`；全绿即拦）。
- **读不到的两处**（事前声明、不是失败）：`smoke` 的 checkout 步骤（push 不触发 smoke）；`macos-rerun.yml` 的 checkout 步骤（只在 macOS 容量 `cancelled` 时才跑；其裸 sha 形态由本机真网络探针 D + 结构护栏 W7 覆盖）。
- 如实记：**job 逐字日志匿名 API 403** ⇒ 判读依据 = job/step 结论 + annotation 逐条（**没有日志原文**）。读数落盘 `.tmp-c69-ci-readings.log`；§十五 §8 原文见 [`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md)。

**CI 读数 · 提交 2 的 run `50513592068`（`2aa3426`，docs-only，2026-12-20 00:52Z 推送）= `failure` —— windows 一条 flaky 测试（新登记 CI 候选 #10）**：ubuntu `155863057835` ✅ / macOS `155863057805` ✅ / **windows `155863057411` ❌**（step 2 Checkout ✅；step 5 `npm run verify` ❌）；annotation 3 条：`warning`（Node 20）+ `failure .github:927`（job 通用）+ **`failure tests/ui/approval-integration.test.tsx:257`** `expected ' 你\n 改一下\n ⠙ 第 1 步 · 执行工具: edit_file …' to contain '[v] 完整 diff'`（收到的是**展开态** diff）；`smoke` `skipped`。**与 docs-only 无关**（`git diff --name-only 5bdbad7 2aa3426` = 2 个 `.md`）；本机该文件 5/5 次 `12 passed`、单跑该用例 10/10 次 pass（不复现）；机理：第 255 行固定 `sleep(250)` 等 80ms 节流 flush + React 渲染（`.tmp-c610-probe.mts`：阻塞 300ms 后 `diffFull` 仍 `true`）⇒ **候选 #10（⏳ 待裁决）**。随之 `workflow_run` 补跑 `50513931758` = **success / job `155864105865` success**，但其 step 4 判「真红」⇒ **没重跑**（CI run 仍 attempt 1；real-failure 支第 3 次实测）；**顺带拿到 `macos-rerun.yml` 自己那个 Checkout 步骤（裸 sha 形态）在真 runner 上的首个读数 = step 2 success**。原文 §十五 §9；job 逐字日志匿名 API 403（无日志原文）。

**CI 读数 · 候选 #10 提交 1 的 run `50636946545`（`bd114c1`，push，2026-12-20 14:23Z 推送）= `completed/success` / attempt 1 —— 三平台全绿（含 windows），annotation 无 `failure`**：ubuntu `156248207957` ✅ / macOS `156248208232` ✅ / **windows `156248208329` ✅**（step 5 `npm run verify` 14:23:32→14:26:27Z）；三平台 step 2 `Checkout（git 重试 5 次…）` 均第 1 次尝试即 success（2s ／ 2s ／ 3s）；`smoke` `156249332868` `skipped`（条件）；annotation 逐条：ubuntu 1 条 Node 20 `warning`、windows 1 条（同）、macOS 2 条（同 + 容量 `notice`）⇒ **无 `failure`**（与修前 run `50513592068` 的 `failure tests/ui/approval-integration.test.tsx:257` 对照）；随之 `workflow_run` `50637301109`（CI 容量补跑（macOS））= `skipped`（全绿即拦）。**如实记**：这一次绿**不构成「flake 已消除」的证明**（该 flake 本来就 1 红 2 绿）——证明在结构那一侧（M2a 旧 `sleep(250)` + 尾沿延迟 400ms ⇒ 红 ／ M2b 新两步 waitFor + 同延迟 ⇒ 绿；M1/M1b 单条 waitFor 空转）；真 runner 这次只提供「新写法在 windows 正常路径也绿」的实测点。读数落盘 `.tmp-c610-ci-readings.log`；原文 §十六 §6（[`execution-log-20261219-0140.md`](../execution-log-20261219-0140.md)）。

**CI 读数 · 候选 #10 提交 2 的 run `50638319898`（`cc93bb0`，读数回填，docs-only）= `completed/success` / attempt 1**：macOS `156252506746` ✅ / ubuntu `156252506971` ✅ / **windows `156252507002` ✅**（step 5 `npm run verify` 14:36:27→14:39:09Z）；annotation 无 `failure`（Node 20 warning ×3 + macOS 容量 notice）；`smoke` `skipped`（条件）；`workflow_run` `50638649693` = `skipped`（全绿即拦）。**读数链到此为止（不递归）**：收尾提交自己也会再触发一次 run，若每笔都把读数写进下一笔则链条不终止（#9 轮滚到 `50515014663`）⇒ 本节之后不再追记（要查用匿名 API 看最新 run）。落盘 `.tmp-c610-ci-readings-c2.log`；原文 §十六 §7。

---

## 🆕 候选队列（2026-11-14 用户裁决：**2 → 3 → 4 → 1 → A → C**，每条开工前先 `instruction-state write` 登记）

> 来源：2026-11-14 用户「先报 3 个候选」裁决（`docs/12` §六 状态机）+ 当晚实测新发现（候选 4），
> 以及 2026-11-14 深夜第二次裁决（**A 先做、C 排后、B 裁 b2**）——来源是用户报「刚才不知为何又退出了」的排查。
> **顺序已定，不再重议**：2、3（纯文档、能防复发）→ 4（新发现缺陷）→ 1（N1/N4 主体）→ **A（N4 的命门：测试在改写真实交接单）→ C（T4.1 收尾 + 18 条发布门）**。
> **A 必须排在 C 之前**：`npm run verify` 本身会再覆盖一次真实交接单，不修就跑 verify = **一边验一边毁证据**。
> **B 裁 b2**：空会话写 `exit-log.jsonl` 属新增记录通道、是新功能，不在 v5.3 范围 ⇒ 维持不写，
> 但「打开就退不可追溯」**已写进 `AGENTS.md` §已知边界 B1**（连同 `user-guide` 的「已知边界」小节），不让它悄悄漏掉。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） |
|---|---|---|---|
| **2** | `search_content` 传**单个文件路径**时静默返回 0 命中 | ✅ **已完成（2026-11-14）** | **落地**：① `AGENTS.md` 检索类条款已硬判据化（「检索类硬判据：`search_content` 传单个文件路径必失明」+「同一形状的第三个变体：`findstr` CJK 恒不命中」）；② 踩坑记录 [`2026-11-07-search_content传单文件路径静默零命中.md`](../09-踩坑记录/2026-11-07-search_content传单文件路径静默零命中.md) 追加「第三次复发」+「判据尺子本身失明」两节（含本轮三格实测矩阵：单文件 0 命中 / node 直读 2 命中（850、870）/ 传目录 2 命中）。**顺带修了判据自己**：登记用的 `findstr /c:"单文件路径" AGENTS.md` 实测恒红（GBK 代码页拿 CJK 参数比 UTF-8 文件）⇒ 改成 `node` 直读 + `\uXXXX`（命令行纯 ASCII），并做双向自证（正例 exit 0 / 删词变异 exit 1）。**判据一句话**（保留原口径）：「0 命中」在验过正例之前没有证据力——正例必须与被测样本同域。**原口径（保留备查）**：把「单文件路径」写成 `AGENTS.md` 检索类条款的**硬判据**（单文件检索一律 `node` 直读 / `findstr /c:`，不依赖 `search_content`）+ 踩坑记录追加「第三次复发」一节。**为什么这次必须硬判据化**：该坑 2026-11-07 已立踩坑记录，当时自己写着「可在下次修订时补进该条」，**这个「下次」一直没做**，于是 11-14 第三次复发（`DECISIONS.md` 搜 `ADR-052` 得 0 命中，而文件第 850 行就是它），**差点让我写出第二个 ADR-052**。判据一句话：**「0 命中」在验过正例之前没有证据力**——正例必须与被测样本同域（同一个单文件、搜一个必然存在的词） |
| **3** | `AGENTS.md` 第 19 / 20 条内容重叠（同一套内容写了两遍） | ✅ **已完成（2026-11-14，`73158c1`）** | **落地**：逐句对照后合并为一条——第 20 条**独有的信息只有一处**（「`App.tsx` 等 React 组件」载体举例），已搬入第 19 条 ①；其余内容第 19 条更严（先 `--write`、无效才升 `--unsafe`），不搬。第 19 条标题加 **「（已合并原第 20 条，2026-11-14 合并）」**（供机械判据识别），第 20 条退化为**墓碑行**「本条不再单独存在」并**保留编号占位**（历史文档里有指向「第 20 条」的表述，留指针让引用仍有落点）。实测落点：`AGENTS.md` 第 187 行带合并标记、第 188 行是墓碑行；指向 `2026-10-28-useCallback新增maxTurns触发依赖闭包地狱.md` 的链接保留在第 19 条。**⚠️ 本行曾长期停在「✅ 做（第 2 个）」未改成「已完成」，导致 2026-11-14 被误读成「候选 3 还没做」**——队列行必须在收尾时翻状态，否则队列本身会给出错误读数（原口径见下）。**原口径（保留备查）**：**逐句对照**合并为一条（第 19 条 769 字 / 第 20 条 537 字，重叠部分逐句核，**不能凭印象删**），保留指向 `docs/09-踩坑记录/2026-10-28-useCallback新增maxTurns触发依赖闭包地狱.md` 的链接；合并后第 19 条标题标 **「已合并原第 20 条」**（供机械判据识别）。害处不在啰嗦：**改一处容易只改一条，另一条立刻变成过期说法**——与 v5.2 N1「同屏打脸」、K10「模型两处各解析一次」同族 |
| **4** | **设 `CONCERTOAI_AGENT` 反而让 `npm run verify` 红 1 条** | ✅ **已完成（2026-11-14）** | **落地**：① **⑤ 取证结论 = (a)「继承必要」**（三条证据：`git log -S"BASE_ENV"` 指向 `6e35b0e`，其提交说明写「改为 `BASE_ENV` 钉死 locale」⇒ 它为钉死而加；`commit()` 里是 `{ ...BASE_ENV, ...env }` 且全部调用点的 `env` 都是增量 ⇒ 底座必须全；hook 的 `command -v node` / `git rev-parse` 硬依赖 `PATH`）⇒ 修法取 **(a)：抄 + 钉死 locale + 排除会漂的**（`LEAKY_ENV_KEYS` = 身份类 `CONCERTOAI_AGENT` + 定位类 7 个 `GIT_*`）。② **顺带审出的第二类泄漏**：实测在仓库 B 提交、env 带仓库 A 的 `GIT_DIR` ⇒ 提交落到 A（A=2、B=1，exit 0）⇒ 只排身份变量不够。③ **一个必须记住的假绿**：Windows 上 `spawnSync(…, {env:{}})` 子进程仍有 11 个变量（libuv 补 `PATH`/`SYSTEMROOT`/…）⇒「本机削空也绿」证明不了 (b) 可用，POSIX 会红；故补了一条**显式断言 PATH/家目录仍被继承**的用例。④ **用例**：新增 2 条（父进程带标识 ⇒ 仍 `unmarked`；基线仍继承 `PATH`/家目录 + locale 仍钉死），原「未声明」用例里那句**无效的 `delete`** 已删并注明原因。⑤ **三环境全绿**：默认 / `CONCERTOAI_AGENT=concertoai-loop`（原缺陷环境）/ `LUMEN_LOCALE=en`，均 `180 文件 / 2710 用例`（2708+2）。⑥ **变异探针**：M1 删排除循环 ⇒ 红在指定用例；M2 改成不抄 `source` ⇒ 红在指定用例；还原 sha 一致、20/20 绿。⑦ 踩坑记录见 [`2026-11-14-测试基线env抄process.env把标识变量带进来.md`](../09-踩坑记录/2026-11-14-测试基线env抄process.env把标识变量带进来.md)。**原口径（保留备查）**：**现象**：`set CONCERTOAI_AGENT=concertoai-loop&& npm run verify` ⇒ `status=1`，唯一失败 `tests/scripts/githooks.test.ts:572`「未声明 ⇒ `Agent: unmarked`」，回显是 `expected 'feat: probe\n\nAgent: concertoai-loop…' to contain 'Agent: unmarked'`；不设该变量时 `status=0`（180 文件 / 2708 用例全绿）。**根因（已定位到行，不是推断）**：`githooks.test.ts:78` 的 `BASE_ENV = { ...process.env, LUMEN_LOCALE: '', LANG: '' }` **在模块加载时就把 `CONCERTOAI_AGENT` 抄了进去**；用例 `:567-569` 的 `const env = { ...BASE_ENV }; delete env.CONCERTOAI_AGENT;` 只删了**副本**，而 `commit()` 内部 `:136` 又写成 `{ ...BASE_ENV, ...env }` ⇒ **`BASE_ENV` 把它重新注入回来**，删除完全无效。**为什么这条比今晚的收尾重要（用户原话口径）**：它是 AGENTS「进程级全局状态隔离」条款的同族缺陷（`LUMEN_LOCALE` 泄漏的翻版：spawn 用例没钉死 env、依赖开发机 shell 干净），而 **`AGENTS.md` 第 30 条恰恰要求我每次提交都设这个变量** ⇒ **按规范做事的人反而看到假红**，这比「不做事」更糟：**会让人怀疑规范本身**。**做到哪算完**：① 变形用例改坏 ⇒ 该条必红（先证有牙）② 修复后再跑 `CONCERTOAI_AGENT=<id> npm run verify` **必须全绿且用例数不变**（180 / 2708）③ 配一条否定面用例钉住「父进程 env 里有 `CONCERTOAI_AGENT` 时，本用例仍得到 `unmarked`」④ 按 AGENTS 换环境复跑（`LUMEN_LOCALE=en`）并记录两环境读数 **⑤（先做，它决定修法）先查清 `BASE_ENV` 为什么抄 `process.env`——两种情况修法不同，不许混用**：(a) 若**为了继承某些必要变量**（`PATH` / `HOME` / `USERPROFILE` / locale 之类，spawn 子进程不给就找不到 `git` 或 `node`）⇒ 修法是**抄的时候显式排除** `CONCERTOAI_AGENT`（白名单式：先列要继承的，再减掉不该继承的）；(b) 若**只是偷懒图省事**（其实用例压根不需要父进程环境）⇒ 修法是**不抄 `process.env`**，逐项写真正需要的变量。**必须先给出证据判定属于哪一种再动手**：先例是 `LUMEN_LOCALE` 那次（v5.0 T22）——同一条 `BASE_ENV` 里 `LUMEN_LOCALE: ''` 是**显式钉空**（说明作者知道要钉），却漏了 `CONCERTOAI_AGENT`（说明当时还没有这个变量，是**后来第 30 条引入的**），这一线索倾向 (a)：`BASE_ENV` 的本意是「继承必要 + 钉死会漂的」，不是「全继承」。两法混用的后果：(b) 的做法套在 (a) 的场合会让子进程缺 `PATH` 而报 `git: command not found`；反之只排除 `CONCERTOAI_AGENT` 而不审计其它泄漏变量，就是「排除了这个、下个还在」。**⑥「按规范做事反而假红，比不做事更糟——它教人怀疑规范，而规范是这套流程唯一的地基」这句一并写进 `AGENTS.md`「进程级全局状态隔离」条款**，作为该条的判据句（与候选 2 改的是同一个文件、不同条款，两处都要落） |
| **A** | **测试把开发者真实交接单覆盖成假的**（2026-11-14 本轮实测新发现；用户裁决「A 先做，它是 N4 的命门」） | ✅ **已完成（2026-11-14）** | **现象（实测，不是推断）**：`tests/ui/tool-step.test.tsx` 渲染真 `App` + `ctx={{ cwd: process.cwd() }}` + 家目录没钉 ⇒ 每跑一次 `npm test` 就把开发者真实那份 `handoff.md` 覆盖成「正常收尾 / 会话: 无 / 结论：完成了」。**同一份文件跑一个单文件用例前后**：5799 B / `552e480abb16ecc3` ⇒ 460 B / `213aa447a8951fae`。危害＝**证据被擦**：当晚真会话（撞 50 轮上限）16:05 写的正确交接单，16:23 被测试盖掉，于是用户问「刚才为何退出」时查到的唯一记录是假的。**这是「测试写到真实 home」的第 4 次**（前三次：reflections / hints / metrics，都是事后补开关）。**落地**：① 该用例 `cwd` 改临时目录 + `USERPROFILE` 与 `HOME` 双钉、`afterEach` 复位、`resetHandoffState()` 复位模块级幂等标志；② 新增**套件级守卫** `tests/handoff-home-guard.global.ts`（vitest `globalSetup`：套件前快照本项目交接单 sha，套件后比对）——**用例版护栏实测无效**（vitest 文件并行，用例只看自己 worker 顺序；变异 M1 下真实文件被覆盖而用例版仍全绿）；③ 静态护栏 `tests/ui/handoff-isolation.test.tsx`：挂载真 `App` 的 UI 用例不许出现 `cwd: process.cwd()`（**先剥注释再匹配**——不剥会把两个文件头注释里的「原来写法是 …」当成违规，护栏咬解释者）；④ **判据能归因**：`sha 变了` 有两种成因（测试写的 / **开发者开着 chat 让 App 每轮刷新快照**），后者判红就是假红（违反「按规范做事反而假红」判据句）⇒ 按 `> 会话:` 是否真实会话 id（`YYYYMMDD-HHMMSS-mmm`）区分，外部会话只打印读数不判红；⑤ `teardown` 里 **throw 不改退出码**（vitest 只打 `error during close`）⇒ 显式 `process.exitCode = 1`。**用例**：`handoff-home-guard.test.ts` 8 条（归因四方向 + 阶梯自证 + 真实生成器产出 id 的探针通电）+ `handoff-home-guard-teardown.test.ts` 3 条（接线：对照不抛 / 测试写⇒抛+exitCode 1 / 外部会话⇒不抛）+ `handoff-isolation.test.tsx` 4 条。**变异探针 M1/M2/M3/M-A/M-B/M-C 全按预期**：M1（还原旧写法）⇒ teardown 判红且 exitCode=1；M2（只钉 USERPROFILE 不钉 HOME）⇒ Windows 上仍绿（**如实记录：本机证明不了跨平台**，代码两侧都钉）；M-A（`classifyChange` 恒 `test-written`）⇒ 2 条红；M-B（正则永不匹配）⇒ 2 条红；M-C（调用点不用归因）⇒ 纯函数用例 8/8 **全绿**、补接线用例后精确红 1 条。**三环境 verify 均 187 文件 / 2775 用例同数全绿**（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`），真实交接单 sha 三环境首尾一致 `4e20ca3a…`。**边界（不假装覆盖）**：目录数增长属噪音类污染，只打印不判红（→ `AGENTS.md` 已知边界 B4）；实跑每次全量 +43 个目录，本机累计 689 个。踩坑记录 [2026-11-14-测试把真实交接单覆盖成假的.md](../09-踩坑记录/2026-11-14-测试把真实交接单覆盖成假的.md)（含「尺子自己坏了五次」全部实测读数） |
| **1** | v5.3 N1（`doctor` 永不写盘）+ N4（退出写 `handoff.md`） | ✅ **已完成（2026-11-14）**：N1 `944c115` / N4 `1e85244` | 计划与任务书已在 `f9c24cc`（`v5.3-dev-plan.md` / `v5.3-dev-tasks.md`），**不重写**。**N1 落地（T1.1 / T1.2 / T1.3）**：① `src/store/config.ts` 新增 `ReadConfigOptions.migrate`（`undefined` = 今天行为，**未改任何默认语义**）+ `readConfigFile` 只读分支 + `loadConfigReadOnly()`（额外不装载 `pricingHolidays`——模块级状态也是副作用）；② `common.ts` / `metrics.ts` 只透传 `readOnly`，不判断（避免「什么时候允许迁移」出现第二处真相）；③ **两处入口都接线**：`index.ts` doctor action + `doctor.ts` `diagnoseMetrics`（后者藏在诊断项内部，是 M2 探针专抓的那一处）；④ 12 条新用例（`tests/store/config-readonly.test.ts` 6 + `tests/cli/doctor-readonly.test.ts` 6），判据**只看磁盘**（sha256 + 有无 `.v3.bak`），不看退出码（无 Key 时 doctor 本来就 exit 1）；⑤ **探针通电自证**：子进程自己打印 `configPath()` 并断言落在临时 home 内（`DEFAULT_CONFIG_PATH` 是模块加载期常量，进程内改 env 无效——任务书 §0.2 的原始假绿）；⑥ **变异探针 M1/M2/M3 全部按预期红**，其中 M2（去掉 `diagnoseMetrics` 的 `readOnly`）**只红 `--metrics` 一条**，证明两处入口独立；还原三文件 sha 一致、12/12 复绿；⑦ 三环境全量 verify 均 `182 文件 / 2722 用例`（2710 + 12）：默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`；⑧ 踩坑记录 [`2026-11-14-doctor诊断写盘取决于有没有配Key.md`](../09-踩坑记录/2026-11-14-doctor诊断写盘取决于有没有配Key.md) + `AGENTS.md`「测试要求」段新增只读/诊断类命令条款。**N4 落地（`1e85244`，T2.1–T2.4，落点已裁决 = 方案 B）**：① 落点 `~/.concertoai/handoffs/<项目名安全化>-<路径 sha256 前 12 位>/handoff.md`——**不碰用户工程目录**（与 metrics 默认 off、零上传同一取向）⇒ `.git/info/exclude` 不再需要（任务书 T2.3 该段已标注作废并写明理由）；代价是用户不易发现 ⇒ 退出时**必须打印完整路径**；② `src/cli/handoff.ts` 纯函数 `buildHandoff` 产出四栏（①最后一次**成功**编辑 + 最后助手首行截 80 字 / ②每条命令 ✅❌⏳ 三态、超 20 条「另有 N 条」且**失败项优先保留** / ③有失败则命令原文进 bat 代码块 / ④四种文案两两不同、max-turns 带 `-t` 真实轮数、error 只取首行不带堆栈）；③ `isToolErrorContent` 从「含标记」升级为「以『工具 』开头 + 标记同行」（成功读到的文件里可能合法含该标记）；④ 幂等**按退出事件而非按会话**（按会话会把第一轮 `completed` 锁死 ⇒ 后来 Ctrl+C 改不动 ④ 栏 = 过期记录）；⑤ 四出口接线：①②（App 四处 loop 收尾）/③（两处 `exit()` 前 + SIGINT 兜底）/④（uncaughtException、unhandledRejection、AbortError，同步写），崩溃出口靠 `setActiveSession` 快照；⑥ 消费端 `chat.tsx` / `run.ts` 启动读 + 注入（上限 4000 字符）；⑦ 38 条新用例（`handoff.test.ts` 29 + `handoff-wiring.test.ts` 9），变异探针 **M1–M5 全部按预期红**、还原 sha 一致；⑧ 三环境全量 verify 均 `184 文件 / 2760 用例`（2722 + 38）。**过程中抓到两个真缺陷 + 两个坏尺子**，见踩坑记录 [`2026-11-14-交接单写出来了却永远读不到.md`](../09-踩坑记录/2026-11-14-交接单写出来了却永远读不到.md)（`headerValue` 边界按行形态定义 ⇒ 首行 `# 标题` 让它首次迭代即 break ⇒ 功能价值归零；`child.kill('SIGINT')` 在 Windows 恒假红；200 条命令造不出超 4000 字产物） |
| **C** | **T4.1 收尾验证 + 18 条发布门**（用户裁决「C 排最后，前面的事都做完再发」） | ✅ **已完成（2026-11-15）** | **落地**：① 三环境 verify 均 **187 文件 / 2781 用例**同数全绿（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）；② `smoke:global` **6/6**；③ `npm pack --dry-run` 179 文件，`tests/`、`.tmp-*`、`handoff.md` 命中 **0**；④ 真机手工 ①：`doctor` 四种输入（无 Key / 有 Key / `--metrics` / `--vscode`）各连跑 2 次，`config.json` sha 恒 `128e06136eadf800`、无 `.v3.bak`，**并带正例自证**（`config set hints off` 走默认迁移路径 ⇒ sha 变 + 生成 `.v3.bak`）；⑤ 真机手工 ②③（PTY：chat → 审批 → Ctrl+C → 再启动）：**12/12**。**过程中抓到并修掉一个真缺陷（发布门第 6 条判红）**：Ctrl+C 退出时交接单 ④ 栏写「正常收尾」——Ink 7 在把按键交给 `useInput` **之前**就截走 Ctrl+C（`ink/build/components/App.js:151` `handleExit(); return;`），raw mode 下那个 `\x03` 也不产生 SIGINT，`ink.js:295-305` 的 `handleAppExit` 只 unmount 不 `process.exit` ⇒ **`App.tsx` 里两处收尾调用是真机死代码**，而当时源码护栏只断言「`exit()` 前有这行」，**形状对、可达性为零**。修法：`src/cli/handoff.ts` 新增 `writeHandoffAtProcessExit()` + `installHandoffExitHook()`，`chat.tsx` 在 `render()` 前装配；`process.on('exit')` 是三条退出路径下唯一必然发生的事件。三条「不写」条件：无快照（非交互命令）/ 空会话（B1 降噪）/ **本次退出已被更精确出口写过则不覆盖**（否则崩溃的「异常退出：boom」被盖成「用户中断」，真话被假话覆盖）。**证据**：单测 +6 条（`handoff.test.ts` 34 条中新增 5、`handoff-wiring.test.ts` 10 条中新增 1）；变异探针 M1/M2/M3/M4 各自精确红（`1/1/2/1` 条）；**PTY 探针通电**——删掉入口装配行重新 build ⇒ 同一份 PTY 脚本自己判红（10/12），还原后 12/12。⑥ 18 条发布门逐条取证见 [`execution-log-20261115-0355.md`](../execution-log-20261115-0355.md) §四。⑦ 文档同步：`CHANGELOG`（新增修复 + 订正 Add 段里「SIGINT 兜底」那句写得太满的话）、`user-guide` ③ 退场机制说明、`AGENTS.md` **第 35 条**「护栏要钉可达性，不只钉形状」、踩坑记录 [`2026-11-15-源码护栏钉住了死代码.md`](../09-踩坑记录/2026-11-15-源码护栏钉住了死代码.md)。**同轮尺子自己坏了一次**：`doctor` 探针第一版把 `{provider, apiKey, model}` 当成 v3 形状（`isV3Config` 判 false）⇒「不写盘」全绿但样本压根不会迁移；改 `{schemaVersion:1, defaultModel}` 后正例自证才立得住 |
| **5** | **`handoff-prune.test.ts` 的文案断言绑中文字面量**（2026-11-15 B4 发版时登记的欠账） | ✅ **已由 v5.4 候选 3 做掉（2026-11-15）** —— 见上面 v5.4 队列表第 3 条；本条作为**欠账来源**保留，不删 | **现状（实测，不是推断）**：`tests/cli/handoff-prune.test.ts` 有 4 处断言是对**中文字面量**的（`'可清理'` / `'保留·证据'` / `'未删除'` / `'已删除'` / `'list / prune'`），而不是对 `t().handoff.*` 的引用。**为什么现在全绿**：i18n 的 `currentLocale` 默认 `'zh'`，只有 CLI 启动时 `setLocale()` 才跟随 `LUMEN_LOCALE`；用例进程内直接调 `runHandoffCommand()`，没人为它 `setLocale('en')`，所以三个环境（含 `LUMEN_LOCALE=en`）读到的一直是中文。**这是有意的如实记录**：正因为如此，`LUMEN_LOCALE=en` 对这批 handoff 用例是**惰性的**，它对「模块级 locale 泄漏」仍有防护价值，但**不能**拿它当作「handoff 文案已跨语言验证」的证据。**会在什么情况下咬到人**：任何人（或未来的用例）在同一 worker 里调了 `setLocale('en')` 却没有 `afterEach` 复位（AGENTS「进程级全局状态隔离」条款的典型形态——`setLocale` 就列在该条款的示例清单里），这批断言会立刻红，且红的原因是**测试写法**而不是产品缺陷，最容易的误判是「把文案改坏去迁就测试」。**口径（做到哪算完）**：把这 5 处改成断言 `t().handoff.*` 的对应键（与产品同源），并补一条**正向用例**证明它在 `setLocale('en')` 下拿到的是英文（配变异探针：把 `setLocale` 复位删掉 ⇒ 该用例必须红）。**与已发生的坑同族**：v5.0 T22（`LUMEN_LOCALE` 泄漏 4 文件）、2026-11-14 候选 4（`CONCERTOAI_AGENT` 被 `BASE_ENV` 注回）。**不现在改的理由**：v5.3 发版窗口内不动已通过验证的断言（改动面会牵到 i18n 初始化时序），且当前无真实假红——登记优先级低于「真红」 |

**候选 4 的定位一句话**：**「按规范做事反而假红」比「不做事」更糟**——它教人怀疑规范，而规范是这套流程唯一的地基。

---

## 🆕 v5.4 候选队列（2026-11-15 用户裁决：**候选 2 → 候选 1**，候选 3 排后）

> 来源：5.3.0 发版后自审——**交付了能力，说明还停在交付前**。两件事同源：① `AGENTS.md` 的「已知边界 B4」写着与事实相反的话（B4 已落地却仍说「不受守卫约束」，且推荐的 `__setHomeForTest` 修法已被实测否决）；② `user-guide` 没写 5.3.0 刚交付的 `handoff list / prune`。
> 候选 1 来源不同：**判据漂移**（同一个「真实会话」事实，prune 与守卫各判各的）。
> **顺序已定**：候选 2（文档与事实相反）→ **候选 1（判据漂移，涉及不可逆删除）** → 候选 3（测试卫生）。
> **候选 1 优先于 3 的理由（用户裁决原话口径）**：它是唯一涉及**不可逆操作**的判据——「读不到 ≠ 不存在」再漏，代价是删掉用户的证据；候选 3 是纯测试卫生，晚一轮不会产生新损害。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **2** | **`AGENTS.md` 已知边界 B4 与事实相反 + `user-guide` 缺 `handoff list / prune`** | ✅ **做**（2026-11-15 用户裁决：做候选 2） | ① **B4 三格重写**——第一格改「已关闭（v5.3 B4 已治好，实测增量 0）」并写清现在靠哪两道守卫（套件级默认隔离 + 守卫判红）；第二格把「为什么接受」改成「判据升级的依据是**隔离到位**，不是想更严」，并划清 A 与 B4 判据不同、互不替代；第三格**保留** `__setHomeForTest` 字样但标**已被实测否决**（会打断 4 个文件的绝对值断言 / `vi.spyOn(os,'homedir')` 要重做 / 覆盖不到「以后有人直接调 `os.homedir()`」的新写盘点），并指向 `tests/setup.ts` 头注释让人能读到原始否决读数。② **配机械判据**（这类不一致靠自觉防不住：下一个人改代码时不会想起同步文档）——`tests/cli/test-isolation.test.ts` 新增一条，钉「B4 行含『已关闭』+ 指向 `tests/setup.ts` + **不含**旧说法」，**刻意不钉措辞与字数**（钉太死会让护栏在「改得更好」时反而红）。③ `user-guide` 交接单小节补 `handoff list / prune`：`list` 只读、`prune` 默认 dry-run、`--yes` 才真删（fail-closed）+ 证据优先判据 + **如实写明该判据偏保守**（只认会话 id 形状，不核对会话文件是否还在） | ✅ **已完成（2026-11-15，`53ecfaa`）**：判据 C1/C2/C3 PASS（16:08 / 16:10 / 16:13）；**C4 = `npm run verify` exit 0**，三环境 **189 文件 / 2817 用例**同数全绿（默认 16:14 / `CONCERTOAI_AGENT=concertoai-loop` 16:15 / `LUMEN_LOCALE=en` 16:19），提交前按 C4 又复跑一次仍 exit 0。**变异探针 M1 旧说法回填 / M2 结论回退 / M3 入口换掉 → 各自精确红在对应断言**（`not.toContain('不受守卫约束')` / `toContain('已关闭')` / `toContain('tests/setup.ts')`），基线绿、还原后 AGENTS.md sha 与原件一致（**CRLF 513 行 / 裸 LF 0**，探针没留痕）。替换符体检 **U+FFFD = 0**（工作区与 HEAD 均为 0——回显旧 B4 行时终端里出现的那两处方块是**显示问题**、不是文件损坏（同屏方框只有计数能定性）。**这一段我自己栽过一次**：看板第一版把这两处方块**照抄进了正文**，于是「记录显示问题」的那句话本身成了真损坏 —— 体检读数从 2 归 0 就是这次修的；判据仍是那句：**外观一模一样，只有计数能定性**）。**如实记录的边界**：这条护栏只钉 `AGENTS.md` 的 B4 行，别处文档若再写同类说法抓不到（`user-guide` 现无 B4 类表述，故未加第二条） |

| **1** | **prune 与守卫的「真实会话」判据不统一**（同一个事实两处解析；prune 只查形状，守卫才核验会话文件） | ✅ **做**（2026-11-15 用户裁决：候选 1 先做） | ① **三态事实源** `sessionFileState()`（`src/store/session.ts`）= `exists` / `absent` / `unknown`，与 `isRealSessionIdShape` 同文件；**判定里禁用 `existsSync`**（实测它把错误吞成 `false`，分不出 absent 与 unknown），逐步看错误码。② **取向各自保守**：prune 侧 `exists`⇒保留·证据 / `unknown`⇒**保留·未核验**（新增第三态）/ `absent`⇒落到路径判据；守卫侧只认 `exists` 放行，`absent` 与 `unknown` 都判红（护栏宁可误报，删除不可逆则宁可少删）。守卫删掉自己那份 `realSessionFileExists`，改为共用同一函数。③ **汇总行分开计数**（用户明确要求）：`会话已核验 N ｜ 会话未核验 K ｜ 项目仍在 M ｜ 可清理 J`，不许只给一个「可清理 J 个」。④ **`--yes` 前先念账**（用户明确要求）：「将删 J 个（其中 X 个是会话文件查无）；保留…」——`--yes` 是跳过审批，不是跳过摘要。⑤ `user-guide` 把「只认形状、偏保守」改成准确说法 + 写明「手动清过 sessions/ 会让真交接单变成可清理」的风险 | ✅ **已完成（2026-11-15，`b016e9b`）**：**实测根因读数**——本机 146 个目录里 **145 个**是「形状合法但会话文件查无 + 项目目录已回收」（项目全是 `Temp\concertoai-v51-*`），旧判据下 `prune` 报「可清理 0 个」；改后真机 `handoff list` 读数 **会话已核验 1 / 未核验 0 / 项目仍在 0 / 可清理 145**，与改动前独立盘点逐项对上。**用例**：新增 `tests/store/session-file-state.test.ts` 8 条（三态各落点 + 二级布局兼容 + 阶梯自证 + 否定面）、`tests/cli/handoff-prune-summary.test.ts` 6 条（四类计数 + `--yes` 摘要在前 + dry-run 不许出现「将删」）；prune/守卫既有用例补齐注入，**不再落默认实现读真实 home**。**变异探针 8 组各自精确红**：M1 unknown→absent 3 红 / M2 unknown→exists 3 红 / M3 删二级布局扫描 1 红 / M4 prune unknown→prune（删证据）7 红 / M5 退回只看形状 6 红 / M6 四类合成一个数 3 红 / M7 删 `--yes` 摘要 3 红 / M8 守卫 unknown→exists 2 红；全部还原 sha 一致。**真机端到端**（一次性临时 home，真实数据零接触）：dry-run 三个目录原样 + 不含「将删」；`--yes` 摘要行在第 5 行、「已删除」在第 6 行，已核验证据保留、可清理的删除、项目仍在的保留。**真实 home 目录数改动前后均 146**（未跑 `--yes`）。三环境 verify **191 文件 / 2839 用例**同数全绿（+2 文件 +22 用例）。**如实记录的边界**：真实 EACCES 在 Windows 仍造不出来（AGENTS 已知边界 B2），`unknown` 是用「会话根指向普通文件 ⇒ ENOTDIR」确定性造出的，测的是**错误码分类**这条分支，不是真实权限错误的端到端 |

| **3** | **测试卫生：`handoff` 文案断言绑中文字面量**（v5.4 候选 3；与 v5.3 队列第 5 条是**同一件事**，那条以「登记待议」收尾，本条接手做掉） | ✅ **做**（2026-11-15 用户裁决：候选 1 之后做候选 3，**A 类 + C 类做、B 类登记不改**） | ① **A 类（改断言写法）**：`handoff-prune.test.ts` / `handoff-prune-summary.test.ts` 的文案断言从「抄中文字面量」改为**与产品同源**——期望值用 `t().handoff.*` 模板 + `fmt()` 拼出**整行**再比较（不是「屏幕上出现这几个字」）。判据：两文件里「中文字面量作断言值」的处数 **26 → 0**（`detail` 那两处除外，见 B 类）。② **C 类（补三条新用例）**：新建 `tests/cli/handoff-i18n.test.ts`——`setLocale('en')` **正向**（同一命令同一批目录，切语言后整行变英文模板，且中文模板**不再出现**）+ handoff 字典**键非空**（两语言）+ **双语不同且占位符集合一致**；`afterEach` 无条件 `setLocale('zh')` 复位。③ **B 类（登记边界，不改）**：`classifyHandoffDir()` 返回的 `detail` 是 `src` 里**硬编码中文**，en 用户的逐条清单会中英混排——这是**已知边界**，不改；用例里对 `detail` 的两处中文断言保留并注明理由 | ✅ **候选 3 已完成（2026-11-15）**：A 类**26 处 → 0**（判据 `C1`，正则扫 `toContain('…中文…')`，`detail` 行除外）；新文件 3 条用例全绿（`C2`）；三个 handoff 文件同跑 **33 用例**全绿（`C3`，防 `setLocale` 泄漏串味）；`npm run verify` exit 0 = **192 文件 / 2842 用例**（`C4`，较基线 +1 文件 +3 用例）。**变异探针 4 组各自精确红，还原后 sha 与原件一致**：M1 `en.title` 抄成中文 ⇒ i18n 2 条红（正向 + 双语）；M2 `en.summary` 删掉 `{keepUnverified}` ⇒ i18n **占位符一致** 1 条红；M3 `handoff-prune.ts` 把 `keepUnverified`/`prune` 两个数对调 ⇒ 3 条红（两个文件各命中整行比较）；M4 删掉 `setLocale('en')` ⇒ 正向 1 条红。**反向读数（这条才是 A 类的价值）**：把 `zh.ts` 的「可清理」全改「可回收」（6 处，产品侧自洽）⇒ **新断言 33/33 全绿**，而把 HEAD 的老用例拿来跑同一份改动 ⇒ **4 条红**——旧写法会把「文案改好了」判成回归，这正是本次要治的病。**过程中尺子坏了两次，如实记下**：① M2 在 `prune-summary` 上跑是**全绿**的（那个文件默认跑 zh，结构断言读的也是 zh 模板）⇒ 英文模板少一档这件事原本没有任何一条会红，故 i18n 用例新增「占位符集合必须与 zh 一致」，M2 才转为红；② 第一次注入 M4 时用 `node -e` 内联替换，`\n` 被 cmd 转义吃掉、文件**根本没变**，于是「3 passed」差点被当成「探针通过」——改用独立脚本并**断言文件字节数变化**后才算通电（`AGENTS.md`「注入类验证必须先自证探针通电」）。**如实记录的边界（一条实测读数，别当推断）**：① B 类 `detail` 仍是硬编码中文（en 下逐条清单中英混排）；② **本轮只治 handoff 那两个文件**——全项目扫一遍，`toContain/includes/toBe/toEqual('…中文…')` 这种「中文字面量作断言值」还有 **1122 处 / 130 个文件**（重灾区 `tests/ui/app.test.tsx` 50、`tests/scripts/instruction-state.test.ts` 49、`tests/cli/doctor.test.ts` 46。**⚠️ 这里原先有一处错判，已纠正**：同功能的 `tests/cli/handoff.test.ts` 那 28 处**不算在 1122 里**——它们断言的是**磁盘格式契约**（`## ① 做到哪一步` 四栏标题 / `> 会话: sess-9` 头部行），而 `src/cli/handoff.ts` 里 `t()` 出现 **0 次**、读侧 `headerValue(text, '项目')` 也是硬编码中文键；把这些断言改成 `t()` 会让写侧本地化、读侧失明（v5.3 N4 那类 round-trip 失明），故它们**不属于本类**）。也就是说「1122 处」是**混了 (a) UI 文案 / (b) 磁盘格式 / (c) fixture 三种异质断言**的毛数，**不能按一个数推平**；候选 A（下一轮）要做的正是分类盘点，本轮**不做也不假装做了** |

---

## 🆕 v5.4 收尾轮（2026-11-16 用户裁决：**B → A → C**，顺序不再重议）

> 来源：候选 3 完成后的自审——**B 类（`detail` 硬编码中文）当时是「登记不改」，它并没有消失**；
> 而「1122 处」这个数字是混了三种异质断言的毛数，不能直接当待办推平。
> 状态登记在 `.git/concertoai-current-instruction.json`（`status=in_progress`、`currentStep=1`）。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **B** | **`classifyHandoffDir` 的 `detail` 硬编码中文**（候选 3 的 B 类欠账） | ✅ **做**（2026-11-16，排第一） | `detail` 的每句话走 `t().handoff.*` + zh/en 双语 + 参数化（含**拼接分隔符**：中文 `；` / 英文 `; `）；那几处「只能断标签」的中文断言改**整行同源**；配变异探针 | ✅ **已完成（2026-11-16）**：真机 en 读数 `removable gone-… ← project no longer exists: C:\tmp\gone-proj; the file for session … no longer exists`，zh 对应全中文；判据 B1/B1b/B2/B3 全 PASS；`verify` **192 文件 / 2843 用例**。**探针打过一次判据自己的洞**：初版 B1 只扫「含 `detail:` 的那一行」，中文值挪到下一行即绕过（实测 PASS 而函数体有一行裸中文、用例全绿）⇒ 追加 B1b 扫函数体内含 CJK 的非注释行，双向自证。**边界**：`padEnd(12)` 按字符数对齐，中文双宽 ⇒ zh 列右移 3 格（v5.3 B4 引入，非本次改动，不在本轮范围） |
| **A** | **1122 处「中文字面量作断言值」分类盘点** | ✅ **做**（2026-11-16，排第二） | 按 **(a) UI 文案 / (b) 磁盘格式契约 / (c) fixture** 三类盘点，出清单 + 处理原则 + 踩坑记录；**不改任何断言**（改 (b) 类会制造 round-trip 失明） | ✅ **已完成（2026-11-16）**：产出 [`docs/14-测试断言分类盘点.md`](../14-测试断言分类盘点.md) + 踩坑记录 [`2026-11-16-把磁盘格式契约当成文案断言.md`](../09-踩坑记录/2026-11-16-把磁盘格式契约当成文案断言.md)。**分类读数（五类，不是三类）**：(a) 621 / (b) 22 / (c1) 25–206（区间）/ (c2) 222–455 / (c3) 2–54；**未改任何断言**，只给 7 个文件 14 处 (b) 类加注释护栏。**实测关键证据**：读侧 `headerValue('> Project: …', '项目')` ⇒ `undefined`，故 (b) 类改成 `t()` 会让 `prune` 把真交接单判成可清理。**口径差如实记**：同一仓库换尺子读数 1122 → 1125。**分类器自己错判两次**（漏 `.tsx` 候选 ⇒ app.test.tsx 50 处全错判；文件名规则过宽 ⇒ UI 文案「tsconfig.json 需要格式化」被判成格式），均靠抽样发现。**边界**：(a) 621 处一处未动；注释护栏非穷举（跨行形态未覆盖）；(c1)/(c3) 只能给区间 |
| **C** | **v5.4.0 发版** | ✅ **已完成（2026-11-16）** | 18 条发布门 + 版本 bump（`package.json` / `src/version.ts` / `package-lock.json`）+ tag | ✅ **已完成（2026-11-16）**：18 条门逐条取证见 [`execution-log-20261116-2309.md`](../execution-log-20261116-2309.md) §二。读数：三环境 `verify` **192 文件 / 2843 用例**同数全绿（+ 探针通电自证：父子进程都读到 `CONCERTOAI_AGENT` / `LUMEN_LOCALE`）｜`smoke:global` **6/6**（tarball 模式 `version=5.4.0`）｜`npm pack --dry-run` **183 文件 / 1.1 MB / unpacked 3.7 MB**，违规 **0**（判定函数另做 6 个样本正例自证；`(根)4→4`、`LICENSES/8→8` 不变，`dist/167→171` 是本轮 i18n chunk）｜真机 `doctor` **10/10**（四输入 × 连跑 2 次，`config.json` sha 恒 `128e06136eadf800`；正例自证 `128e06136eadf800 → 065e10ba7429422a` + `.v3.bak`）｜真 PTY **12/12**（`> 退出原因: interrupted`）｜`npm audit` **0 漏洞**（248 依赖）｜定向 9 文件 / 118 用例绿。**本轮修**：`README.md` 状态行仍是 v5.3.0 + 旧读数（2816/189/双环境）——手改 package.json 不会提醒你 README 也写着版本号。**本轮如实标注未覆盖**：门 11（工具成败判断有牙）沿用 v5.3 的变异探针记录，**未重跑** |

---

## 🆕 v5.5 候选队列（2026-11-16 登记，**待用户裁决**）

> 来源：v5.4.0 发版轮（C）取证时**实测**发现，不是推断。两条同源：**发版动作里「靠人记」的环节**——
> 一条漏在文档里（README 状态行），一条漏在 git 里（5.3.0 没打 tag）。
> **两条已各自落地**：候选 1 由用户裁决「**不补**」（理由见该行）；候选 2 本轮已当场修好 README 状态行，**待裁决的只是「要不要加机械护栏」**。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **1** | **`v5.3.0` 的 git tag 从未打过**（npm 已发布，仓库无法追溯发布点） | ❌ **不补**（2026-11-16 用户裁决：**不是「忘了打」，是「决定不补」**） | **取证**：`git tag --list "v5*"` 本地只有 `v5.0.0`/`v5.1.0`/`v5.2.0`；`git ls-remote --tags origin` 远端同样最高 `v5.2.0`；而 `npm view @concertoai/cli versions` 含 `5.3.0`、`dist-tags.latest = 5.3.0`（2026-11-15T06:58:41Z 发布）。**发布点提交已锁定** `a85c823`（`chore(release): v5.3.0`，2026-11-15 14:54:02 +0800，比 npm 发布时间早 4 分钟）；惯例佐证：`v5.2.0` 的 tag 正指向它的 `chore(release)` 提交 `22a1bec`。**若裁决「补」**：`git tag -a v5.3.0 a85c823 -m "chore(release): v5.3.0"` + 推送，并复跑 `git ls-remote --tags origin` 自证；**用户裁决「不补」的原文口径**：**理由不是「忘了打」，而是「补历史 tag 是改既有发版记录」**——与 v3.2.0 那次同族。故本行以「已决定不补」收尾，**不追加任何 git tag 命令**；保留本行是为了让下一个人知道「v5.3.0 tag 未打是**有意为之**，发布点是 `a85c823`」，而不是误读成「5.3.0 没发布过」或「当时忘了、现在补一下」 | ⏳ 待裁决 |
| **2** | **版本联动的「README 状态行」靠人记 ⇒ 本轮漏了一次** | ✅ **做**（2026-11-16 用户裁决：加） | **现象（本轮实测）**：手改 `package.json` / `src/version.ts` 到 5.4.0 后，`README.md:35` 仍写着 `v5.3.0` + `2816 用例 / 189 文件 / 双环境`；是「扫全仓 `5.3.0`」的脚本（793 文件）抓到的，不是靠记忆。v5.2 / v5.3 的 release 提交说明里都写了「版本联动 6 处 + README 状态行」⇒ 惯例存在，但**惯例不是护栏**。**口径**：加一条机械判据（如 `tests/scripts/release-consistency.test.ts`）钉「README 状态行的版本号 == `package.json.version`」「README 里的用例数 == 最近一次 verify 读数**或**显式标注它是某轮读数」，并配变异探针（把 README 改回 5.3.0 ⇒ 必红）。**注意**：不许把「用例数」钉成硬编码常量——那会让每次加用例都假红（「按规范做事反而假红」判据句） | ✅ **已完成（2026-11-16）**：`tests/scripts/release-consistency.test.ts`（4 条判据 T1–T4）。**T1** README 产品版本 == `package.json.version`；**T2** == `src/version.ts` 的 `VERSION`（`sync-version.mjs` **只管** package↔version.ts，README 是它管不到的第三处）；**T3** 状态行必须存在且**恰好 1 个**候选（fail-closed，报错含锚点 + 当前行 + 候选数 + badge 指路）；**T4** 否定面（解析结果不得等于状态行里那 5 个依赖版本 4.6.7 / 4.1.12 / 8.2.4 / 3.3.18 / 1.2.2）。**锚点 = 以「> 版本：」开头的行 + 只取带 v 前缀三段式** —— 实测状态行有 6 个三段式（1 个产品版本 + 5 个依赖版本），若用「行内全部三段式」会误抓 5 个。**6 组变异探针 4 咬 2 不咬**：M1（README 改 5.3.0）⇒ 红 T1/T2；M2（package.json 改 5.5.0）⇒ 只红 T1；M3（删状态行）⇒ 红 4 条；M4（改两段式 v5.4）⇒ 红 4 条；**M5（依赖 4.6.7→9.9.9）⇒ 仍全绿**；**M6（历史速览加 v3.9.9）⇒ 仍全绿**；还原后 README/package.json sha 一致、终局基线复跑 4 passed。**三环境 verify 均 193 文件 / 2847 用例**同数全绿；README 读数已回填 2843/192 → **2847/193**（T5 自证一致）。**本轮尺子坏三次**（见执行日志）。**边界**：`4.6.7` 等依赖版本列表写死在 T4，依赖升级时要同步改（有意的——它记录当时的干扰项；已在用例注释写明）。|

---

## 🆕 v5.6 候选队列（2026-11-17 登记）

> 来源：**K18 的挂账**——当时只把档位词（`tierLabel`）迁进 i18n，包着它的模板全是硬编码中文。
> 于是 `LUMEN_LOCALE=en` 的用户看到 `当前时段：off-peak hours（输入 ¥1/百万…`，
> 一眼像「翻译漏了一处」，实际是**整条模板压根没进词典**。
> 执行日志：[`execution-log-20261117-v56.md`](../execution-log-20261117-v56.md)。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **1** | **`/model` 与 auto 引导文案进词典（清 K18 的「半英半中」）** | ✅ **已完成（2026-11-17）** | `modelCmd` 28 键 × 双语 + 三处入口走 `t()`/`fmt()`；断言改与产品同源（数字写死、单位从模板取）；G1–G4b 五条护栏；三层验证 + 模块级 6 组 / PTY 层 1 组探针 | ✅ **已完成**：`a449e94`（src 5 文件）+ `81b9375`（tests 4 文件）。三环境 verify **194 文件 / 2852 用例** ×3 同数全绿；真 TTY **24/24**（en 四块 CJK 全 0 / zh 全 > 0）；en 逐入口 CJK **359 → 0**；探针 M1/M2/M3（漏一处也咬）/M4（只改一半必红）/M5a（必绿）/M5b（红在 G2）全部按预期，PTY 层基线绿→变异红（CJK=21）→还原绿。**顺带修一条真红**：`tier-label.test.ts:110` 是 K18 的「现状钩子」，产品改好后它自然红，按约定翻面。**尺子坏三次如实记**（探针缺 `finally` 把变异留在盘上 / PTY 检查脚本硬编码旧日志名导致「变异仍绿」的假读数 / 同屏范围过宽让范围外漏译背锅） |
| **2** | **`chat --model auto` 真机崩溃**（`priceFor('auto')` 抛错把 Ink 树打挂） | ✅ **已完成（2026-11-22）** | **已证不是 v5.6 引入**：`git worktree add HEAD`（`961a327`）单独构建 + 同一份 PTY 探针 ⇒ 崩溃点一模一样。根因：`resolveModel`（`auto` → 具体 id 的**唯一展开点**）只被 `provider-runtime` / `self-heal` / `team` 调用，**chat 启动链路没有**。两条修法取向：① `chat` 启动链路补 `resolveModel`（与其它入口一致）；② 让 `priceFor` 对 `auto` 给出可读报错而不是抛进 React 树。**建议 ①**，但需评估「高峰切换策略」与 `auto` 的先后顺序 | ✅ **已完成（2026-11-22）**：四层各自一笔提交 —— **层 1** `0e770b2`（`auto` 展开上移到 `resolveRuntimeProvider` 唯一解析点，删 `resolveVerbRuntime` 的重复并留墓碑；顺带修掉用例抓出的两处 `options.model ?? resolveModel(undefined)` 漏点）/ **层 2** `fce6217`（`maybeSwitchModel` 在高峰决策**之前**展开，文案「保持主模型 X」不再说 auto；提示模板只定义一处 `autoPresetNotice()`）/ **②a** `0de1f83`（`AutoNotExpandedError`，`code='AUTO_NOT_EXPANDED'`——「入口漏调」与「用户写错模型名」责任方相反，不能共用一句「未知模型」）/ **②b** `716b72a`（`App.tsx` 成本计算包边界：算不出来 ⇒ 屏上「成本不可用」、**不退回 ¥0.0000**）。**真 TTY 三层读数**：`base` 16/16（`模型: deepseek-v4-flash` + 有金额 + 无 ERROR）/ `m6a` 14/14（两层展开都撤 ⇒ 界面活着 + 「成本不可用」+ 成本栏无金额）/ `m6b` 9/9（再撤 ②b ⇒ 状态条消失 + `ERROR` + `exitCode=0`，与改前真机同形）。**关键读数：崩溃对退出码隐形**（改前 `chat --model auto` 打挂整棵 Ink 树，`exitCode` 仍是 **0** ⇒ 只断言退出码的检查在真机上全绿）。三环境 verify **198 文件 / 2894 用例** ×3 同数全绿。**尺子坏四次如实记**（PTY 探针全绿时因 pty 句柄吊着事件循环而永不退出 / 隔离自证判据写成「不在 `os.homedir()` 之下」在 Windows 上恒红 / M6a 只撤层 1 时 chat 被层 2 兜住故读数不红 ⇒ **两层是纵深不是重复** / m6a 否定面写成「无 `¥0.0000`」是假判据——0 token 时本就合法显示）。文档：[踩坑记录](../09-踩坑记录/2026-11-22-Ink渲染路径抛错把整棵树打挂而退出码仍是0.md) · [执行日志](../execution-log-20261122-v56c.md) |
| **3** | **状态条 `Cost: ¥0.0000¥（…）` 重复 `¥` + en 下全角括号 + 消息标签未本地化** | ✅ **已完成（2026-11-24，三笔：`3ee9125` ① / `1401a2f` ② / `5b0a60f` ③）** | PTY 实测 en 屏上读到 `Cost: ¥0.0000¥（off-peak hours）`：`¥` 出现两次，且 en 下括号仍是全角。**拼接点已于 2026-11-22 定位到行（不再是待办）**：`StatusBar.tsx:61` 写成 `` `¥${cost.toFixed(4)}${t().status.yuan}` `` —— 前缀 `¥` 是硬编码、后缀 `yuan` 也是货币单位（zh=`'元'` ⇒「¥0.0000**元**」、en=`'¥'` ⇒「¥0.0000**¥**」），**是「模板本来就带一个 + 代码又拼一个」，不是重复渲染**；全角括号硬编码在 `:60`（`（真实）`）、`:63`（档位）、`:71`（缓存命中「（约 ¥…）」）三处。**同屏另见消息标签 `你` / `助手` 未本地化**（`App.tsx:275`，同族，一并做）。**验收读数**：① 单位策略取甲方案（`¥` 收进 `costValue` 模板、删 `status.yuan`）；② 括号形态交 `status.paren`（zh 全角 / en 半角带前置空格），组件代码行一个全角括号不剩；③ `ui.roleUser/roleAssistant/roleTool` 三键双语，`MessageLine` 与兜底分支都改走 `t()`。三环境 verify **201 文件 / 2906 用例**同数全绿；变异探针 M1（③ 改回硬编码中文）⇒ 恰好红 en 否定面 + 探针通电 2 条、zh 那条仍绿，还原 sha 一致 | ✅ **已完成（2026-11-24）**：`3ee9125` ① 单位 / `1401a2f` ② 括号 / `5b0a60f` ③ 标签；`tests/ui/status-bar-cost-format` 4 + `status-bar-parens` 4 + `role-labels-i18n` 4 = +12 用例、+3 文件 |
| **4** | **`superseded` 判据过滤器只接在部分入口 ⇒ 功能半失效**（`bead2fd` 的 P0 补漏，2026-11-18 实测） | — （无用户裁决：`bead2fd` 的直接缺陷，属该提交的收尾） | **现象（实测）**：作废掉一条期望值写错的判据后 `check` 读 9 PASS / 0 FAIL / 3 SKIP，但 `update --step 1 --status done` 照样执行那条已作废的判据 ⇒ `FAIL V1 ｜ expectContains 缺 "zh 键数=26"` ⇒ 整条指令「写对了却永远推不动」；`dedup` 同理会拿永远红的旧判据把「已完成」报成 not-done。**修法**：`activeCriteria` / `activeCriteriaById` 上移为**唯一来源**（文件末尾第二份定义删除 + 墓碑注释），`check` / `dedup` / `update --step --status done` 三个入口全部改从它取；步进补「全被 superseded ⇒ exit 21」恒绿防护 + `SKIP <id>` 回显。**用例 +3**（计数器证明「没跑」/ 全被 ⇒ exit 21 零跑 / dedup 仍 verdict=done），单文件 100/100。**变异探针 M1/M2/M3 各自精确红**（2 / 1 / 1 条），还原 sha 一致。**三环境 verify 194 文件 / 2867 用例同数全绿**。尺子坏一次：Vitest 4 已移除 `basic` reporter ⇒ 探针 Startup Error、0 用例却退出码 0，被 `ran === 0` 检查拦下（改 `--reporter=default` + 新增 Startup Error 判无效） | ✅ **已完成（2026-11-19，`c674111`）** |
| **5** | **非 deepseek provider 传 `auto`，会把字面量 `auto` 当模型 id 发给服务端**（2026-11-22 候选 2 收尾时顺带实测） | ✅ **已完成（2026-12-14，用户裁决取向 ①，`44836d7`）** | **取证（实测，不是推断）**：`.tmp-v56c-nondsdeek-auto.mts`（tsx 直跑 `resolveRuntimeProvider`）三档读数 —— `provider=deepseek, model=auto ⇒ 'deepseek-v4-flash'`（展开）/ `provider=ollama, model=auto ⇒ 'auto'` / `provider=openai, model=auto ⇒ 'auto'`（**原样透传**）；对照 `model=undefined ⇒ 'qwen3.6:27b-q4_K_M'`（按 provider 默认）。**为什么是缺陷而不是「按 K14 有意为之」**：K14 的纪律是「**非 deepseek 不做模型表校验**」（避免 `gpt-4o-mini` / `llama3` 被「未知模型」挡死），它的用意是**不拦合法模型名**，而不是「允许把一个不存在的 id 发出去」——`auto` 是 DeepSeek 专属预设，对 ollama / openai 无意义，原样透传的下场是服务端 400 + 用户看不懂（且 `priceFor('auto')` 已被 ②b 兜成屏上「成本不可用」，**两处症状都不指向真因**）。**三条修法取向（待裁决，不许夹带）**：① 非 deepseek 收到 `auto` ⇒ 启动期可读报错并给出「该 provider 的默认模型是什么 / 下一步敲什么」（与 ②a 的「责任方要指对」同口径）；② 静默改用该 provider 的默认模型（**否决取向**：静默替换违反 `common.ts` 写的「模型值不能静默替换，否则用户不知道自己在为谁付费」）；③ 只在文档里写「`auto` 仅 DeepSeek 可用」（最弱，但也是「至少别让人以为配错了」）。**做到哪算完**：三 provider 各一条用例（含否定面：合法模型名不被拦）+ 真 TTY 一条（`provider=ollama` + `--model auto` 屏幕上说的是「这个 provider 不支持 auto」而不是「成本不可用」） | ✅ **已完成（2026-12-14）**：取向 ① 落地（以下为登记原文，保留备查）——`resolveRuntimeProvider` 非 deepseek + `isAutoModel` ⇒ 可读报错 + exit 1（三问：`auto` 仅在 DeepSeek 下有含义 + 当前 provider / 该 provider 默认模型 / `concertoai --provider <p> chat -m <默认模型>` 与 `concertoai provider switch deepseek`）；**不静默改成默认模型**、**合法模型名照旧不拦**（K14 原意保住）。同族第二处（本轮读码发现）：chat 启动链 `maybeSwitchModel` 不看 provider 就把 `auto` 展成 deepseek 起始档 ⇒ 现在非 deepseek 不展开、交下游唯一解析点报错；`index.ts` 把 `--provider` 传给 `resolveStartupModel`。i18n `modelCmd.autoNotSupportedByProvider`（键数 28 → 29）。用例 +15（新文件 14 + 翻面 1）⇒ **204 文件 / 2957 用例**三环境同数全绿；变异探针 M1/M2/M3 精确红 6/2/1、还原 sha 一致；真 TTY base 23/23、m3 变异可见。**翻面旧否定面**：`provider-runtime-auto.test.ts` 拆两条（合法模型名不被拦 / `auto` 要拦） |
| **6** | **一批 spawn 真实进程的测试文件没抬 `testTimeout` ⇒ 全量随机红**（2026-11-25 候选 3 收尾时实测） | ✅ **已裁决**（2026-11-27：**逐文件加、不加全局 `testTimeout`**） | **现象（实测，不是推断）**：同一份代码连跑全量会**随机红**，红的全是 `Error: Test timed out in 5000ms`、**产品一行代码都没错**。三次实测（一次单进程满载、一次两全量并发、一次单跑对照）：① `tests/scripts/instruction-state-show.test.ts`「判据有 evidence 时显示 PASS/FAIL 与时间」（单跑 13/13 绿，6 次全量里第 4 次红）；② `tests/cli/doctor-readonly.test.ts` **三条同时红**（无 Key / `--metrics` / `--vscode`，单跑 6/6 绿）；③ `tests/scripts/githooks.test.ts` **三条同时红**（in_progress 提醒 / 提醒不入提交信息 / done 静默，单跑 20/20 绿）；④ `tests/scripts/instruction-state.test.ts`「exit 0 但输出缺 expectContains 标记 ⇒ exit 20」（单跑 100/100 绿）；⑤ `tests/cli/handoff-wiring.test.ts`「探针通电：`handoffPath(cwd)` 落在临时 home 内」/「`consumeHandoff` 给出 notice」/「未捕获异常 ⇒ ④ 栏异常退出」（单跑全绿）。根因是该类文件每条用例要起真实 Node/tsx/git 进程（单条 1–3s，有的连起多次），而 vitest 默认 `testTimeout` 是 **5000ms**，201 文件并发满载下不够。**已治 6 个**（`commander-errors` 既有 + 本轮 `c020a11` / `362fc83` / `3be4309` + 另 2 笔，照 2026-11-05 的先例加 `vi.setConfig({ testTimeout })`）；治完后**并发探针 4 次全绿**（2 轮 × 2 个全量同跑，比判据的串行环境更狠）。**⚠️ 本轮自己犯过一个错、必须留痕**：上一版这里写「全仓 11 个文件 spawn 真实进程、剩 9 个」——那个扫描只找 `spawnSync(process.execPath`，**漏掉了 spawn `git` / `npx` 的文件**（`githooks.test.ts` 就是这么漏的，而它在下一轮并发复现里咬出 3 条）。按宽口径（`spawn` / `spawnSync` / `execFileSync` / `execSync` / `execFile`）重扫：**19 个文件**，已抬阈值 **6 个**，剩 **13 个**（按 spawn 调用数降序）：`tests/agent/spawner.test.ts`(10) / `tests/cli/verbs-guard.test.ts`(4) / `tests/e2e/endpoint-unreachable.test.ts`(2) / `tests/e2e/missing-key.test.ts`(2) / `tests/workflow/preflight.test.ts`(2) / `tests/cli/auto-low-option.test.ts` / `check.test.ts` / `freeze.test.ts` / `help.test.ts` / `review.test.ts` / `tests/core/auto-approve.test.ts` / `suggestion.test.ts` / `tests/e2e/platform-e2e.test.ts`。**做到哪算完**：① 逐文件核对「是否真会在满载下超 5s」（不是见到 spawn 就加）；② 加阈值须照先例写注释说明「不影响断言强度」；③ 验收判据**不能是「跑一次全绿」**（本轮正是因此几乎把偶发红当成已修），要能归因：先用**并发探针**（两个全量同跑）证明「原文件会超」，再证明「加阈值后不再超」，各配单跑对照；④ **口径选择需用户裁决**：逐文件加 vs **全局** `testTimeout`（一处改动，但会掩盖真慢用例）；⑤ **另有一处不属超时类、抬阈值治不了**：`githooks.test.ts` 性能预算的 `delta < 300ms`（无状态 vs 有状态中位差），满载下两侧都会被拉长，本轮没观测到它红但风险在 | ✅ **已完成（19/19 收齐；收尾提交 `6189ccd` 是 **2026-12-02**——上一版这里写成 11-27，把「登记那晚」当成了「收尾那天」，已订正）：剩 13 个**逐文件核对**后 **4 个加、9 个不加**（不是见到 spawn 就加）。**满载取证**（判据要求的并发探针）：2 个全量同跑 ×2 轮 + **3 个全量同跑 ×1 轮**，共 7 次读数、每轮 202 文件 / 2931 用例全绿，按用例取最大耗时再与「它自己的逐条超时」算占用率。**加阈值的 4 个**（`vi.setConfig({ testTimeout: 30_000 })` + 注释写明满载读数与「不改判据」）：`tests/cli/auto-low-option.test.ts`（最慢 **4954ms / 99%**，5 条越 45%）、`tests/cli/help.test.ts`（`maybePrintWelcome` 两条此前**无**逐条超时，2272ms / 45%；同文件起真 CLI 的 8 条早就有 200s/300s）、`tests/workflow/preflight.test.ts`（`biome check + tsc --noEmit` 那条 2659ms / 53%）、`tests/e2e/platform-e2e.test.ts`（`npx.cmd` spawn 2407ms / 48%，4 次读数在 1414–2407ms 间漂）。**不加的 9 个**各有读数：`endpoint-unreachable`（14694–20794ms，但**本来就带 120s 逐条超时**，占 12–17%）、`missing-key`（7542ms，带宽 30s，占 25%）、`check`（2755ms / 240s，1%）、`review`（1643ms / 7%）、`auto-approve`（574ms / 11%）、`freeze`（273ms / 5%）、`spawner`（532ms，**带 10s 逐条超时**）、`verbs-guard`（105ms / 2%）、`suggestion`（2727ms 但**唯一慢用例本来就带 `{ timeout: 200_000 }`**，单跑 387ms）。**变异探针 4/4 命中、还原 sha 一致**：把每个文件的 `30_000` 改成 `100` ⇒ **恰好红在预料的那条**（auto-low「无子命令入口」/ help「首次（无标记文件）」/ preflight「自动生成文件组合…」/ platform-e2e「npx → npx.cmd」），还原后 16/28/16/3 条全绿。**⚠️ 本轮尺子坏过两次、都留痕**：① 探针读数第一版没剥 **vitest 4 汇总行的 ANSI** ⇒ 三格全读成 `绿=0 红=0`（差点把「读数坏了」当成「用例没跑」）；② 逐文件扫描**只认旧签名 `}, N)`**、漏了 `it(title, { timeout: N }, fn)` ⇒ 误判 `suggestion` 需要加，实际它**本来就有 200s**，已还原（`git diff` 为空）。**双环境 verify**：`CONCERTOAI_AGENT=concertoai-loop` 与 `LUMEN_LOCALE=en` 均 **202 文件 / 2931 用例**全绿（用例数不变——本轮只加配置，没加用例）；`verify-guard --id C6` 读数 `C6 OK 202 文件 / 2931 用例`（= verify exit 0 且与 README 同数）。执行日志：[`execution-log-20261127-v56c6.md`](../execution-log-20261127-v56c6.md)；踩坑记录：[`09-踩坑记录/2026-11-27-读vitest汇总行没剥ANSI与扫描只认旧签名，两次读成假数.md`](../09-踩坑记录/2026-11-27-读vitest汇总行没剥ANSI与扫描只认旧签名，两次读成假数.md)（含坑三「`biome check docs` 查 0 个文件仍 exit 0」+ 两处复核时同族再踩） |
| **7** | **`instruction-state` 的三条 verify 判据失败时把输出吞成一行「退出码=1」⇒ 红时不可归因**（2026-11-25 实测） | ✅ **已完成（2026-11-27，用户裁决：A → B → 升级判据 → 全量 verify，`--approved-by user` 授权 supersede C4a/b/c）** | **现象（实测）**：`check --step 4` / `update --step 4 --status done` 各红过一次（C4c / C4b），`.git/concertoai-instruction-evidence/` 里落盘的证据**全文只有两行**（`# cmd: …` + `C4c FAIL verify 退出码=1`）——`spawnSync` 抓到的 stdout/stderr 压根没往证据里写，于是「哪个用例红了 / 是超时还是断言 / 子进程起没起来」全都查不到，**只能靠我自己另跑 6 次全量硬撞**才定位到候选 6 那条超时。**为什么这算缺陷而不是「证据够用」**：判据的执行器本来就是「只认 exitCode」的自动化闸门，而**闸门自己不可诊断**时，唯一出路就是人工重跑 —— 本轮为此多跑了 **6 次全量（约 9 分钟）**，且中途两次「重跑到绿」几乎把偶发红当成已修。**修法取向（待裁决，不许夹带）**：① 失败时把输出尾部（如最后 40 行 + `FAIL` 行）写进 evidence 的 `digest`，成功时仍只留一行（否则证据文件体积爆炸）；② 只在 `r.status !== 0` 时才落盘 —— 成功路径不加负担；③ 判据源码在 `scripts/instruction-state.mjs`，改它属**工具行为变更**，须先有用户裁决（本轮只登记） | ✅ **已完成（2026-11-27）**：**A 层** `a8e1a11` 新增 `scripts/verify-guard.mjs` + `scripts/lib/signal-lines.mjs`（失败打「信号行 ≤8 条 + 尾部 40 行 + 总行数」，通过只打一行）；**B 层** `a5496cc` `digestOf` 失败时补信号行（仍 ≤300 字 + 剥 ANSI）、四处失败打印各给「证据全文：<logPath>」，`stripAnsi` 改为与 A 层共用一份实现；**升级判据** C4a/b/c → `superseded`（`--by C4a-g1/C4b-g1/C4c-g1 --approved-by user`，原判据留在 `doneCriteria` 作历史、`check` 时打 `SKIP`）。用例 **+18**（A 层 11 + B 层 7，`202 文件 / 2924 用例`）；**变异探针 14/14 命中、还原 sha 一致**（A 层 M1/M2/M3/M4/M5 + P1/P2，B 层 M6/M6b/M6c/M7/M7b/M7c/M8）。**新判据上线第一天就抓到真红**：`C4a FAIL verify 退出码=1` → 信号行直指 `× Formatter would have printed the following content`（我自己 `--write` 后又改了一处用例），改前这种红只会给「退出码=1」。端到端探针（临时状态目录、不碰真记录）8/8：屏上有路径、日志含 300 行全文、摘要含信号行且不是抄尾巴、≤300 字、无 ANSI |
| **8** | **`--followup --kind criteria` 无法声明 `mustBeTracked` ⇒ 新判据的「脚本已入库」这一层没被机械判定**（2026-11-27 候选 7 收尾时实测） | ✅ **已完成（2026-11-27，用户裁决：只加写入口、不新写判定逻辑；提交两笔：工具+用例 / 文档看板）** | **现象（实测）**：候选 7 把 C4a/b/c 换成 `node scripts/verify-guard.mjs --id C4x`，但 `cmdUpdateFollowup()` 构造判据时只写 `{ id, desc, check, expectContains: [], covers: [] }`——**没有 `mustBeTracked` 入口**，于是 `C4a-g1/C4b-g1/C4c-g1` 的 `mustBeTracked` 是 `undefined`。我原方案里写过「声明 `mustBeTracked: ["scripts/verify-guard.mjs"]`（换台机器就没了的东西不许当判据）」，这一步**做不到**。**风险等级：失败关闭、不是恒绿**——脚本没入库时判据会因「找不到文件」而红，不会假绿；但按 2026-11-08 那次事故的纪律（`docs/09-踩坑记录/2026-11-08-done不等于入库判据漏了缴库这一步.md`），「工作区绿 ≠ 交付可用」必须由判据自己覆盖。**修法（已落地，2026-11-27）**：给 `--followup` 加 `--must-be-tracked <path[,..]>`（可选参数，不传保持今天行为）——**只补写入口，判定侧一行没加**：`runCriterion` 早就会按 `mustBeTracked` 跑 `git ls-files --error-unmatch`、`digestOf` 早已会打 `未入库：<paths>`、`doneProof.tiers` 早已据此判 committed 档，缺的只是命令行表达不出来。类型口径抽成 `assertMustBeTracked`（载荷 `write` 与命令行共用一份，错误文案一字未改），**不传就不写这个键**（状态文件字节与引入前一致；写 `[]` 会让 committed 判定被读成「声明了但一条没覆盖」）。三处不许静默：无值 / 空项（`a,,b`）/ 非 `criteria` 形态同给 ⇒ 一律 exit 2 | ✅ **已完成（2026-11-27）**：用例 **+7**（G1 落进 doneCriteria / G2 未入库 ⇒ check exit 20 且 digest 锚定 `^未入库：scripts/\.never-committed-probe\.mjs（` 完整相对路径 / G3 已入库 ⇒ exit 0 否定面 / G4 空项 exit 2 且状态文件一字未改 / G4b 只写标志不给值 exit 2 / G5 note·step 同给 exit 2 / G6 不传则**没有**该键）⇒ **202 文件 / 2931 用例**，默认 + `LUMEN_LOCALE=en` 双环境同数全绿；**变异探针 4/4 命中**（M1 退回 4 键 ⇒ 红在 G1+G2；M2 空项静默过滤 ⇒ G4；M3 任何 kind 都收 ⇒ G5；M4 不传也写空键 ⇒ G6；**无多余红**），还原 sha `ac41139e611b3ea8` 一致；执行日志：[`execution-log-20261127-v56c8c6.md`](../execution-log-20261127-v56c8c6.md) |
| **9** | **`verify-guard` 通过时证据只有 213 字节 / 9 行 ⇒ 事后看不出「verify 真跑了多久」（空转绿的口子窄，但不是零）**（2026-11-27 候选 7 收尾时实测） | ✅ **已完成（2026-12-15，提交 `4047b44`）** | **现象（实测）**：`instruction-C4a-g1-20261127T211231-097-46952.log` 全文 9 行，正文只有 `C4a OK 202 文件 / 2924 用例`——这是**有意的设计**（「成功时只留一行，否则证据文件体积爆炸」）。**为什么不等于空转也是绿的**：`OK` 行里的两个数字是 guard **从子进程输出里解析出来的**，且必须与 README 相等（M4/M5 探针证明「不比对」「解析失败当通过」两种废实现都会被咬）；另外本轮补了**注入通电自证**（`--env LUMEN_LOCALE=en --cmd` 一个故意 exit 1 的探针 ⇒ 尾部读到 `LOCALE=en` / `AGENT=concertoai-loop`）。**残余缺口**：证据里没有「跑了多久」，若将来有人把 `--cmd` 配成一个假的快速成功脚本，读数仍要能对上 README 才绿（所以仍需先改 README 才可能假绿，代价可见）。**修法取向（待裁决）**：把耗时并进那一行（`C4a OK 202 文件 / 2924 用例（96.5s）`），既有「通过只一行」与 `toContain` 断言都不受影响，只 +1 条用例断言耗时为正数；但会让 guard 依赖时钟，是否值得需裁决 | ✅ **已完成（2026-12-15，提交 `4047b44`；修前 T1/T2/T3/T4/T6 红 ⇒ 修后 6 passed；M1/M2/M3 红 4/2/2、还原 sha 一致）**：① **只动 `instruction-state` 两处、`verify-guard.mjs` 一行不改**（通过行仍 `C9a OK N 文件 / N 用例`，不加耗时 ⇒ 12-07 判据第 2 条「guard 不因耗时判红判绿」自然满足）——`runCriterion` 记 `startedAt` / `durationMs` 并回传（只测子进程那段）、`writeEvidenceLog` 的 header 在 `# at:` 后加一行 `# durationMs: <毫秒>`；② **JSON 证据条目不写 `durationMs`**（不进 digest、不进 `pass` 判定）；③ 用例 6 条：T1 通过判据 header 有 `# durationMs: \d+` ／ T2 失败判据也有 ／ **T3 超时路径（`timeoutMs: 300` + sleep 4s）断言 `durationMs >= timeoutMs * 0.8 && durationMs <= timeoutMs * 3`**（240ms ≤ durationMs ≤ 900ms —— 下界不能是 0：否则「恒 0」也能过下界；上界取宽防满载时 spawnSync 结束略晚于 300ms 造成假红，同族「按规范做事反而假红」；不是只断 `\d+`）／ T4 **相对比较**（sleep 1500ms 的判据 `durationMs` 严格大于立即返回的判据——全案唯一碰数值的断言，咬「恒 0」废实现）／ T5 `verify-guard` 通过行行尾无耗时后缀 + 源码不含时钟调用 ／ T6 源码护栏：`durationMs` 不出现在比较语境；④ 变异探针 M1 删 header 行 ⇒ T1/T2/T3/T4 红（实测：T4 也从 header 读耗时）、**M2 `durationMs = 0` 恒零 ⇒ 红 T3（下界 0.8×timeoutMs 咬住）+ T4（相对比较）**、M3 拿 `durationMs` 做 `pass` 判定 ⇒ T4 + T6（实测：行为上 sleep 判据 fail）；⑤ 顺序：先用例跑红 → 改两处 → 探针 → 收尾 → 发版；**落地读数（2026-12-15）**：`4047b44`，用例 +6、全量 **205 文件 / 2975 用例**、三环境同数全绿（C4a/C4b/C4c OK） ｜ ⏸ **排后（2026-12-07 用户裁决：候选 9 排后，11 → 5 先做）**；**「guard 依赖时钟」这一点已落成文字**：取舍与三条判据见 [`09-踩坑记录/2026-12-07-guard把耗时并进读数会让判据依赖时钟.md`](../09-踩坑记录/2026-12-07-guard把耗时并进读数会让判据依赖时钟.md)（**按裁决不进 `AGENTS.md`**：它属取舍证据，不是「判定类护栏」的判据句）。该文结论摘要：耗时**可以**作为读数写进那一行，但**任何断言都不许拿它做比较**，guard 更不许因耗时长短判红判绿——「够久」只证明 CPU 忙过，不证明跑对了 |

| **10** | **落盘缺口：一次会话没新建执行日志（追加进旧那份）+ `CHANGELOG [Unreleased]` 从 5.4.0 起一直空着**（2026-12-06 用户报「最近很多天没有生成执行日志等」） | ✅ **本轮当场补**（文档类，用户已点名「不要忘了必要的文档」） | **现象（盘上事实，不是推断）**：① `dir docs\execution-log-*` 里最新的**文件名**是 `execution-log-20261127-v56c6.md`，而候选 6 收尾的提交 `6189ccd` 是 **2026-12-02 21:14** 的——那一晚只往 11/27 那份里追加（`mtime 12/02 22:27`），**按文件名扫日志的人看不到 12/02 做过什么**；② `CHANGELOG.md` 的 `[Unreleased]` 正文是「暂无未发布变更」，而 `git log 6189ccd --not v5.4.0` 有 **36 笔**提交、含 **3 项用户可见修复**（v5.6 候选 1 `/model` 文案 / 候选 2 `chat --model auto` 崩溃 / 候选 3 状态条 `¥`·括号·角色标签）。**为什么算缺陷而不是「写得不够勤」**：`AGENTS.md:151` 要的是**立即新建** `execution-log-YYYYMMDD-HHMMSS.md`（不是追加），`CHANGELOG.md` 顶部维护约定要的是「每个未发布变更先追加到 `[Unreleased]`」；**两条的共性更要紧——它们绿得看不出来**：`git status` 干净、看板全 ✅、verify 全绿，只有「按文件名找那次工作」的人才会发现它不存在（同族：2026-11-27 坑三 `biome check docs` 检查 **0 个文件**仍 `exit 0` = 跑了、成功了、作用域是空集）。**做到哪算完**：① 12/02 遗留先提交（踩坑记录入库 + 看板/日志里两处指向未入库路径的死链）→ `d066387`；② 新建今日日志 [`execution-log-20261206-1620.md`](../execution-log-20261206-1620.md)（含盘面读数表 + 两个形态的判据）；③ `[Unreleased]` 按 36 笔逐项对账回填，**只写能指到提交号的事实**（候选 1/2/3 进 `Fixed`，判定工具与测试稳定性进 `Changed`）；④ 看板登记本行 + 顶部「最后更新」。**未做（如实记）**：没有加「执行日志必须按会话新建」的机械判据——要先定义「什么算一次会话」（开机到关机？一条指令？），本轮不夹带 | ✅ **已完成（2026-12-06）**：见 `execution-log-20261206-1620.md` |

| **11** | **文档里的相对链接可以指向不存在的文件，而没有任何东西会红**（2026-12-06 本轮收尾时实测） | ✅ **已完成（2026-12-07）** | **取证（只读扫描 `.tmp-20261206-deadlinks2.mjs`，可重跑）**：全仓 **366 个 `.md` / 330 条本地链接**核验（已排除 `.tmp-*`、`node_modules`、`dist`，剥围栏代码块，并把 `src/x.ts:22-40` 这类行号引用还原成文件再判；脚本末尾有「一条本地链接都没核到 ⇒ 作用域空集，读数无效」的 fail-closed 判据）⇒ **死链 177 条**，分布：`docs/07-测试报告.md` **86**、`docs/08-审查记录/REVIEW-*.md` **55**、`docs/03-开发计划与任务/archive/*` **35**、**活看板 `docs/03-开发计划与任务/TASKS.md` 1 条**（`L125 -> ../../09-踩坑记录/2026-11-13-长任务撞50轮上限中途退出.md`，而该文件**真实存在**——写成 `../../` 比 `../` 多退了一级；**链接文本读起来完全正常，只有真的解析路径才露**）。`AGENTS.md` / `README.md` / `CHANGELOG.md` 实测 **0** 条。**为什么成族**：绝大多数是「当成从仓库根写」——文件在 `docs/` 下却写成 `tests/model/client.test.ts` 这种根相对路径，**少一级 `../`**；与 `2026-11-07-search_content传单文件路径静默零命中` 同属「路径形态看着对、解析出来不存在」。**危害**：读者点进去 404，而作者以为「我给过出处了」——比没写链接更坏（它把「有出处」这件事变成了假话）。**两条修法取向（待裁决，不许夹带）**：① **只判活文档**（`AGENTS.md` / `README.md` / `CHANGELOG.md` / `docs/03` 看板 / `docs/05` 手册 / `docs/12`）⇒ 先修那 1 条 + 新增 `tests/docs/doc-links.test.ts`；历史归档与测试报告**只报不判红**（176 条在历史文档里，一次性全修会改掉「历史原样」，且它们不是给人导航用的）；② **全仓判红** ⇒ 要先批量修 177 条，改动面大且会动到已归档的审查记录（与「不重建原件」的纪律相冲）。**建议 ①**，但**须用户裁决范围**。**用户裁决（2026-12-07）取 ①**：只判活文档 + 修那 1 条；理由「② 全仓判红要批量修 177 条、动已归档审查记录，与『不重建原件』相冲」。另裁 3 条口径：`THIRD_PARTY_NOTICES.md` **纳入**（生成物，10 条链接全指向已入库的 `LICENSES/*.txt`，干净 checkout 不假红，纳入后「生成器改名而文档没重生成」会红）、`docs/13`/`docs/14` **不纳入**（0 链接、方法论/机制类）；D3 下限 60 认可，但**报错必须写「local=N，下限 60，若正常删了文档导致 local 下降，请同步调 D3 下限」**（不是只报一句 `local < 60`）；M5「预期仍全绿」必须写进用例注释（真实样本 0、删 `stripFences` 时 **D2 仍绿**、抓它的是 D4 的 fixture）——否则下次有人看到 M5 全绿，会以为「`stripFences` 没用、可以删」 | ✅ **已完成（2026-12-07）**：`scripts/lib/doc-links.mjs`（唯一口径）+ `scripts/check-doc-links.mjs`（只读入口，退出码 0/1/2/3 四档可分）+ `scripts/lib/doc-links.d.mts`（让 strict TS 能 import `.mjs`，先例 `cost-gate.d.mts`）+ `tests/docs/doc-links.test.ts`（**11 条**：D1a/b/c、D2、D3、D4、D5a/b + 解析层 3 条）。**活文档读数为 `19 文件 / local=73 / dead=0`**；`--scope=all` 兜底为 `367 文件 / local=330 / dead=176`（176 条全在历史文档：`07-测试报告` 86 / `08-审查记录` 55 / `archive` 35）。**变异探针 M1–M5 全部按预期、还原 sha 一致、还原后 11/11 复绿**：M1 真文档改回 `../../` ⇒ 只红 D2；**M2 `exists` 恒 true（叠加 M1 的坏链接）⇒ 只红 D4、D2 变绿**（证明「M1 有牙」靠的是 D2 而 D4 是第二道）；**M4 链接正则永不匹配 ⇒ 红 D3+D4、D2 仍绿**（这正是 D3 存在的理由）；**M5 `stripFences` 变恒等 ⇒ 红 D4 + 其单测、D2 仍绿**。**D4 上线第一天就抓到实现里的真缺陷**：`isExternalTarget` 原先把 `src/x.ts:22-40` 判成外链（`EXTERNAL_RE` 允许 scheme 里带 `.` ⇒ `src/x.ts:` 被当成 `scheme:`），使 `normalizeTarget` 里剥行号那段成为死代码；改成「先 normalize 再判外链」后 `local` 从 4 变回 5。**尺子坏过一次、已留痕**：探针读取器第一版只抓 `D*` 开头的用例名，M5 明明红 2 条却只报 1 条 ⇒ 改成「抓全部失败名 + 与汇总行的 `N failed` 对数，不一致即判读数无效」。三环境 verify：**203 文件 / 2942 用例**同数全绿（README 已回填）。执行日志 [`execution-log-20261207-0205.md`](../execution-log-20261207-0205.md) |

| **12** | **`instruction-state write` 覆盖一条 `done` 记录时不入历史（审核轨迹断档）**（2026-12-14 候选 5 收尾时实测） | ✅ **已完成（2026-12-15，用户裁决取向 ① + `kind` 复用 `instruction-archived`，`3ab67e5`）** | **现象（实测，不是推断）**：候选 11 收尾 `update --set-status done` 之后，候选 5 的 `write` 把记录整体覆盖——`.git/concertoai-instruction-history.jsonl` 里**查不到**这次覆盖（最后三条 `instruction-archived` 仍是 2026-12-07 的；12-14 只有两条 `criteria-supersede`）。根因在 `cmdWrite`：只有 `loaded.data.status === 'in_progress'` 时才会 `appendHistory({kind:'instruction-archived'})`（并要 `--on-conflict abandon`），`done` 记录直接落盘覆盖 ⇒ 上一份记录（含 `doneProof` / 证据）无声消失。**为什么算缺陷**：`instruction-state` 的立身之本是「别把做完的活再做一遍」+「历史可审计」；`done` 恰恰是最需要留痕的状态。**三条修法取向（待裁决，不许夹带）**：① 覆盖非 `in_progress` 记录时也 `appendHistory`（`kind:'instruction-superseded'`，含 status/doneProof 摘要）；② 覆盖 `done` 记录须显式 `--on-conflict abandon`（与 `in_progress` 同口径）；③ 只在看板记一句「已知边界」（最弱）。**做到哪算哪**：改 `scripts/instruction-state.mjs` 属**工具行为变更**，须先有用户裁决 + 用例与变异探针（覆盖 `done` 后历史里能查到旧记录；不覆盖时历史字节不变）。执行日志 [`execution-log-20261214-2213.md`](../execution-log-20261214-2213.md) | ✅ **已完成（2026-12-15，`3ab67e5`）**：`cmdWrite` 不论旧 status 都先归档再覆盖（`kind` 复用 `instruction-archived`；`status` 取真实值；`done` 附 `doneProof` 摘要 `at/head/reason/tiers` 且不含逐条 criteria；`blocked` 附 `blockedReason`；`in_progress` 分支原样不动）。新用例 `tests/scripts/instruction-state-write-archive.test.ts` **7 条**（done / doneProof 摘要 / blocked 真值 / abandoned / 连续覆盖累积 / **否定面**首次 write 不写空壳 / in_progress 不回归）；既有 127 条不回归。**变异探针 M1/M2/M3 精确红 5/3/7、还原 sha 一致**（M3 如实记：每条用例首次 write 都被污染，故不止 T6 红）。三环境 verify **205 文件 / 2964 用例**同数全绿（`C12a/C12b/C12c OK`）；README 读数已回填 2964/205；docs/12 §3.3.1 补口径；执行日志 [`execution-log-20261215-0203.md`](../execution-log-20261215-0203.md) |

| **13** | **`instruction-state` 的 `expectContains` 比对含 ANSI 的原始输出 ⇒ plain 文本断言恒假红**（2026-12-15 候选 12 收尾实测） | ✅ **已完成（2026-12-15，用户裁决取向 ①，`85421d2`）** | **现象（实测，不是推断）**：本轮 C1/C2 的 `expectContains` 写的是 `"Test Files  1 passed"` / `"Test Files  2 passed"`，而 vitest 实际输出里 `Test Files` 与 `1 passed` 之间夹着 ANSI 转义（`\u001b[2m…\u001b[39m`）⇒ `output.includes(s)` 恒不命中：`dedup` 报 `verdict=not-done`，而单跑 7/7、既有 127 条全绿（退出码 0）。`digestOf` 会 `stripAnsi`，但**判定用的 `missing` 没剥**（`runCriterion` 里 `output.includes(s)` 直接比原文）⇒ 同一份输出「摘要无 ANSI、判据不命中」。**为什么算缺陷**：判据是机械闸门，写判据的人按屏幕上的可见文本抄期望值是最自然的写法；可见文本与判定文本不一致 ⇒ 假红（与「按规范做事反而假红」同族），且这类假红只在读 `digest` 时才看得出来。**三条修法取向（待裁决，不许夹带）**：① `runCriterion` 比对前先 `stripAnsi(output)`（与 `digestOf` 同一份实现，判定与摘要同源）；② 只在文档里要求判据命令自带 `NO_COLOR=1`（靠写判据的人记住，不改工具）；③ 不改工具，但把本轮 C1/C2 的 `expectContains` 用 `--supersede-criterion --approved-by user` 换成带 `NO_COLOR=1` 的判据（只补本轮，不治将来）。**做到哪算完**：改 `runCriterion` 属工具行为变更，须用户裁决 + 用例（带 ANSI 输出仍能命中 plain 期望；否定面：真缺期望仍 fail）+ 变异探针 | ✅ **已完成（2026-12-15，`85421d2`）**：`runCriterion` 先 `plainOutput = stripAnsi(output)` 再比 `missing`（与 `digestOf` 同一份实现；只剥输出侧，`run.output` 仍原始带色、证据全文原样落盘；期望值按屏幕可见文本写）。新用例 **5 条**（T1 带色命中 / T2 否定面缺期望仍 exit 20 / T3 带色 OK 但 exit(1) 仍 exit 20 / T4 终态入口同源 / **T5 证据全文保留原始带色——M3 的断言落点**），修前 T1/T4/T5 红、修后 5 passed，该文件 114 → 119 条全绿。**变异探针 M1/M2/M3 精确红 3/2/1（M3 恰好只红 T5）**、还原 sha `00909182ceff321b` 一致、基线 119/119。三环境 verify **205 文件 / 2969 用例**同数全绿（`C13a/C13b/C13c OK`）；README/CHANGELOG 读数已回填 2969/205；docs/12 §4.2 补口径。**如实记**：本轮 `write` 覆盖候选 12 的 done 记录时新版 `cmdWrite` 自动归档（history 第 19 行 `status=done`）⇒ 候选 12 当场自证。执行日志 [`execution-log-20261215-0322.md`](../execution-log-20261215-0322.md) |

**这两条当初为什么没塞进 v5.6**：v5.6 的口径是「`/model` 四块的文案进词典」。候选 2 要动**启动链路**，
候选 3 的数据源在**状态条组件**——两者都会把「i18n 收尾」变成「顺手改启动流程与 UI 组件」，
改动面失控且验收判据完全不同。**发现就登记，不夹带**。
（后续：候选 2 已于 2026-11-22 单独立项做完，四层提交见上表；候选 3 已于 **2026-11-24** 做完
（`3ee9125` ① 单位 / `1401a2f` ② 括号 / `5b0a60f` ③ 消息标签），仍在「本轮所有 PTY 读数里都出现过」
而**当时未夹带**——顺带把它的拼接点**定位到了行**：
`StatusBar.tsx:61` 硬编码 `¥` 又追加本地化的 `yuan` 后缀（zh='元' ⇒「¥0.0000**元**」、
en='¥' ⇒「¥0.0000**¥**」，重复的是货币单位/符号），`:60/:63/:71` 的全角括号 `（…）`
也硬编码在同一批模板里；消息标签在 `App.tsx:275`（`你` / `助手` / `工具`）。
即候选 3 的「需先定位拼接点」已不再是待办，剩下的是**取哪一种单位策略**的裁决
（该裁决与三笔落地见上表第 3 行：甲方案 —— `¥` 收进 `costValue`、括号交 `status.paren`、
标签交 `ui.role*`）。
候选 5 为 2026-11-22 新发现的缺口，只登记未修。）

---

## 🆕 v5.3 待办裁决（2026-11-13 用户裁决，**明天开工，每条任务先 `instruction-state write` 登记**）

> 来源：[`REVIEW-v5.2-self-review-2026-11-13.md`](../08-审查记录/REVIEW-v5.2-self-review-2026-11-13.md) §十遗留表 + 2026-11-13 用户新增第 4 条（源自 `logstat` 撞轮数上限的实战经历）。
> **裁决已下，明天不再重议**。四条各自的口径见下表；做第 1 条与第 4 条，第 2 条观察、第 3 条不动。

| # | 事项 | 用户裁决 | 口径（做什么 / 做到哪算完） | 当前状态 |
|---|---|---|---|---|
| **1** | `doctor` 的 v3 分支「写不写盘」行为不统一 | ✅ **做** | 诊断命令**永不写盘**。现状：缺 Key 时 `doctor` 会经 `loadConfig` 把 v3 配置**迁移成 v4**（config 变 schemaVersion=2 + 生成 `.v3.bak`）；带 Key 时停在只读检查。同一个命令、同一个机器，配置变不变取决于有没有配 Key —— 用户视角无法预期。**注意**：迁移逻辑本身正确且是启动期必需行为，只改「诊断路径不得触发写盘」，不许动 `loadConfig`/`migrateV3ToV4` 的语义 | **N1 已完成**（`944c115`）：三输入（无 Key / `--metrics` / `--vscode`）零写盘 + 双环境 verify 184/2760 同数全绿 |
| **2** | `/approvals` 无「导出」能力 | ⏸ **观察真实需求** | 不提前做。等真实审计场景出现（有人要求落成文件 / 跨会话汇总）再议 | **未开工**（按裁决「观察真实需求」，不提前做） |
| **3** | `resume-error` 的 `unreadable` 分支无真机覆盖 | ⛔ **已知边界，不动** | Windows 上权限错误难稳定造，单测已用构造的 `EACCES` object 覆盖；接受这一档证据缺口，不再投入 | **不动**（已知边界，接受这一档证据缺口） |
| **4** | **退出时没有交接单**：做完了没 / 卡在哪 / 下一步跑什么，只存在于对话里 | ✅ **做**（2026-11-13 用户裁决新增，与第 1 条并列） | 一次任务有四种退场：正常收尾 / 撞 `MAX_LOOP_TURNS` 被动截断 / Ctrl+C（`interrupted`）/ 异常退出。**现状只有「主动收尾」这一支会留说明，且靠自觉**；其余三支只留会话 JSONL，用户下次进来得翻对话历史才知道做到哪、哪几条验收没跑（实例：`logstat` 一轮在「功能实现 + 前 3 条验收」后被 50 轮上限截断，用户靠手工补跑剩 4 条才闭合，见 [`09-踩坑记录/2026-11-13-长任务撞50轮上限中途退出.md`](../09-踩坑记录/2026-11-13-长任务撞50轮上限中途退出.md)）。**口径：退出时无条件写 `handoff.md`**（落在**用户工作目录**，与 `~/.concertoai/sessions/` 的会话记录分开），四栏必填、不得留空：① **做到哪一步**（已完成 / 进行中，最后落盘的文件）② **验收过了哪些、没过哪些**（逐条列，不许写「基本通过」）③ **下一步该跑什么命令**（可直接复制粘贴，逐条）④ **为什么退出**（正常收尾 / 轮数上限 `n/N` / 用户中断 / 异常 —— 四种用**可区分的标识**，不得共用一句话）。**下次进入先读 `handoff.md`**，作为接续上下文注入。**注意**：与第 1 条不是同一件事——handoff 是「任务收尾产物」，不是「诊断命令的副作用」；第 1 条改完别把 handoff 的写盘顺手关掉。**验收要求（双向 + 换环境）**：四种退场各跑一次并**逐分支把整段输出读一遍**（`AGENTS.md` 同屏自洽条款）；否定面精确到句子（正常收尾的 handoff **不得**出现「被截断 / 达轮数上限」）；Ctrl+C **必须走同一条收尾函数**，不许只在 `process.exit` 前塞一句；`LUMEN_LOCALE=en npm run verify` 换环境复跑并**记录两环境用例数** | **N4 已完成**（`1e85244` + 文档 `204dd30`）：四出口写四栏交接单 + 落点方案 B；真机已验「上次交接：正常收尾（1 小时前）」+ 完整路径 |
| **5** | **交接单目录无界增长**（A 轮登记的「已知边界 B4」→ 2026-11-15 用户裁决赛转为任务） | ✅ **做**（2026-11-15 用户裁决，把 A 轮登记的「已知边界 B4」转为任务） | **现象（实测）**：A 轮把「本那份交接单被覆盖」修好了，但那只守**内容**；**目录增长**它天生看不见。根因是每个 UI 用例各自 `mkdtemp` 一个 cwd 再渲染真 `App`，`handoffPath(cwd)` = `os.homedir()/.concertoai/handoffs/<cwd 末段>-<hash>` —— **每个用例都写对了自己那份，写的是同一个全局根**，于是每跑一次全量 **+43 个目录**（本机累计 1162+）。这属「测试写到真实 home」的第 4 次（前三次 reflections / hints / metrics 都是事后补开关）。**落地两半**：① **治新增**——`tests/setup.ts` 加套件级默认隔离，把 `HOME` **与** `USERPROFILE` 两侧都钉到一次性临时目录（只钉当前平台那侧 = 换平台静默失效），配**三层 canary 自证**（`os.homedir()` 即临时目录 / `handoffPath(cwd)` 落在其内 / 模块加载期常量 `DEFAULT_CONFIG_PATH` 落在其内——第三条是**唯一**能钉住「env 早于 `config.ts` 被 import」的顺序判据），另加 `tests/cli/test-isolation.test.ts` 静态 import 钉顺序；守卫从「守一个文件」扩到「守根目录」，新增目录**必须能归因**才放行（交叉核验：会话 id 形状合法**且**真实 `sessions/` 下真有 `.jsonl`——实测测试自己就能造出形状合法的 id，只查形状会免罪）；② **治存量**——新增 `concertoai handoff list / prune`（`--yes` 才真删，默认 dry-run；两条判据「项目路径已不存在 + 无真实会话 id」，**证据优先**：带真实会话 id 即使项目没了也保留）。**验收读数**：三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）均 **189 文件 / 2816 用例**同数全绿，且**三次全量跑完真实 home 的 `handoffs` 目录增量均为 0**（1248 → 1248）；变异探针 **M1–M5 全部按预期红**（拆隔离 / 只钉一侧 / 归因退回只看形状 / `classifyAddedDirs` 恒放行 / env 晚于 config 加载——M5 定向复跑确认红的是**第三条** canary，报错原文点名 `DEFAULT_CONFIG_PATH`）。**如实记录一处惰性**：`LUMEN_LOCALE=en` 对新的 handoff 文案用例是**惰性的**（`currentLocale` 默认 `zh`，仅 CLI 启动 `setLocale` 才跟随 env），它对模块级 locale 泄漏仍有防护价值，但**不能**当作「handoff 文案已跨语言验证」的证据——该欠账已登记为候选 5 | ✅ **已完成（2026-11-15，`fb07ee5` / `1883aa7` / `2ee5ce0`）**：三环境 verify 均 **189 文件 / 2816 用例**同数全绿；真实 home `~/.concertoai/handoffs` 增量 **0**（1248 → 1248）；M1–M5 全部按预期红；提交按依赖拆三笔（i18n → handoff-prune → 测试隔离），每笔单独 typecheck 可过 |

**第 1 条为什么值得单独发一版（而不是塞进下个版本随手改）**：它是「诊断命令有副作用」这一类问题的第一个实例。
判据一句话：**跑一次只读命令，用户机器上的文件不该变——变没变不能取决于环境里有没有某个变量。**

**第 4 条为什么和第 1 条同批做**：两条是同一句话的两面 —— ① 该变的文件，不该因为「环境里少了个变量」就不变；② 该留下的文件，不该因为「退场方式不同」就没留。前者约束**副作用别乱发**，后者约束**产物别乱丢**。

---

## 🆕 v5.1 进度（低风险自动放行 + 多步进度）

> 计划：[`v5.1-dev-plan.md`](./v5.1-dev-plan.md) · 任务书：[`v5.1-dev-tasks.md`](./v5.1-dev-tasks.md) · 基线 v5.0（170 文件 / 2567 用例）· 执行日志：[`execution-log-20261110-2213.md`](../execution-log-20261110-2213.md) / [`execution-log-20261111-0015.md`](../execution-log-20261111-0015.md) / [`execution-log-20261112-032426.md`](../execution-log-20261112-032426.md) · 报告：[手工测试](../07.5.1-手工测试报告-v5.1.md) / [自审](../08-审查记录/REVIEW-v5.1-self-review-2026-11-11.md)

| 里程碑 | 任务 | 进度 | 状态 |
|--------|------|------|------|
| **T1 auto-low** | T1.1 判定纯函数 ✅ · T1.2 双入口接线 ✅ · T1.3 集成用例 ✅ · T1.4 会话标志记录 ✅ | **4/4** | ✅ **完成**（2026-11-11） |
| **T2 步序** | T2.1 `LoopEvent.stepIndex` ✅ · T2.2 UI「第 N 步」✅ | **2/2** | ✅ **完成**（2026-11-10） |
| **T3 收尾** | T3.1 文档同步 ✅ · T3.2 双环境 verify + 手工测试报告 + 自审报告 ✅ · **发布门 12 降级说明行 ✅（fcc60c9）** | **3/3** | ✅ **完成**（2026-11-12） |

**关键裁决**：`--auto-low` 只放行 `degraded === false && level === 'low'` 的 **edit**；medium 本版不做；shell 不纳入、走 allowlist；开关状态不进 config，只记进 `.git/` 下的会话状态记录（只写不读）。见 ARCHITECTURE **D93** / **ADR-052**。

### ✅ 发布门第 12 条（2026-11-11 用户裁决新增）：降级时必须说话 —— **已于 2026-11-12 修复转绿**

> 来源：v5.1 自审报告 [`REVIEW-v5.1-self-review-2026-11-11.md`](../08-审查记录/REVIEW-v5.1-self-review-2026-11-11.md) §五 N5。用户裁决：**这不是待办，是发布门第 12 条，明天修，修完再发 v5.1**。
> 修复提交：`fcc60c9`（`degradeNotice` 纯函数 + `PLAIN_DEGRADE_NOTICE_KEYS` 同源表 + plain 卡说明行）；证据：[`execution-log-20261112-d12.md`](../execution-log-20261112-d12.md)

| 项 | 内容 |
|---|---|
| 编号 | **发布门 12**（追加到 [`v5.1-dev-tasks.md`](./v5.1-dev-tasks.md) 的 11 条发布门之后） |
| 状态 | ✅ **已转绿（2026-11-12）** — 六条判据实测全部成立，见下方「验收结果」 |
| 现象 | 用户加了 `--auto-low`，遇到分析降级（`config-off` / `non-tty` / `ci` / `error` 四种）时**仍然弹框**，而界面上**没有任何「本次分析已降级 ⇒ 仍按常规确认」的字样** ⇒ 用户无法区分「开关又坏了」与「开关生效但不适用」，只能怀疑自己敲错 |
| 为什么阻塞发布 | v5.1 的主卖点就是「少按一次 y」。本轮已修掉「开关被父命令吃掉 ⇒ 值丢了」（`19b6c0a`），但**「生效了却不适用」这个版本仍然没有解释**——用户装上新版后的第一感受可能依然是「这开关没用」。一个自己解释不清自己行为的安全特性，不能发 |
| 判据（修完必须全绿） | ① 四种静默降级各给**可区分**的说明行（不是笼统一句），来源是 `approval-text.ts:125` 的 `PLAIN_DEGRADE_REASONS = {'config-off','error','non-tty','ci'}`；② 说明行在 plain 卡上**必须可见**（与 `approval-text.ts:437-441` 的 `huge-diff` 如实告知行同构——那个已经是现成范本）；③ **否定面**：`degraded === false` 的 high/medium 弹框**不得**出现「已降级」字样（否则等于对所有弹框都说「分析坏了」）；④ 文案不含「安全」/`safe`（延续发布门 6）；⑤ 真机 PTY S2 帧里能抓到该文案（探针先自证 `mockHits > 0`）；⑥ 双环境 verify 全绿且两环境用例数都记录 |
| 已核实的事实（省明天重新查） | `DegradeReason` 类型有 6 个成员（`approval-insight.ts:39`），但生产路径只产出 5 个：`huge-diff`（`:284`，**已说话**）、`error`（`:322`）、以及 `resolveEnvironment` 给的 `config-off`/`ci`/`non-tty`（`:327-337`，**全静默**）。**`'timeout'` 是死成员**——`degradedInsight()` 三个调用点没有一个传它（超时落在 `impact.status`，见 `impact-scan.ts:417`）；写穷举 switch 时会多出一个永不命中的分支，别顺手给它编文案 |
| 关联 | 与 v5.0 M2 的 `huge-diff` 如实告知同源；不涉及 `decideAutoLow` 判定逻辑，**只改呈现层**，安全命门保持不动 |

**验收结果（2026-11-12，六条判据逐条实测）**

| 判据 | 落点 | 实测 |
|---|---|---|
| ① 四种各可区分 | `PLAIN_DEGRADE_NOTICE_KEYS` + `degradeNotice()`；测试断言每条的**辨识词**且四条**互不相同** | ✅ 16 条用例绿；变异 M1（四条映射成同一句）⇒ 红在指定的 2 条 |
| ② plain 卡上可见 | `renderPlainLines` 在标题与详情之间插 `notice` 行 | ✅ 行序 `title → notice → detail → buttons`；变异 M3（挪到 detail 之后）⇒ 红在行序与位置两条 |
| ③ 否定面 | `degraded === false` / `insight=null` 都不得出现该结论 | ✅ 三条否定用例；变异 M2（无条件输出）⇒ 红在三条否定面 |
| ④ 不含「安全」 | zh/en 双侧文案 | ✅ 变异 M5（写成「已安全降级」）⇒ 红在文案纪律那条 |
| ⑤ 真机 PTY | `scripts/pty-drive-v51.mjs` S2 新增 ④（`config-off` 成因 + 结论）；S3 新增真机否定面 | ✅ S1–S4 全 PASS；变异 M6（删掉 notice 行并重建 dist）⇒ S2 精确红在 ④，其余三条仍绿 |
| ⑥ 双环境 verify | — | ✅ **177 文件 / 2665 用例**（默认 zh）/ **177 / 2665**（`LUMEN_LOCALE=en`）同数全绿 |

---

## 🆕 v5.2 待办（v5.1 自审发现的遗留，2026-11-11 登记）

> 来源：v5.1 自审报告 [`REVIEW-v5.1-self-review-2026-11-11.md`](../08-审查记录/REVIEW-v5.1-self-review-2026-11-11.md) §五。**N5 已升级为 v5.1 发布门第 12 条（见上），不在此列**。以下四条不阻塞 v5.1 发布，按优先级排队。
> 全部**已核实根因**（不是「感觉有问题」），修的时候不用重新查。

| 编号 | 级别 | 状态 | 问题 | 根因（已核到行） | 建议修法 |
|---|---|---|---|---|---|
| **N2** | **P2 审计缺口** | ✅ **完成**（2026-11-13） | ~~自动放行只活在屏幕上~~ ⇒ 已把结论记进会话记录（`ChatMessage.approval?: 'auto-low'`）+ 新增 `/approvals` 查询入口 | 原根因：留痕走 `setNotice` 单行槽位；会话 JSONL 无任何 approval 字段。**否决了「独立会话事件行」方案**：`read()` 不校验 role ⇒ 会污染 API 投影 | 已落地：传递链 `autoLowApprove → ApprovalRequest.autoLow → ToolResult.approval → loop 条件展开盖戳`；`/approvals` 纯函数汇总；`toApiMessages` 白名单投影不泄漏（行为+源码双护栏）。**证据**：35 条用例（7 盖戳 + 13 命令 + 5 端到端 + 10 既有）+ 3 根探针（M1 无条件盖戳红 4 条 / M2 投影展开红 2 条 / M3 删 `request.autoLow` 红 3 条） |
| **N1** | **P2 文案错** | ✅ **完成**（2026-11-13，含手工验收补完） | ~~`doctor` 把「无配置」说成「配置仍为 v3 格式」并同屏自我打脸~~ ⇒ 三种状态分开说 | 原根因：`migrated` 只表示「现在是 v4 形状」，文件不存在时 `readFile` 抛错被当成「是 v3」 | 已落地：`MigrationIntegrity.configExists`（方案 A，`migrated` 语义不动）+ `doctor` 存在性优先三分支 + `migrationNoConfig` 文案。**证据**：+3 用例（含否定面「无 config 时不得出现『配置仍为 v3 格式』」），探针 M4 回退判断 ⇒ 红。**手工验收补完（2026-11-13）**：真机发现 v3 待迁移分支第二行仍说「无需备份（…config 一开始就是 v4 格式）」，与第一行互相否认 ⇒ 新增 `migrationBackupPlanned` + 1 条双向用例，探针 M7 ⇒ 精确红（见 09-踩坑记录/2026-11-13-修同屏打脸只修了被截图的那一句.md） |
| **N6** | **P2 边缘路径** | ✅ **完成**（2026-11-13，手工验收发现） | ~~`chat -r` 敲错 id 甩 Node 堆栈~~ ⇒ 三种失败分开说人话（id 不合法 / 没有这个会话+最近 5 个真实 id / 读取失败说原因），并给下一步 `chat -l` | 直接原因：`-r <id>` 是裸 `store.read()`，ENOENT 冒到全局 unhandledRejection ⇒ 打印堆栈；`pickSession()`（不带参）有 empty 分支，带参路径没有。深层：**退出码 1 + 自己退出被当成「边缘路径已覆盖」**——而这条路径是 `/approvals` 的唯一入口，id 手抄必错 | 新增 `src/cli/resume-error.ts` 纯函数层 + `readSessionOrExit` 接线 + `isValidSessionId` 提为唯一判定源。**证据**：+11 用例（含否定面 EACCES≠不存在、不含 `at async`）+ 探针 M8 精确红 2 条 + 真机三条路径实测；见 09-踩坑记录/2026-11-13-恢复会话敲错id把堆栈当提示.md |
| **N3** | **P3 文案** | ✅ **完成**（2026-11-13） | ~~`--help` 里维护者术语「不扫影响面」~~ ⇒ 改为「判定很快，不额外扫描影响范围」 | `skipImpact: true` 是实现细节，不该出现在用户帮助里 | 两入口各一条用例；探针 M5 改回术语 ⇒ 红 |
| **N4** | **P3 文案** | ✅ **完成**（2026-11-13） | ~~刻意不持久化但 `--help` 零指引~~ ⇒ 补「本开关刻意不持久化，想长期免审批 shell 用 config.allowlist」 | 手册写了理由，帮助里一个字没有 ⇒ 用户以为开关坏了 | 两入口各一条用例；探针 M6 删指引 ⇒ 红 |
| **G1** | **P3 发布冒烟** | ✅ **完成**（2026-11-13） | ~~没跑过 `npm i -g` 全局安装态冒烟~~ ⇒ **已补并脚本化**：`scripts/smoke-install.mjs` 重写（原版有 3 个问题：要求 cwd 已有 `.tgz`、结束 `unlinkSync` 删仓库真实 tarball、零断言只 `console.log`），现支持 `--registry <ver>` / 默认本地 tarball / `--keep`，退出码 0-1 | v5.1.0 发布时只验证了「代码进没进包」，没验证 bin 垫片（发布日志里恰有 `bin[...] script name was cleaned` 两条告警） | **实测：本地 tarball 与 `--registry 5.1.0` 双模式各 6/6 全绿、退出码 0**；断言 = ⓪探针通电（两垫片存在非空 + 安装包 version）①`concertoai --version` ②`ccai --version`（第二入口，旧脚本从没测过）③`chat --help` 含 `--auto-low` 且不含 `--bogus` ④a`--auto-lo` exit 1 且有建议 ④b`--bogus` exit 1 且**不瞎猜**；变异探针 M1/M2/M3 各自红在指定判据；反向自证 `--registry 9.9.9-nope` ⇒ exit 1、坏参数 ⇒ exit 1 |

> 优先级：**N2 > N1 > N3/N4**。~~**G1（全局安装冒烟）插在 N2 之前做**——它是一次性 10 分钟的验证，却能证明「用户装到的命令真的能跑」。~~ **G1 已于 2026-11-13 完成**（脚本化 + 双模式 6/6），故「v5.1.0 已发布」的证据边界已补到 **⑤bin 装进 PATH 后可执行**：
> - ④ 已进 registry 且线上可查可用（2026-11-12 四步复核）
> - ⑤ bin 可执行（2026-11-13 G1：`--registry 5.1.0` 真装到临时全局前缀，`concertoai`/`ccai` 两垫片均可跑）
> 另注：N2 修完之前，**v5.1 的「留痕」只保证「当时看得见」，不保证「事后查得到」**——这句话应写进 user-guide，别让用户以为会话里有记录。

---

## 🆕 v5.0 进度（从「黑盒引擎」到「透明驾驶舱」）

> 计划：[`v5.0-dev-plan.md`](./v5.0-dev-plan.md) · 任务书：[`v5.0-dev-tasks.md`](./v5.0-dev-tasks.md) · 基线 v4.1.1（117 文件 / 1404 用例）

| 里程碑 | 任务 | 进度 | 状态 |
|--------|------|------|------|
| **M1 基线承接**（v4.2 并入） | T1 npx 实测 · T2 update · T3 ccai · T4 THIRD_PARTY · T5 init 双输出 · T6 model auto · T7 价格表 | **7/7** | ✅ **完成**（2026-10-27） |
| M2 审批透明化 | T8 风险引擎 ✅ · T9 审批 UI ✅ · T10 复盘记录 ✅ · T11 配置降级 ✅ | **4/4** | ✅ **完成·已封板**（2026-10-28） |
| M3 场景可发现 | T12 触发表引擎 ✅ · T13 三场景 UI ✅ · T14 首屏精简 ✅ | **3/3** | ✅ **完成·已封板**（2026-10-28） |
| M4 CLI 动词化 | T15 check ✅ · T16 fix ✅ · T17 commit ✅ · T18 review ✅ · T19 护栏 ✅ | **5/5** | ✅ **完成·已封板**（2026-10-28） |
| M5 收敛与度量 | T20 功能冻结 ✅ · T21 本地指标 ✅ · T22 定位重写 ✅ | **3/3** | ✅ **完成·已封板**（2026-10-29） |
| 收尾 | T23.1 回归 ✅ · T23.2 文档 ✅ · T23.3 手工测试 ✅ · T23.4 自审+发布 ✅ | 4/4 | ✅ **完成（2026-10-30）**：自审报告落盘 + K16/K7 修复并补 29 测试 + 版本联动 6 处 + CHANGELOG 落版 + **`npm publish` 成功（`@concertoai/cli@5.0.0`，`latest` 已指向 5.0.0）** + tag `v5.0.0` 已推远端 + 线上包 `--version`/`--help` 实测通过 + 工作区归零。遗留（不阻塞）：已发布 tarball 内 README 为「待发布」旧文案（机制已修，是否发 5.0.1 待裁决）、远端 main 分支未推、历史 tag `v3.2.0` 冲突 |

### M1 任务明细

| 任务 | 状态 | 说明 |
|------|------|------|
| **T1 npx 零安装实测 + 缺 Key 引导** | ✅ **完成**（2026-10-27） | ① 实测 v4.1.1 `npx` 零安装通过（**隔离目录**，`4.1.1` / `--help` exit 0）② 缺 Key 中文引导（三种**均真实生效**的配置方式 + 获取链接）③ **修复真实缺口**：入口 `getApiKey()` 此前不读 `config.json` 的 `providers.deepseek.apiKey`（方式 3 原本是空承诺）④ 新增 Node 版本中文提示（engines>=22，Node 20 不再只看到英文 EBADENGINE 刷屏；TTY-only + `CONCERTOAI_NO_NODE_WARN=1` 可静默）⑤ **修复存量 flaky**：`observability-panel` 性能断言改 3 次取最小值（verify 连跑 3 次全绿）· 新增 19 用例 |
| **T2 update** | ✅ **完成**（dc867ea） | 版本对比（fetch 可注入，测试不打网络）/ 确认升级 + `--yes` / npx 场景拒绝误升级 / 非 TTY fail-closed / 错误截断 · 19 用例 |
| **T3 ccai 短命令** | ✅ **完成**（0215457） | `bin` 双入口指向同一 `dist/cli/index.js`，与 `concertoai` 完全等价 · 3 用例 |
| **T4 THIRD_PARTY_NOTICES** | ✅ **完成**（0215457） | 脚本化生成（`npm run notices`）+ 修正 `cli-highlight`=ISC + 补 highlight.js BSD-3 + 如实记录 tiktoken 缺 LICENSE · 9 用例 |
| **T5 init 双输出** | ✅ **完成**（2026-10-27） | 一次扫描 `ProjectProfile` → 双文件输出（`AGENTS.md` 给 AI + `PROJECT_GUIDE.md` 给人）· **G7 证据硬约束**（每条结论带 `文件:行号`，无证据写「未检测到」）· 覆盖 fail-closed（默认不覆盖 / 非 TTY 不覆盖 / `--force`）· 有界扫描（400 文件 / 200KB / 跳过构建产物）· 非项目目录友好退出 · **实测修复 3 处误报**（动态 import、导出聚合行 `{ canAccess }`、模板字符串 lint）· **护栏用例**：生成内容只推荐真实注册的 CLI 命令 · 49 用例 |
| **T7 双档价格表 + 时段解耦** | ✅ **完成**（2026-10-27） | ① 新价格入库（**官方核对值**：flash 空闲/高峰：输入 1/2、输出 4.5/9.0、缓存命中 0.02/0.04；pro：4.5/9.0、13.5/27.0、0.15/0.30），并发 2500/500 ② **R7 解耦**：`peak-time.ts` 拆 `PRICING_PEAK_RANGES`+`isPricingPeakTime`（计价）与 `SWITCH_PEAK_RANGES`+`isPeakTime`（切 ollama），`PEAK_TIME_RANGES` 保留切换口径别名 ③ `priceTierFor(at)`/`priceFor`/`tierLabel` + `costFor`/`cacheHitCostFor`/`costForProvider` 全链 `at` 时间注入（Provider 层 `now()` 构造注入，消除时间依赖 flaky）④ 状态条 + `balance` 标注「高峰价 / 空闲价」 ⑤ **ADR-038** 落盘 · 新增 19 用例 ⑥ **修订（2026-10-27 用户核对官方页后）**：flash 价格订正（缓存命中 0.02/0.04、输入 1/2）+ **计价高峰排除中国法定节假日并纳入调休上班日**（`core/holidays.ts`，`config.pricingHolidays` 装载，未配置时 `balance` 显式提示）+ **连带修 v4.0 存量缺陷**（迁移 `legacy` 字段无人消费 → `flattenLegacy` 读取层摊平）· 新增 27 用例（holidays 17 + config 4 + models 3 + balance 2 + 其他） |
| **T6 model auto** | ✅ **完成**（2026-10-27） | ① config/CLI/`/model auto` 接受 `"auto"`：**固定起始档 flash**，round-trip 正确（v3 `defaultModel` 迁移 + v4 `providers.<p>.model` 双路径都有用例）② 启用时打印成本策略说明（当前时段**真实单价** + 「**不会自动升级**」+ 可复制升级命令与倍数）③ **保守边界落地**：升级（变贵）→ 走审批框 `kind:'model'` 确认（y/Enter 批准、n/**Esc 拒绝**、确认异常 fail-closed）；降级（变便宜）→ 直接生效 ④ `/model` 状态/列表/切换全链（非 deepseek Provider 明确拒绝并指路 `provider switch`）⑤ **源码级红线用例**：`auto.ts` 禁复杂度判定标识、slash 层禁 `setInterval/setTimeout`、`App.tsx` 中 `setModel(` 仅 1 处且在 `/model` 块内 ⑥ ADR-039 落盘 · 新增 57 用例（model/auto 33 + slash/model 17 + UI 7），全量 **127 文件 / 1582 用例**全绿 |
### M2 任务明细

| 任务 | 状态 | 说明 |
|------|------|------|
| **T8 审批风险评估引擎** | ✅ **完成**（2026-10-27） | 纯本地零模型零网络（ADR-040 / §4 D68-D69）：`core/approval-insight.ts`（`analyzeApproval`/`analyzeDiff`/`parseDiff`/`levelOf`/`focusLinesFrom`/`changeNaturesFrom`）+ `core/risk-rules.ts`（**15 条**规则，每条含 prefilter/patterns/negativePatterns/why/suggestion）+ `core/impact-scan.ts`（影响面「谁 import 了我」，唯一 IO：并发池 32 / 300ms 硬超时 / 5s TTL 缓存 / 文件上限 2000 / 单文件失败计入 skippedCount）· **降级矩阵 8 行逐行单测**（非TTY/CI/超大diff/超时/抛错/config-off/空命中/超大项目）+ **G2 铁律**（分析抛错返回可渲染空 insight，审批照旧）· **W1-W10 Windows 红线逐条单测**（含 LF/CRLF 一致、反斜杠路径、BOM、URL 中 `//` 不判注释、中文/emoji 行）· **fixtures 26 条真实 git diff 人工标注**（`tests/fixtures/approval/`，manifest 与 .diff 一一对应校验）· **发布门实测**：性能 6 项全达标（analyzeDiff 100 行 P95 0.34ms/5ms、单规则 10 万字符 0.77ms/20ms、analyzeImpact 200 文件 19.89ms/80ms、审批 P95 14.59ms/150ms）+ **误报 0/19=0%**、high 级误报 0、召回 7/7=100% · **实测抓到并修掉两处真实缺陷**：`dependency-change` 正则 ReDoS（1766ms→0.77ms）+ prefilter 死模式（两条 pattern 永远跑不到）· 新增 3 个测试文件 + 2 个发布门脚本（`scripts/bench-approval.mjs` / `scripts/verify-false-positive.mjs`）· **131 文件 / 1714 用例全绿**（本任务新增 3 个测试文件 / 105 用例：approval-insight 63 + impact-scan 31 + risk-rules 11（含 W8 防 ReDoS 2 条），基线 128 文件 / 1609 用例 → 131 文件 / 1714 用例） |
| **T9 审批 UI 升级** | ✅ **完成**（2026-10-28） | 审批框从「一行 summary + diff」变成**风险教学卡**（标题/操作意图/改动性质/影响面/风险点/建议重点关注行/折叠 diff/按键四件套 + `[?]` 内联说明），**架构铁律：纯字符串优先、Ink 只做着色与边框**（ADR-041 / §4 D70-D71）：`src/ui/approval-text.ts`（`renderApprovalLines` 唯一文案来源，返回带语义角色的行，**零 Ink/React 依赖**，护栏测试扫源码）+ `src/ui/toggle-throttle.ts`（`createToggleThrottle` 80ms 展示态节流，**丢弃中间态**，可注入时钟、无 `setInterval`、`dispose()` 清 pending）+ `src/utils/text-width.ts`（`displayWidth`/`truncateToWidth`/`wrapToWidth`，**禁止 `.length` 判宽度**）· `ApprovalModal` 改为「角色→颜色」纯外壳（**组件内零用户可见文案字面量**，`PlanProgressView` 硬编码中文一并入 i18n）；high 红 / medium 黄 / **low 绿不标红** · `App.tsx` **先弹 plain 框再异步补 insight**（G2，`approvalSeq` 丢弃迟到结果）、`y`/`n` 走 `finishApproval` 且**决议不节流**、`[v]`/`[?]` 意图用 **ref** 维护 · `ApprovalRequest.insightHint`（`edit` 传目标文件+意图 / shell **刻意不传** → 影响面「不适用」而非白扫全库）· **三条红线逐条护栏**：medium 全文无「危险」、未分析绝不说「0 个引用」（timeout/skipped/error/ok-zero 四态各自文案）、默认 diff ≤12 行 + `[v]` ≤500 行 · **实测抓到并修掉两处真实缺陷**：散文按宽度截断砍掉「不是结论」（改折行）+ 连按 `v` 读到渲染快照导致停在展开态（改 ref，意图与节流分开测）· **发布门实测**（`scripts/bench-approval-ui.mjs`）：端到端 P95 **8.83ms** / 预算 150ms、文案 P95 ≤0.54ms、Ink 首帧 P95 ≤8.61ms · 新增 5 个测试文件 / **91 用例**（approval-text 44 + approval-modal 13 + approval-integration 12 + toggle-throttle 10 + text-width 12），**136 文件 / 1805 用例全绿** |
| **T10 拒绝复盘记录** | ✅ **完成**（2026-10-28） | 拒绝编辑时留一条可回看的本地记录（ADR-042 / §4 D72）· `core/reflection-store.ts`（`buildReflection` 纯函数去重+截断+**未分析写 unknown 非 low** / `appendReflection` **O_APPEND 且永不抛错** / `readReflections` 倒序+损坏行跳过计数 / `clearReflections` 幂等 / `isReflectionsEnabled` 双轨开关）+ `cli/reflect.ts`（`list [--limit]` 倒序表格按**显示宽度**对齐 / `clear [--yes]` **非 TTY 无 --yes fail-closed**）+ `ui/App.tsx`（`finishApproval(false, …)` → `recordRejection` **fire-and-forget**，决议先 resolve 再写盘）+ 新增 `notice` 中性灰提示行（拒绝是正常操作，不复用 error 红字）+ `config set reflections on\|off`（兑现提示里的承诺命令，非法值 fail-closed）· **G8 零网络护栏**（源码断言无 fetch/http/net/axios）+ **写盘失败不阻塞**（只读目录 / 路径被占用两种失败均 `{ok:false}` 且 Promise 不 reject，UI 层断言模型第二轮照常继续）· `tests/core/reflection-store.test.ts`(22) + `tests/cli/reflect.test.ts`(15) + `tests/ui/approval-reflect.test.tsx`(8) · **实测抓两处真实缺陷**：① `npm test` 污染开发者真实复盘文件（16 条垃圾记录 → `tests/setup.ts` 全局 env 隔离 + App 缺省读 env + 护栏用例）② 降级时 `insight.level` 恒为 `low` 导致复盘全校「✅ 低」（判据改 `degraded`） |
| **T11 配置与降级收尾** | ✅ **完成**（2026-10-28） | `store/config.ts` 新增 `ApprovalInsightMode` / `ReflectionsMode` + `validateConfigValues`（非法值**提示一次不抛错**，与 pricingHolidays 同口径）+ 类型守卫；`ResolvedConfig.approvalInsight/reflections`（**环境变量在解析层合并**，入口不再各读一份）· `config set approvalInsight` / `config set reflections`（非法值 fail-closed 不写盘）· **`plain` 与 v4.1.1 逐字节一致**（三行文案 + detail 不截断 + shell/model 标题；快照断言）· **降级判定单一来源**（源码护栏：App 不读 `process.stdout.isTTY` / `process.env.CI`，只透传 `insightEnv`；`approval-insight.ts` 集中五类降级原因）· **顺带修 T8/T9 存量缺陷**：`ImpactSummary` 新增第五态 `not-needed`——低风险不扫影响面时此前复用 `skipped` 被渲染成「项目过大，文件数超过 2000」（单文件项目也这么说 = 假话）· `tests/ui/approval-degrade.test.tsx`(12) + `tests/store/config.test.ts`(+5) · M2 **4/4 封板** |

### M3 任务明细

| 任务 | 状态 | 说明 |
|------|------|------|
| **T12 触发表引擎** | ✅ **完成**（2026-10-28） | 「用户卡住时给一条能直接用的命令」的纯逻辑内核（ADR-044 / §4 D74-D75）· `core/suggestion.ts`（**纯判定层 + IO 层严格分离**，对齐 `reflection-store.ts`）：`SUGGESTION_RULES` 三条确定性规则（`missing-project-rules` 10 / `repeated-verify-failure` 20 / `repeated-edit-rejection` 30，**priority 大者优先**）+ `evaluateSuggestion({state, history, now})` + `recordSuggestionShown` / `dismissHints` / `pruneCooldowns` / `isCoolingDown` / `isHintsEnabled`（双轨开关）+ `readHintCooldowns` / `writeHintCooldowns`（原子写 `hint-state.json`，**永不抛错**）· **七条硬约束逐条在引擎内实现**（同时 ≤1 条 / 同 id 每会话 1 次 / 同 id 全局 10 分钟冷却 / **每会话总计 ≤3 条** / **Esc 即本会话全静默** / `hints off` 恒 null / **时间必须注入**）· **命名 `tips` → `hints` 全链路统一**（`config.hints` / `CONCERTOAI_HINTS` / `hint-state.json` / i18n `hints.*`）· **不打空头支票**：三条命令全部当场核实（`concertoai init` / `concertoai self-heal` / `/review <file>`），并落**护栏用例**——实跑 `--help` 断言动词真注册 + 用真实 `parseReviewCommand` 断言斜杠命令可解析；**任务书原写的 `concertoai fix` 至今不存在（属 M4），已按用户拍板改掉并记录** · **占位符永不出门**：路径含空格 → 降级 `repeatedEditRejectionNoFile` 文案 + `/review` auto 模式（不给一条会被拆坏的命令）· `config.ts` 四处接线（`HintsMode` / `hints?` / `isHintsMode` / `validateConfigValues` / `resolveConfig` 合并 env）+ `config set hints on\|off`（非法值 fail-closed）+ `paths.ts` `hintStatePath()` + zh/en `hints.*`（en 无 CJK 由 `en.test.ts` 看住）· `tests/core/suggestion.test.ts`(40) + `tests/store/config.test.ts`(+5) + `tests/setup.ts`（测试环境默认 `CONCERTOAI_HINTS=off`，防污染真实 `hint-state.json`）· **端到端实测**（隔离 HOME）：`config set hints off` 真写盘 / 非法值 exit 1 / `hints on` 回滚均通过 · **141 文件 / 1914 用例全绿** |
| **T13 场景提示 UI** | ✅ **完成**（2026-10-28） | 「一条灰字、单行、不挤压输入框，用户看得见也关得掉」（ADR-045 / 承接 ADR-044）· **四个新模块**：`ui/hint-signals.ts`（状态信号采集：`hasProjectRulesFile` / `countUserTurns` / `isVerifyClassCommand` / `nextFailureStreak` / `nextRejectStreak`——**只认数出来的事实**）+ `ui/hint-text.ts`（纯字符串排版：`renderHintLine` / `resolveHintLine` / `isHintVisiblePhase`，**零 Ink 依赖**，命令永不截断）+ `ui/HintBar.tsx`（只上色，`memo`，`null` 时不占行）+ `cli/slash/hints.ts`（`/hints on\|off\|status` 会话级开关，不写配置）· **三条硬要求逐条落地**：① 纯字符串渲染 Ink 只上色（源码护栏断言组件零中文字面量、无 `<Box>`）② 单行 + 不挤压输入框（`null` 而非空 `<Text>`；真实容器宽度换算 `HINT_CONTAINER_PADDING_X`）③ 超宽按 `displayWidth` 截断但**命令绝对完整**（宽度不够时丢文案保命令）· **`awaiting` 阶段（本轮核心修正）**：`idle` / `awaiting` 才渲染，`streaming`（有字/有工具）与审批焦点一律不画；输入框 `inputActive = idle \|\| awaiting`——断网/假 Key 时既能看见提示，也**敲得进** `/hints off` · **假按钮防护**：等待期提交普通需求不排队但给「⏳ 正在等待模型回复…」回执，绝不静默吞；`/hints` 提到 `busy` 守卫之前 · **真实 PTY 端到端**（`scripts/pty-drive-t13.mjs`，隔离项目目录 + 隔离 HOME + `try/finally` + `exit`/信号兜底 + Windows `taskkill /T`）：四条断言 ①②③④ **全部 PASS**，且跑后自证「PTY 1 个已终止 / 临时目录已删除 / 残留 0」· **单测抓不到、端到端才暴露的三个真 bug 全部修复**：① 判定绑 `phase==='idle'` → 永远不提示 ② 输入框 `active={phase==='idle'}` → 命令敲不进去 ③ 按终端列数排版 → 100 列终端里 `concertoai init` 被折行劈开 · 测试 6 文件（`hint-text` / `hint-signals` / `hint-bar` / `hint-app` / `slash-hints` 等）· 踩坑 2 条（PTY 清理未放 finally / 提示行按终端列数排版在容器内必然折行）· **146 文件 / 1976 用例全绿** |

| **T14 首屏精简** | ✅ **完成**（2026-10-28） | 「`--help` 首屏给动词不给 21 条命令平铺清单」（T14 验收：首屏 ≤ 40 行）· **分层渲染**：`src/cli/index.ts` 新增 `COMMON_COMMAND_ORDER`（**顺序表不是文案表**——命令名与描述一律从 `program.commands` 现取，改名/删命令/改描述时首屏自动跟随）+ `findCommand`（**查不到 = 不渲染**，T10/T12 的「不打空头支票」在此落地为代码而非人工核对）+ `renderGroupedHelp`（快速开始 3 步 → 常用命令 → 交互斜杠 → 高级折叠一行）· **`program.configureHelp({ visibleCommands })` 已挂载**（默认隐藏命令平铺，仅 `--all` 时显示；`visibleCommands` 读 `process.argv` 而非 `program.opts()`，因 `--help` 被解析即打印退出、同批 `--all` 可能尚未进 opts——两种参数顺序实测均 57 行等价，且各有用例）· **`readonly Command[]` → `[...cmd.commands]`**（commander 签名要可变数组；esbuild 不查类型，只有 `tsc` 会红——build 全绿 ≠ 类型正确）· **i18n 补齐** `help.fastStart/fast1/fast2/fast3/common/commonHint/slash/slashPlan/slashReview/slashWorkflow/slashHints/advanced/advancedHint`（zh/en 同构，`en.test.ts` 看住无 CJK；旧 `gettingStarted/step1-3/commands/example*` 死键全数退场）· **测试 `tests/cli/help.test.ts` 重写（17 用例）**：用 tsx 起**真实进程**跑 `--help` / `--help --all`，再拿 `Commands:` 段反查注册表做**交叉校验**（首屏每个名字必须查得到、描述必须与注册值逐字相同）+ 行数预算（≥25 且 ≤40）+ 四段顺序 + 常用∪高级=全部注册命令（无遗漏无重复）+ **M4 四动词双向不变量**（未注册则首屏一个字不许出现，注册了必须上首屏）+ i18n 死文案检测 + 斜杠命令走真实解析器 · **变异测试三次自证护栏有牙**：① 摘掉 `configureHelp` → 2 红 ② 往常用表塞未注册 `check` → **不红且正确**（`findCommand` 按设计过滤掉）③ 硬写一行 `check` → 3 红 · **首次进入引导复用 T13 `no-project-rules`**（不新增第二套，验收项「第一次有、第二次无」由 T12/T13 已有用例覆盖）· **顺带修一个挡住 verify 的既有 flaky**：`tests/cli/slash-skill.test.ts` 把技能装进**真实** `~/.concertoai/skills`（实测已累积 191 个 `install-test-*` 目录）且不清理 → 与 `tests/skill/loader.test.ts` 并行时计数不等（首轮全量实测仅此一处红、单跑必绿）；改为 `vi.spyOn(os,'homedir')` 隔离 + `vi.restoreAllMocks()` 清理，实测跑后 191→191 不再泄漏 · **146 文件 / 1990 用例全绿**（+14）|

### M4 任务明细

| 任务 | 状态 | 说明 |
|------|------|------|
| **T15 `concertoai check`** | ✅ **完成**（2026-10-28） | 「提交前一条命令判断能不能提交」——**只读，零写入**（`src/cli/check.ts` / `runCheckCommand`）· **G6 薄包装**：四段分类复用 `self-heal` 的 `parseVerifyReport`、失败摘要复用 `utils/error-summary` 的 `extractErrorSummary`，本源码内**没有第二套 verify 解析**（源码护栏盯着）· **退出码权威、解析只做归因**：通过与否只看子进程真实退出码，解析结果只回答「哪段挂了、挂在第几行」——避免「解析不到成功标记」被误判失败、「解析不到错误」被误判通过 · **不静默成功三态**：无 `package.json` → 「这里不是 Node 项目，无法体检」；有 `package.json` 但 build/lint/typecheck/test 全缺 → 「没做检测就不算通过」；退出码非 0 却一条错误都定位不出 → 四段全「结果无法判定」+ 末尾补 `extractErrorSummary` 兜底，三种均 `exit 1` · **`&&` 链诚实**：verify 先跑 test 时，后面 build 标「未执行（前一段失败）」，不冒充通过 · **无 verify 脚本 → 分项检测**（顺序固定 build→lint→type→test，`typecheck`/`type` 两种写法兼容）· **下一步命令不打空头支票**：`npm run lint:fix` 仅在项目真配了该脚本时才给，其余一律指向已注册的 `concertoai self-heal`（M4 的 `fix` 未落地故不许写）· **G5 输出受控**：每段最多 40 行 + `--json` 机器可读（供 T17 commit 复用）· `ChildProcessQaRunner` 增加 `script` 参数（默认 `verify`，行为不变）复用既有 Windows 进程树终止逻辑 · **25 用例**（`tests/cli/check.test.ts`），含真实落盘 mtime 零写入断言 + Ctrl+C 中断路径 + 命令注册护栏（`check --help` 真存在）· **变异测试自证护栏有牙**：改成「顺手跑 lint:fix」→ 2 红；改成「结论永远 ok=true」→ 6 红 · **147 文件 / 2015 用例全绿**（+1 文件 / +25 用例） |
| **T16 `concertoai fix`** | ✅ **完成**（2026-10-28） | 「报错太复杂，让 AI 试着修」——`self-heal` 的**薄入口**（`src/cli/fix.ts` / `runFixCommand` + `buildFixDiagnosis` + `formatFixPlan`）· **G6 薄包装**：分类复用 `parseVerifyReport`、执行复用 `runSelfHeal`、报告复用 `formatSelfHealReport`，并把「错误 → 修复动作」优先级从 `repair.ts` 的内联 if/else 抽成纯函数 **`strategyFor(error)`**——`repairVerifyReport`（真修）与 `fix --dry-run`（诊断）**共用同一份判定**，本文件内**没有第二套 verify 解析、也没有第二个优先级表**（否则会出现「诊断说 lint 直修、真修却走模型」的自相矛盾，源码护栏用例盯着）· **`--dry-run` 零写入**：只跑 verify + 解析 → 「共 N 个问题 + 每条错误打算怎么修 + 最多尝试几次」，**不调模型（不花钱）、不跑 lint:fix、不建快照、不写盘**，且**不需要 API Key**（第一次进项目、还没配 Key 也能先看清问题）· **退出码权威**（承接 T15 假通过教训）：通过与否只看子进程真实退出码，解析只做归因；退出码非 0 却一条错误都定位不出 → 明说「**没能定位**」并指向 `concertoai check`，**绝不写成「无需修复」** · **两道审批门**：① 开跑前确认（兜住 `lint:fix` 这类本身不弹审批框的确定性修复）② 模型修复每次写盘前逐条确认（复用 `runSelfHeal` 的 `requestApproval`，T8/T9 风险 insight 自动生效）；非 TTY 且无 `--auto-approve` → **fail-closed 拒绝启动**并指路 `--dry-run`；Ctrl+C / 回答不是 y 一律当拒绝（零写盘）· **超限转人工 + 现场保留**：复用既有 `MAX_SELF_HEAL_ATTEMPTS`(2) 与 `RepairVerifyResult.exceeded`；文案只给**真实存在**的命令（`concertoai snapshot list` / `concertoai snapshot clean`）+ 快照目录路径——`snapshot restore` 至今不存在，**一个字都不写**（T10 / T12 空头支票教训，ADR-044）；修复无效的改动由 self-heal 在复验失败时自动回滚，不需要用户手敲回滚 · **无 Key 不静默降级**：明说「只跑 lint 直修，模型修复已跳过」· **G5 输出受控**：诊断最多 20 条 + 单条 200 字符（超长不淹没终端）· **i18n** `zh.fix.*` / `en.fix.*` 同构（en 无 CJK 由 `en.test.ts` 看住）+ `cli.fix.description/dryRun/autoApprove` · **命令注册**：`fix`（`--dry-run` / `--auto-approve` / `-m`）插入 `COMMON_COMMAND_ORDER`（`check` 之后，顺序表非文案表 → 首屏自动跟随）；**`self-heal` 保留不删**（旧脚本 / 文档引用它，改语义 = 静默改变行为）· **20 用例**（`tests/cli/fix.test.ts`）围绕「会不会偷偷写盘 / 会不会假装修好」组织，含无 Key 也能诊断 / 非 TTY fail-closed / Ctrl+C 取消 / 审批拒绝与批准 / 修不好转人工，外加**薄包装源码护栏**（不许自带 verify 解析、不许直接起子进程）· **基线 147 文件 / 2015 用例 → 148 文件 / 2035 用例全绿**（+1 文件 / +20 用例）· **顺带**：`MAX_LOOP_TURNS` 50 → 200（用户手动调整）+ 三处文档同步 |
| **T17 `concertoai commit`** | ✅ **完成**（2026-10-28） | 「写完代码一条命令提交」——**只做本地提交，绝不 push**（`src/cli/commit.ts` / `runCommitCommand`）· **G6 薄包装（专家点名）**：体检**只**调 `./check` 的 `runCheck` + `formatCheckReport`，本文件**零 verify 解析、零自起检测进程**（双份 verify = 双份耗时 + 双份失败面，v4.1.1「装好却跑不通」同类分叉）· **安全边界（决策 D3-B）**：git 能力收进**可断言白名单** `ALLOWED_GIT_SUBCOMMANDS`（`rev-parse`/`symbolic-ref`/`status`/`ls-files`/`diff`/`add`/`commit`，全部本地）——**无 push/pull/rebase/checkout/merge/reset、无 `--force`、无 `--no-verify`**；测试双重护栏：**真实调用轨迹逐个核对** + **源码字面量扫描**（先去注释，避免把 JSDoc 里的「**不**推送」当罪证）· **message 走 stdin**（`git commit -F -`，spawn 不经 shell：引号/换行/`$` 不被解释，**且不落临时文件**，省掉一份清理义务）· **message 规格（G7 证据优先）**：标题按**显示宽度** ≤72（中文按 2 列，`.length` 会把 40 汉字当 40 而非 80）、body ≤3 点去重、每点引用真实文件/符号；`MAX_DIFF_CHARS`(12000) 截断 + `estimateCommitTokens`（BPE）→ **调模型前先报「约 X tokens」**（R10）· **无 Key / 模型失败如实降级**：用**真实文件名**拼兜底 message，并把 `no-client`/`model-failed`/`model-empty` **三种原因分别说出口**，绝不假装模型写过 · **审批默认 N + fail-closed**：message 与文件清单**先展示再问**，回答 n / Ctrl+C（undefined）/ 非 TTY 均**一个字节都不提交**；`--yes` 只跳 message 审批（CI），**绝不跳体检**，且**不代答**「暂存区空是否自动 `add -A`」（CI 里一次误跑会把敏感文件卷进提交）· **六种状态各自说清不静默成功**：非仓库（提示 `git init`）/ **git 没装（与「不是仓库」分开说**，否则人会白忙 `git init`）/ 冲突中拒绝 + 解法 / 暂存区空 / 体检没过（打 `check` 报告 + 指向 `concertoai fix`）/ 用户拒绝 · **「加了等于没加」也停手**：`add -A` 退出码 0 但暂存区仍空（改动全被 `.gitignore` 吞）→ 明说没东西可提交，**且连体检都不跑**（判据是 `add` 之后真实的 `diff --staged`，不是退出码——承接 T15「退出码权威只做归因」）· **detached HEAD 警告后允许**（用户可能就想试一版，拦下是自作主张；但必须告知这些提交不属于任何分支）· **G5 输出受控**：文件清单 ≤20 条 + git 输出 ≤10 行 · **i18n** `zh.commit.*` / `en.commit.*` 同构 + `cli.commit.description`，`commit` 插入 `COMMON_COMMAND_ORDER`（首屏自动跟随）· **29 + 29 用例**（`tests/cli/commit.test.ts` 29 用例四条线：安全边界 / 体检不可跳过 / fail-closed / 薄包装；`tests/core/commit-message.test.ts` 29 用例：纯函数与三条降级路径）· **148 文件 / 2042 用例 → 150 文件 / 2100 用例全绿**（+2 文件 / +58 用例）· **顺带修**：测试脚手架 `answers()` 返回类型写成 `CommitCommandOptions['ask']`（可选属性索引访问自带 `| undefined`）导致 `rawAsk` 兜底后仍「可能 undefined」→ TS2722；用 `NonNullable` 剥掉可选性修好，**未用 `as any` / `!` 掩盖**（踩坑记录见 2026-10-28-可选属性索引访问让类型守卫失效.md） |
| **T18 `concertoai review`** | ✅ **完成**（2026-10-28） | 「CLI 层直达 9 维审查」（`src/cli/review.ts` / `runReviewCommand`）· **G6 薄包装**：审查**只**调 `ReviewerEngine.review`、渲染**只**调 `ReviewerEngine.formatReport`、修复**只**调 `ReviewerEngine.autoFix`（A/B 分批 / 批量审批 / 快照 / 增量体检 / 回滚全在 `reviewer/autofix.ts`），本文件零维度提示词、零问题解析、零第二套渲染器（源码护栏盯着）· **一致性门（发布门）**：输出分三块——① 范围提示（CLI 专属）② **共享报告逐行等于 `formatReport`**（TUI `/review` 同一函数）③ 9 维分级（A/B/C + 每维 `文件:行号` 证据，每维 ≤3 条）与退出码结论；用例断言「三块结构与内容」，并源码级断言两侧是同一个渲染器 · **默认范围 = git 改动文件**：工作区 `diff --name-only` + 暂存区 `--staged` + 未跟踪 `ls-files --others` 三路合并去重（**已 add 的改动正是要提交的那批，不能视而不见**），排除 `node_modules/dist/...`、跳过已删除文件、上限 30 个并明示截断 · **退出码**：`0 = 无 A 级（🔴 严重）`、`1 = 有 A 级或判不了`（非仓库 / 没装 git / 缺 Key 一律不冒充通过）· **`--fix` 只修可自动修的那类**（`categorizeIssue === 'A'`，即建议级且能定位文件；**两个「A」撞车已用完整措辞区分**：严重程度 A 决定退出码、修复批次 A 决定修什么），写盘必审批、非 TTY 一个字节不写 · **边缘四覆盖**：非仓库 / 没装 git / 无改动（退出 0 且不冒充「审完没问题」）/ 非法 severity（一条都不审）/ Ctrl+C 判否 / 文件数与证据双截断 · 新增 34 用例（review.test.ts） |
| **T19 动词一致性护栏** | ✅ **完成**（2026-10-28） | 把「4 个动词不跑偏」写成**代码级断言**（`tests/cli/verbs-guard.test.ts`，12 用例）· **护栏一（不越权，D3-B）**：`findVerbViolations` 纯函数扫 `src/cli/**`——① `git push/pull/fetch/rebase/merge/reset/checkout/switch/…` 命令字符串 ② `git([…])` / `listGit([…])` / `spawn('git', […])` / `execFile('git', […])` 参数数组里的危险子命令与 `--no-verify`/`--force(-with-lease)` ③ `--force` **唯一豁免**是 `init` 的文件覆盖开关（判定片段写死 + 「所在命令块必须是 init」双重断言，新增一个强制参数立刻红）· **反向验证**：9 条故意违规的合成源码必须被抓到，8 条无害样本（数组 `push` / `fs.rm { force: true }` / 只读 git 调用 / 注释里提 git push）必须不误报——「永远绿的护栏等于没有护栏」· **护栏二（不重复，G6）**：`commit.ts` 必须 `from './check'` 且缺省实参是 `runCheck({ cwd: dir })`、消费 `formatCheckReport`；4 个动词源码禁 `execSync` / `npm run verify`；全项目 `function parseVerify*` **只有** `src/agents/qa.ts` 与 `src/loop/self-heal/classifier.ts` 两处、`src/cli` 零处；四段摘要只从 `utils/error-summary` 取；`fix.ts` / `review.ts` 各自复用既有闭环（禁 `runSelfHeal` / `runAutoFix` 等重造）· **护栏三（注册齐全）**：4 动词都在入口注册且 `COMMON_COMMAND_ORDER` 表内每一项都真实注册（不打空头支票）；`--help` 首屏分组由 `help.test.ts` 真实进程断言（4 动词上首屏 + workflow/plugin/team 归「高级」）· **ADR-047 落盘**（任务书原写的 ADR-034 已被 v4.0「Provider 切换行为差异」占用，实际编号顺延为 ADR-047）· **实测抓两处真实护栏缺口**：`spawn('git', ['fetch'])` 形态原本漏扫（补 execFile/spawn 两种绕过写法）、`--force` 豁免断言原先按同行判断（改按「最近 `.command(` 归属」判定） |

### 计划外修正：工具循环轮数上限可配置（2026-10-28，非任务书条目）

| 项 | 状态 | 说明 |
|------|------|------|
| **轮数上限 `-t/--max-turns` + `config.maxTurns`** | ✅ **完成**（2026-10-28，148 文件 / 2042 用例全绿） | 上限从「源码常量」变成「用户能调且提示不说假话」（§4 D79）：`parseMaxTurnsOption`（`cli/common.ts` 纯函数，唯一校验入口，只认十进制、`1e3`/`0x10`/`1.5`/`0`/负数/超 500 一律 invalid）+ 三层优先级**只**在 `resolveConfig()` 合并（`-t` > `config.maxTurns` > `MAX_LOOP_TURNS`，消费者只读 `ResolvedConfig.maxTurns`）+ 写错**只提示不中断**且**绝不静默夹到 500** + `MAX_LOOP_TURNS` 200→50、新增 `MAX_TURNS_CAP=500` + 达到上限提示改模板 `errors.loopMaxTurnsTemplate` 报**本次真实生效值** · 顺带修 `chat.tsx` 漏传 `hintsEnabled`（导致 `config set hints off` 是假开关） |

> 说明：本条**不在 v5.0 任务书（T1-T23）内**，属开发过程中发现的上限写死问题，按「先修根因再继续」处理；文档三处（CHANGELOG / ARCHITECTURE D79 + §2 §5 / user-guide 参数表 + 配置表 + 安全模型）已同步。

### M5 任务明细

| 任务 | 状态 | 说明 |
|------|------|------|
| **T20 功能冻结** | ✅ **完成**（2026-10-28） | team / `--parallel` 停扩，只修 bug；`FEATURE_FREEZE.md` + `--help` 措辞标注「维护模式」 |
| **T21 本地体验指标** | ✅ **完成**（`c3b1ff9` + `8fcf619`，2026-10-28） | 默认 off / 零上传 / 可清空：`core/metrics-store.ts`（JSONL 追加 + 轮转 + 损坏行跳过）+ `cli/metrics.ts`（动词/体检记录 + `doctor --metrics` 渲染）+ `cli/slash/metrics.ts`（`/metrics on\|off\|status\|clear`）+ `config.metrics`。三处测试缺陷修复：隐私护栏裸正则误伤参数签名（改按事件接口字段扫描 + 同义词 `path/cwd/dir` 一并挡 + 自证负例）、`doctor-metrics.test.ts` 0 字节空文件补齐 9 用例、`statusOff` 补 `{path}` 与 `statusOn` 对称。另加 zh↔en 占位符集合一致性护栏（597 键全一致） |
| **T22 定位重写** | ✅ **完成**（`cb61552` + 本次，2026-10-29） | 对外统一为「敢让你用来改生产代码的个人超级 CLI」：README 首屏重写（定位 + 3 场景 + 30 秒上手，8 行发布说明折叠到文末「历史版本速览」）+ `package.json` description + `--help` 首段 zh/en + CHANGELOG `[Unreleased]` 迁移说明（无破坏性变更；5.0.0 小节按约定留 T23.2）。**顺带修存量缺陷**：`--help` 原先完全不跟随 locale（`setLocale` 只在各命令 action 内调用，而 help 由 commander 解析阶段打印退出）→ 入口在 `new Command()` 前按 `LUMEN_LOCALE > LANG` 定一次语言 + 3 条 locale 护栏用例。**连带修 4 处测试 locale 隔离**（3 处 spawn 钉 `LUMEN_LOCALE=zh` + `team-parallel.test.ts` 的 `afterEach` 复位全局 locale），并用 `LUMEN_LOCALE=en` 跑全量验证无第五处。清理 5 处悬空决策编号引用（`ADR-049` / `D86-D87` 实际不存在，ADR 只到 ADR-047、D 只到 D82） |

### 待办与已闭环（v5.0 T21 / T22 期间发现，2026-10-29 更新）

| 项 | 状态 | 说明 |
|------|------|------|
| **全 `.skip` / `.todo` 测试文件的静默通过** | ✅ **已闭环**（`808fc5a`） | `scripts/check-skipped-tests.mjs` + `npm run check:tests` 已接入 verify（位于 typecheck 后、test 前）。判据保守不误报（只数 `it(`/`test(` 不算 `describe(`、剥注释、≥1 条真跑即通过）；双向自证：全跳过 → exit 1 并精确报文件，部分跳过 → 放行并注明「属正常」。 |
| **`--help` 选项描述仍硬编码中文（英中混排）** | ✅ **已闭环**（`2c20945` + `aa97cef`） | 39 处硬编码命令/选项/参数描述全部搬入 zh/en 字典（新增 14 组键 + 补齐既有键组），`src/cli/index.ts` 改为 `t().cli.*` 引用。实测 `LUMEN_LOCALE=en --help --all`：65 行 **0 行中文**；默认：64 行 50 行中文（中文侧完好）。护栏 `tests/cli/help.test.ts`「英文 --help --all 全程零中文」+ 反向自证「中文 help 必须有中文」防假绿。**过程中漏了 `.argument(` 类别**，靠行为层验收（数中文行）才暴出来，已补。 |
| **holidays 全局状态「风险最高」的判断** | ✅ **已实测校正**（`d55e8aa`） | 原判断属未验证推断。实测（2026 全年 365 天全标为法定节假日 + 隔离 HOME 注入 config）跑全量：**2208 用例全绿，不会踩**。三因叠加：vitest 按文件隔离模块注册表（`isolate` 默认 true）→ 全局状态不跨文件串；三处调用方均自行 reset；计价断言全用注入日期不读当前时间。 |
| **决策条目 ADR-048/049/050 + D83-D85 统一编** | ✅ **已闭环**（2026-10-29，T23.2） | T21/T22 的代码与文档曾引用不存在的编号（ADR 只到 ADR-047、D 只到 D82）。T23.2 已补写三条并统一编号：**ADR-048 / D83** 功能冻结（T20，含机械判定与测试策略）、**ADR-049 / D84** 本地体验指标（T21，默认关 + 零上传 + 只存数字）、**ADR-050 / D85** 定位重写 + `--help` 跟随 locale（T22）。**T20 原任务书写的「ADR-035」是错的**（ADR-035 实为 v4.0 工作流引擎），按 B 裁决不沿用错误编号，冻结决策顺延编为 ADR-048。CHANGELOG 两处「决策编号待 T23.2」注记已改为真实编号引用（0 处残留）。 |
| **用例计数口径差 1 例（2208 vs 2209）** | ⚠️ **已核，以 2209 为准**（2026-10-29） | T23.1 记录为「155 文件 / 2208 用例」，T23.2 复核时**两次独立实测均为 2209**（`npx vitest run` 标准 reporter 与 `--reporter=json` 的 `numTotalTests` 都是 2209，`numPendingTests=0`、`numFailedTests=0`）。`git log --oneline -- tests/` 最近一笔是 `2c20945`（T22 期间，早于 T23.1 的 2208 记录），此后**无测试文件变更** → 判为**历史记录笔误**（少记 1 例），非用例增减。已把三处「当前基线」正文改为 **2209**（`FEATURE_FREEZE.md` §四 / `ARCHITECTURE.md` §1 v5.0 冻结段 / 本文件头部），历史执行日志与 T23.1 完成记录**保持原样不改写**。 |
| **AGENTS 第 19 / 20 条内容重叠** | ✅ **已合并（2026-11-14，候选 3）** | 第 19 条「hook 依赖数组与 Biome unsafe fix 纪律」与第 20 条「React Hook 依赖与 Biome Unsafe Fix 纪律」把同一套内容写了两遍（依赖数组双向核对 + `--write --unsafe` 果断放行 + 禁止原样重试）。重复会稀释单条的权重，且改一处时容易只改一条、另一条变成过期说法。**2026-11-14 已合并**：第 19 条标题加「（已合并原第 20 条）」标记，第 20 条退化为墓碑行（`20. **（已合并 → 见第 19 条；本条不再单独存在）**`，保留编号占位以免历史文档里的「第 20 条」引用失去落点），第 20 条独有的「`App.tsx` 等 React 组件」载体举例已搬入第 19 条 ①（逐句对照表见 `docs/execution-log-20261114-1530.md` §三）；指向踩坑记录 `2026-10-28-useCallback新增maxTurns触发依赖闭包地狱.md` 的链接保留在第 19 条。 |
| **禁止「用派生材料重建原件」并补位** | ⬜ **待办**（方法错误，下次引用未落盘产物时执行） | v5.0 T22 复盘原文**从未落盘**（只在对话里），我把**派生材料**（`09-踩坑记录` 的那一条 + 提交 + `TASKS.md` 记录）当成能复原原件，缺的位置用「我从证据能想到的教训」补满 11 条 → 产出一份**看似完整、实则错配**的重建稿：用户核对的第 6/7/8/9/10 条（文档没读回 / `node -e` 坑 / 纪律靠人催 / 隐性约束没声明 / 同类扩清没报量级）**全部错配**。**规则**：原始产物（复盘 / 评审 / 对话结论）未落盘时，只能交付「清单式重建 + 逐条证据出处（`文件:节` 或 `commit`）」，**缺几条就报缺几条，禁止补位**；「原文第 N 条 → 纪律第 M 条」的映射必须逐条给出证据源，无源即标「无据·待核」。连带：`AGENTS.md` 第 22-26 条的**来源标注**（「这就是第 N 条教训」）当前不可信，纪律**内容**各有独立证据但**映射**需在拿到原文后核正。 |
| **markdown 进 lint** | ⬜ **待办**（**属代码改动，需单独评估 `biome.json` include 的回归面**，本轮不动） | 现状：`npm run lint` 实为 `biome check src tests`，**不覆盖 `*.md`**——文档的结构问题（重复块 / 断行 / 表格错列）只能靠人工读回（AGENTS 第 27 条）兜，无工具兜底。若要覆盖，需改 `biome.json` 的 `files.includes` 加上 `**/*.md`（Markdown 支持从 Biome 2.x 起可用），**必须单独评估回归面**：① 是否会因既有 docs 存量格式问题一次性刷出上百条诊断（需先跑一次 dry-run 统计量级）；② 是否影响 `lint:fix` 的 `--write` 行为（可能顺带改写大量文档）；③ 是否会拖慢 verify（docs 文件数与体量）；④ 是否与 `.gitattributes` 的 CRLF 规则冲突（本仓 md 为 CRLF，Biome 默认 LF）。**不建议顺手加**，单开任务做。 |
| **新克隆 / 新机器重配 agent 标识 hook** | ⬜ **待办**（每次 clone 后必做，否则静默失效） | agent 标识 hook 已落地（`.githooks/prepare-commit-msg`，commit `afb7bdb`，约定见 AGENTS 第 30 条）。**已知局限：`core.hooksPath` 是本地配置，不进版本库**——新克隆 / 换机器后 hook **完全不生效且没有任何提示**（提交照常成功，`Agent:` trailer 静默缺失）。clone 后必须三步：① `git config core.hooksPath .githooks`；② `git ls-files -s .githooks/prepare-commit-msg` 确认索引模式为 **100755**（若为 100644，POSIX 上 hook 被静默忽略，用 `git update-index --chmod=+x` 修）；③ 空跑验证：`git commit --allow-empty -m probe` 后 `git log -1 --format=%B` 应看到 `Agent:` 行，验完 `git reset --hard HEAD~1` 清掉。三处 Windows 坑（chmod 无效 / 缺 shebang 报 cannot spawn / autocrlf 转 CRLF）见 AGENTS 第 30 条。 |
| **「并行体」判定已纠正：实为自己写的第二个探针（上下文丢失）** | ✅ **已澄清**（2026-10-29，用户纠正） | 原判断「另一个 agent 实例在并行做同一件事」**错误**。取证后结论：`.tmp-hook-probe.mjs`（mtime **12:45:45**）与 `.tmp-git-commit-help.txt`（12:46:03）的修改时间**正落在本轮工作窗口内**（上一份执行日志 12:38 → 本任务提交 13:04），且全仓 `docs/` **无任何先期记录**（我自己 12:35 那份日志里既无 `tmp-hook-probe` 也无 `probe` 字样）→ 判定为**我写了但日志漏记**，源自一轮上下文压缩丢失的探索（v1→v2 迭代），事后只记得 `.git/agent-tag-probe*.mjs` 那 4 个。内容对比也支持同源：两者都严格套用 AGENTS 第 17 条清理范式（`mkdtempSync` + `cleaned` 幂等 flag + `process.on('exit')` + SIGINT 130/SIGTERM 143 + `maxRetries`/`retryDelay` + 失败打印残留路径），但属**不同迭代**（trailer 键 `Agent-ID` vs 最终 `Agent`、兜底值 `unknown` vs `unmarked`、用例分组 `A/B1/B2/C/D/E/G/H` vs `A/B/C/D/D2/E/F/G`、且它测了 `post-commit` 计数与 `git commit -F -` stdin 而我没测）。**保留的有效发现**：`tasklist \| findstr codex` 零命中而 agent 实际在跑 → 第 22 条的进程名判据确有盲区（跑在 `node.exe` 下的 agent 抓不到）。**已立 AGENTS 第 31 条**：判定「不是我写的」必须查日志 / 读内容 / 对 mtime，禁止靠记忆；给不出证据只能写「作者未确认」。 |
| **agent 自声明锁只防「约定内实例」，防不了 Codex** | ✅ **已落地**（`scripts/agent-lock.mjs`，2026-10-29） | 解决 AGENTS 第 22 条盲区②（进程层判不出身份）。**根因实测**：本机祖先链每层都是 `node.exe` / `cmd.exe`，所有 `node.exe` 命令行含 `codex\|claude\|cursor\|windsurf\|aider` 的行数 = **0**，而我自己就坐在这个 0 里 → 「哪个 node.exe 是哪个 agent」在进程表里不存在。**方案**：`.git/concertoai-agent.lock`（JSON + 心跳，TTL 10 分钟），`status` / `claim` / `heartbeat` / `release`，退出码 0 可用 / 1 被他人新鲜持有 / 2 用法或环境错误；13 个场景实测通过（越权 heartbeat/release 被拒、幂等 release、心跳过期可接管并打印接管对象、损坏锁不静默当空）。**明确局限（勿误解为「解决并行体」）**：① 只防**约定内**我自己的第二个实例；② **防不了 Codex**——它不写锁就完全无效；③ 防外部 agent 只能靠**编排层（一个仓库一个写者）+ 事后 trailer 审计（第 30 条）**；④ 锁在 `.git/` 下不进版本库，新克隆天然没有锁（无需配置，但也没有跨机器语义）。 |
| **锁的 13 场景转 `tests/` 用例** | ⬜ **待办**（**等锁在 T23 实战用几次之后再做**，现在不急） | `scripts/agent-lock.mjs` 的 13 个验证场景目前是**一次性手工脚本**（跑完已删），未进 verify 自动化覆盖。**刻意延后**：先让锁在 T23 真实任务里用几次，暴露设计问题再补测试——① TTL 10 分钟对长任务够不够（长任务中途不刷心跳会被误判 stale 接管）；② claim 是否真有竞态（两实例同时 claim 靠 `renameSync` 原子替换，但「先读后写」之间仍有窗口）；③ `--owner` 经 npm 传递要 `--` 分隔，是否符合实际使用习惯。**设计未稳定就锁死测试，设计一改测试跟着返工**。补齐时用例清单：越权 heartbeat / release 被拒、幂等 release、心跳过期可接管并打印接管对象、损坏锁 status exit 1 / claim exit 2、三档 status 退出码（无 owner 或他人 owner → 1，本人 → 0）。属代码改动（新增 `tests/` 文件），需单独授权。 |
| **4 个既有 pty 脚本的依赖声明（存量野生依赖）** | ✅ **已随 A1 修复**（2026-10-29） | 存量问题，非 T23 引入：`scripts/pty-drive.mjs` / `pty-drive-411.mjs` / `pty-drive-p0.mjs` / `pty-drive-t13.mjs` 四个脚本都 `import pty from 'node-pty'`，但 `package.json` 无声明、`package-lock.json` 全文搜不到 `node-pty` → 只有「开发者本机手动装过」才能跑，**新克隆 `npm ci` 必崩**。A1 把 `node-pty` 写进 `devDependencies` 后，5 个脚本（4 既有 + 新建 `pty-drive-v50.mjs`）在新机器均可跑。**验证**：`npm ci` 实测 added 167 packages、node-pty 1.1.0 装上、`require('node-pty').spawn` 可用；`pty-drive-v50.mjs` 六步断言全 PASS。**遗留**：`node-pty` 上游**无 linux 预编译包**（只有 win32-x64/arm64 + darwin-arm64/x64），Linux 走 `node-gyp rebuild` 源码编译，需 python3/make/g++；CI 的 ubuntu job 未实测（CI 不执行 pty 脚本，风险仅在 `npm ci` 编译阶段）。已在 README「开发环境补充说明」写明。 |
| **锁只约束「约定内实例」，约定外防不住（已实证）** | ⚠️ **已知局限**（2026-10-29 实证，非理论推断） | T23.1 开工时取证：`package.json` / `package-lock.json` / `README.md` / `scripts/pty-drive-v50.mjs` 四处改动 `mtime` 为 13:49–13:54，而我的锁心跳在 13:37 / 13:44 / 13:55 / 13:57 均**新鲜有效**、锁一直由我持有（`startedAt` 05:35:02Z = 我首次 claim）→ **文件在我持锁期间被另一个实体写入，锁完全没拦住**。提交痕迹取证：`git log --all --format="%an\|%ae"` 作者全集只有 `root` 一个、`git log --since="2026-10-29 13:45" --all` 只有我自己那一笔 → **无第二作者提交痕迹**，即「写了但没提交」。**结论**：`scripts/agent-lock.mjs` 只能防「约定内我自己的第二个实例」，**防不住不写锁的实体**；防外部写入仍只能靠编排层（一个仓库一个写者）+ 事后 trailer 审计（AGENTS 第 30 条）。处置流程已立 AGENTS 第 32 条（取证 → 查提交痕迹 → 验证后采用或停手 → 锁证据如实记）。**已实证：持锁期间（心跳 13:37 / 13:44 / 13:55 / 13:57 新鲜）文件被写入，锁没拦住。结论：锁不能作为「我是唯一写者」的证据，只能作为「约定内实例互斥」的声明。** |
| **T23.1 全量回归** | ✅ **完成**（2026-10-29，四项验收全过） | ① **verify 全绿**：155 文件 / 2208 用例（要求 ≥130 文件 / ≥1600 用例，下限已超）；② **bench 8/8 达标**：审批 P95 **16.11ms** / 预算 150ms、最坏 **16.11ms** / 预算 400ms（`analyzeDiff` 100 行 P95 0.33ms/5ms、500 行 P95 1.18ms/20ms、单规则 10 万字符 max 0.67ms/20ms、`analyzeImpact` 200 文件 max 17.63ms/80ms、超时路径 1.46ms、超大 diff 降级 0.07ms）；③ **PTY 端到端** `scripts/pty-drive-v50.mjs`（新增 431 行，本地 mock SSE 零网络零真钱）六步断言**全 PASS**：进 chat 首屏 → 审批框出现 → 含「风险点/影响面（该文件被 1 个文件引用 server.js）」→ ⚠️ 高风险审批 → 按 n 后 `reflections.jsonl` 有 1 条 → `/hints off` 回执；跑后自证「PTY 已终止 / mock 已关 / 临时目录已删」；④ **安全回归** 10 文件 / **174 用例全绿**（`tools/edit` `tools/shell` `ui/approval-integration` `ui/app` `ui/approval-degrade` `ui/approval-reflect` `ui/approval-modal` `store/config` `store/migration` `cli/verbs-guard`）。**已知噪音（刻意不吞）**：脚本退出后 stderr 打 `Error: AttachConsole failed`（node-pty/ConPTY 清理阶段上游行为，不影响退出码 0）；不吞的理由已写入脚本注释——吞掉会掩盖「上游行为前移到断言阶段」的信号。**依赖**：`node-pty` 本轮从野生依赖转正进 `devDependencies`（见下条）。 |
| **AGENTS 第 32 条：工作区非己改动处置流程** | ✅ **已立**（2026-10-29） | 四步：取证（第 31 条三判据）→ 查提交痕迹（`reflog` + `git log --since --all` + author 全集）→ **验证后采用或停手**（不得直接提交来历不明改动；涉安全边界即停手问）→ 锁证据如实记（持有锁期间被写入 = 锁防不住约定外）。 |
| **10-29/10-30 踩坑记录与执行日志欠账（2026-10-30 用户质问后补写）** | ✅ **已补**（2026-10-30） | 用户质问「20261030 日志写得很少，29/30 日踩坑也写得很少」。**实测盘点承认欠账**：10-29 执行日志 12 个 / 踩坑 **1** 个；10-30 执行日志 **1** 个（覆盖 00:13–01:55：K16 修复 + 自审）/ 踩坑 **0** 个；本轮 publish 任务开工未落日志（违反「每次任务开始立即新建 execution-log」）。**补写**：执行日志 `docs/execution-log-20261030-014100.md`（发布逐项自证 + E403 实况 + C6 实测校正 + 缺口量化盘点）+ 4 条踩坑（`2026-10-30-子代理全失败却报未发现问题` / `2026-10-29-同一事实多处各解析一次` / `2026-10-30-publish被2FA阻断与OTP窗口被verify吃掉` / `2026-10-30-证据归属错与探针空转`）+ `AGENTS.md` 探针通电条**适用范围由「注入类」扩至「检索类 + 归因类」**。**未单独立条的三条**（`reset --hard` 抹未提交改动 / 锁不能证明唯一写者 / K15 成本记账自欺**未修复**）理由写在执行日志 §七，避免为凑数而写 |
| **v5.0.0 发布执行（publish + tag + 线上验证 + 归零）** | ✅ **完成**（2026-10-30 02:00–02:07） | ① `npm publish` 成功：`+ @concertoai/cli@5.0.0`，171 文件 / 988.1 kB / shasum `bb96ac06`；**服务端传播约 100 秒**（0–83s 单版本接口 404、第 7 次轮询 100s 转 200），最终 `dist-tags = {"latest":"5.0.0"}` 且**线上 shasum 与本地一致**（证明是同一份产物）。② `git tag -a v5.0.0` + `git push origin v5.0.0` 成功，`git ls-remote --tags` → `2e84d8a…refs/tags/v5.0.0`。③ 隔离目录 `npx --yes @concertoai/cli@5.0.0 --version` → **`5.0.0`**，`--help` 首屏正常。④ 临时目录/探针已清理（`fs.existsSync` 复核 false）。完整逐项记录见 `docs/execution-log-20261030-015900.md` |
| **已发布 tarball 内 README 是过期口径** | ✅ **已裁决：不发 5.0.1**（2026-10-30 用户裁决） | 用户裁定「只修 README 一句文案不值得单独占版本号，等下次实质改动顺带修正；npm 页面显示『待发布』不影响功能、安装、`--version`」。**机制侧已修**：README 改为恒真表述 + AGENTS 发布步骤加两项进包自检 + 踩坑记录落盘，下次发版自动带上正确文案。**不再单独发版** |
| **（历史记录）已发布 tarball 内 README 是过期口径——取证与根因** | 📌 存档 | **实测取证**：解开线上 `cli-5.0.0.tgz` → `package/README.md` 里写的是「v5.0.0 **待发布**…被账号侧 2FA 阻断，处理中」，而 npm 页面直接渲染该 README → 访客看到「还没发布」。**功能零影响**（dist 正确、`--version`/`--help` 均正常），纯文案过期。**根因**：`files` 白名单**管不住** `README*`/`LICENSE*`/`package.json`（npm 强制包含），发布瞬间的 README 被打进不可变快照。**已做**：README 状态行改为**恒真表述**（「版本：v5.0.0 + verify 结果」，全文已无「已发布/待发布」字样）+ AGENTS 发布步骤新增两项进包自检 + 踩坑记录 `2026-10-30-files白名单管不住README且发布后不可改.md`。**待裁决**：① 发 5.0.1 纯文档版；② 接受现状等下次实质改动顺带修正；③ 仅机制修复（已做）不再发版 |
| **`refs/heads/main` 远端落后约 100 个提交（含整个 v5.0）** | ✅ **已推送并验证同步**（2026-10-30，用户裁决「不涉及 force、不改写历史，推」） | 推前先证快进安全：`git merge-base --is-ancestor origin/main HEAD` → **exit 0**（远端是本地祖先，无需 force）。`git push origin main` → `0241fc6..07d7af7 main -> main`。推后复核：`git log origin/main..HEAD` **空**、反向 `git log HEAD..origin/main` **空**、`git rev-parse HEAD` 与 `origin/main` **同为 `07d7af7`**。另用 `git show origin/main:...` 直读远端内容佐证「拉 main 能拿到 v5.0.0 代码」：`src/version.ts` = `5.0.0`、`package.json` version = `5.0.0`、`CHANGELOG.md` 含 `## [5.0.0] — 2026-10-30` |
| **`v3.2.0` 远端 tag 与本地指向不同提交——需单独确认哪个是对的再处理** | ⬜ **待办**（2026-10-30 用户裁决：**不现在修**，`--force` 改历史 / 删本地 tag 均有风险；`v5.0.0` 已推成功，不影响当前发布） | **触发场景**：`git push --tags` exit 1，落盘读到 `! [rejected] v3.2.0 -> v3.2.0 (already exists)`。**实证（已用探针取证，勿凭印象）**：两个都是**轻量 tag**，指向**不同提交**——本地 `v3.2.0` → `9921a77`（2026-08-11 20:03 `fix(self-heal,team,qa): 修复手工测试发现的 3 个问题`）；远端 `v3.2.0` → `4739c82`（2026-08-11 18:11 `chore(release): 3.2.0`）。祖先关系：`4739c82` **是** `9921a77` 的祖先（远端提交更早），两提交**都在** `origin/main` 历史内；本地另有 `351a069 chore(release): v3.2.0 发布收尾（T6.4 完成 + T6.5 报告同步）`。**倾向**：按「发布 tag 应指向发布提交」的惯例，远端（`chore(release): 3.2.0`）更像正确目标，本地 tag 疑似在发布后被移动过；**但尚无决定性证据**（不排除当时有意把 tag 打到修复后），故**按要求只记录，不动手**。**处置候选**（届时需人工确认语义）：① 认定远端正确 → `git tag -f v3.2.0 4739c82` 使本地对齐（**本地操作，不碰远端**，推荐）；② 认定本地正确 → `git push --force origin v3.2.0`（改写远端引用）；③ 认定历史无价值 → 双向删除。**取证命令备忘**：`git rev-list -n 1 v3.2.0` / `git ls-remote --tags origin v3.2.0`（**注意 Windows cmd 下 `rev-parse v3.2.0^0` 的 `^` 会被转义吃掉变成 `v3.2.00`，必须改用 `rev-list -n 1`**） |
| **v5.0.0 发布状态口径（README 状态行 / CHANGELOG 落版 / C6 暴露面）** | 🟡 **部分闭环**（2026-10-30 用户裁决） | ① **README 状态行已改为恒真表述**（「版本：v5.0.0 + verify 结果」，全文已无「已发布/待发布」字样——先按裁决改「待发布」消除假陈述，发布后再按新规范去掉状态语义，机制上杜绝「包内快照落后」，见上一行）；② **CHANGELOG `## [5.0.0] — 2026-10-30` 已落版**（`## [Unreleased]` 清空 + 补 K16/K7 修复条目 + 无破坏性变更声明 + 发布门实测 + 依赖审计口径），与 `npm publish` 同一次提交（`ac41ada`）；③ **C6 维持「已记录待升级」直接发**，README 写明「不声称 0 漏洞」+ 实测 4 high/2 moderate + `zod` 需 ≥4.6.6、`vitest` 需 >4.1.10 + **依赖不打进 tarball、用户安装解析到已修复版本、受影响的是本仓库 node_modules/lockfile**；④ 2FA 阻塞已解除（用户换 token），publish 于 2026-10-30 02:00 成功 |
| **T23 收尾剩余遗留总表（2026-10-29 用户裁决：全部记看板、不擅自动）** | ⬜ **待办**（逐条见本表对应行） | 用户明确「其余遗留都记 TASKS，不擅自动」，四条：① `tests/cli/freeze.test.ts` **✅ 2026-11-07 已建立**（见本表下一行；空着的那三条仍未动）② `CHANGELOG` 的 v4.1.1 热修条目**✅ 2026-11-07 已归档**（见本表对应行；实际位置不在 4.1.0 下而在 5.0.0 小节内，任务描述已纠正）③ `user-guide.md` 2 个重复 H3「### 对话内命令」（见本表对应行，存量）④ **T23.3（手工测试报告 07.5/07.11）/ T23.4（自审 + 发布）未做**——T23.3 本轮启动（8 场景），T23.4 待 T23.3 闭环后开工。**此行的作用是：不留「只在对话里说过」的遗留**，任何一项动手前先在这里改成 ✅ 或写明授权来源。 | 
| **`tests/cli/freeze.test.ts`**（T20 遗留） | ✅ **完成**（2026-11-07） | 冻结三条判据全部代码化：`src/market/` `src/plugin/` `src/agents/` `src/lsp/` **文件清单**双向精确相等（非只数个数，台账 6/7/8/5 第二把锁）+ `src/` **23 个一级目录**精确集合相等（禁前缀匹配，`agent`/`agents` 并存显式断言）+ 真跑 `--help --all` 的 **26 条命令**集合相等（不读源码字面量）。**26 用例 / 7 条反向自证（N1–N6/N8）+ 1 条正例（N7）+ 7 个变异探针（M1–M7）**，每个探针实测「改坏必红且红在指定用例 → 改回必绿」。**换环境实测抓到并修掉一次真实假红**：`LUMEN_LOCALE=en npm run verify` 3 红，根因是 LSP 修复副本（`src/lsp/diagnostics.ts` 的 biome `includes` 约束必须在 `src/` 下建临时目录）被当成「新增一级功能目录」→ 改为不统计 `.` 开头条目（代价已写进 `isCountedEntry` 注释与 `FEATURE_FREEZE.md` §五）+ N8 双向断言 + `.gitignore` 挡残留。同时修掉 `noExportsInTest` / 格式 7 处 lint 错误。`npm run verify` **167 文件 / 2463 用例**全绿（zh + en 双环境同数）。 |
| **CHANGELOG 的 v4.1.1 热修条目未归档** | ✅ **完成**（2026-11-07） | **修正了任务描述里的一处误判**：条目**不在** `[4.1.0]` 下，而是整块落在 `## [5.0.0]` 小节内部（`[Unreleased]` → `[5.0.0]` → `[4.1.0]` 的小节边界使然）——**读者会以为这些 workflow 修复属于 v5.0.0**，属实质性归类错误，不只是格式问题。做法：新建 `## [4.1.1] — 2026-08-17`，把 5 条 `Fixed` + `### 测试` 小节归位（**正文一行未改**，只补标题与摘要行），删掉两条「待归档」自注。**日期取证**：tag `v4.1.1` → `345b032`（08-17 02:34）／bump `a4dae3d` 02:32／热修代码 `aabde3a` 08-16 00:11 ⇒ 取发布日 **2026-08-17**。**用例数 1402 → 1404**（两条独立路径同值：测试小节自述「P0 追加 2 用例」= 1402+2；tag 提交标题「verify 1404」；且与 `[5.0.0]` 发布门描述一致）。校验：临时脚本断言顺序／残留／归类／数字四组全 PASS + **反向自证**（内存改回 1402 ⇒ 断言翻红，实测翻红），过程中抓出两次探针自身缺陷（粗粒度假红 + Markdown 粗体导致改坏空转）。顺带发现 `search_content` 传单文件路径静默 0 命中的工具事故（已落踩坑记录）。 |
| **`user-guide.md` 有 2 个重复 H3「### 对话内命令」** | ⬜ **待办**（存量问题，非本轮引入） | 改前即存在（分别在「跨会话记忆」与另一节的子结构下）。C1 裁决「只补缺的、有的不动」，故本轮未动。需判断：是两组不同上下文各自的「对话内命令」（合理），还是复制粘贴重复（应改名区分）。 |
| **手册 `init` / `update` / `ccai` / `PROJECT_GUIDE` 缺独立章节** | ⬜ **待办**（**单开任务补**，2026-10-29 用户裁决：**不并入 T23.3**） | 现状（T23.2 实测计数）：`concertoai init` 仅 2 处顺带提及（场景提示的命令行 + 提示表）、`concertoai update` **0 处**、`ccai` 短命令 **0 处**、`PROJECT_GUIDE.md`（init 双输出的第二份文件）**0 处**——四者都没有像 `check` / `commit` / `fix` / `review` 那样的独立章节。**裁决理由（用户原话）**：C1 的范围是 `commit` + 场景提示，这些不在；T23.3 是手工测试报告，塞「补手册」会膨胀范围。**不擅自动**：单开任务补，补时按 C1 口径先核对再补缺，不重写已有节。 | 
| **T23.3 手工测试报告（07.11）** | ✅ **完成**（2026-10-29，报告落盘**待用户确认**） | 产物 `docs/07.11-手工测试报告-v5.0.md`：8 场景实测 **124 PASS / 1 FAIL**（唯一 FAIL = 场景 7 `--fix`，根因 K10 属真缺陷）。5 个驱动脚本（`scripts/t233-scenarios-12.mjs` / `cli-drive-t233.mjs` / `pty-drive-t233.mjs` / `t233-scenarios-67.mjs` / `real-key-t233.mjs`）+ 3 份证据（`t233-evidence-doctor-bug.md` / `t233-evidence-run1-leak.md` / `t233-evidence-init-gaps.md`）。性能实测：审批 P95 **15.25ms**（预算 150ms）、UI 端到端 P95 **≤13.86ms**、bench 8/8 + 21/21 全达标。真 Key 实花 **≈¥0.88**（基线 ¥8.52 → ¥7.64），单场景最大差额 ¥0.39，**未触及 ¥1 熔断**。**按用户裁决：只记录不修 bug**——12 条已知问题（K1-K12）逐条落表（见下三行）。 |
| **K10 `review --fix` 不传 `-m` 时 100% 失效（🔴 发布门阻塞）** | ✅ **已修复**（2026-10-29，用户授权单开任务） | **根因**：同一个事实两处各解析一次——`src/cli/review.ts` 审查阶段用 `options.model ?? resolveModel(undefined)`（有默认值），`--fix` 却拿原始 `options.model`（用户不敲 `-m` 时是 `undefined`）→ `reviewer/autofix.ts` 据此判「未配置模型，无法生成修复补丁」，**有可修点也 100% 修不动且原因说反**。**修法**：模型在命令入口**只解析一处**（`const model = options.model ?? resolveModel(undefined)`），审查与 `--fix` 共用；`FixPhaseParams.model` 由可选改**必填**（漏传编译期就红）；`autofix` 把「缺客户端」与「缺模型」两种降级原因**分开说**。**复验**：单测 3 条（含源码护栏「`options.model ?? resolveModel` 全文件只 1 次」+「`--fix` 不再拿原始值」）；**端到端 PTY + 真 Key + 真审批 9/9 PASS**，`修复结果：已修 3 个 / 需人工 2 个 / 已回滚 0 个`，文件真被改（补 JSDoc），且「未配置模型」不再出现。证据 `.git/t233-67-transcript.json`。 |
| **K1 + K2 `doctor` 两个 🔴（用户裁决：发布门阻塞，需修）** | ✅ **已修复**（2026-10-29，与 K10 同一任务） | **K1**：新增 `MigrationIntegrity.everMigrated`（只认迁移写盘留下的 `_migrated: true`），仅「**真迁过、但备份丢了**」才判失败（旧判定 `ok = migrated && backupExists` 等于给从没迁移过的新用户索要 `.v3.bak`）；失败行**同时打 `❌`**（屏幕与退出码一起表态）；文案拆 `migrationBackupLost` / `migrationBackupNotNeeded`。**K2**：新增 `common.ts` 的 **`resolveApiKeyWithConfigFallback()`** 作 Key 解析**唯一链路**（CLI > env > active account > config.json），`getApiKey()` / `tryGetApiKey()` / `doctor` 三处全改用它（此前三处各写一遍，`doctor` 那处漏了 config 回退 → 引导让人去验证却被告知「未设置」）；补 `keySource: 'config'` 标注 + 两处来源标注收敛到 `keySourceNote()`；缺 Key 时的余额行改为列出三种真实生效的配置方式。**复验**：单测 12 条（doctor 6 + migration 2 + common 4）；**端到端 11/11 PASS**（新用户迁移项 ✅ 说「无需备份」；迁过且备份丢失 → ❌ + exit 1；只写 config.json 的 key → `✅ API Key: 已设置（来自配置文件…）` + 余额可查 + **exit 0**）。 |
| **K3-K9 / K11 / K12 其余 9 条已知问题** | ⬜ **待办**（体验与说法类，**不阻塞发布**，建议发布后单独一轮） | 逐条含证据与修法见 `docs/07.11-手工测试报告-v5.0.md` §四。摘要：**K3** init 依赖统计不认 CJS `require()` → CJS 项目「连锁反应」恒「未检测到」；**K4** 删除类规则 `\bunlink\s*\(` 漏 `unlinkSync(`（口径与 write 规则不一致，实测删文件项目报「未检测到」）；**K5** 「未检测到顶层目录：未检测到」双重否定；**K6** `init --force` 摘要与首次逐字相同（没说「已覆盖」）；**K7** 无 `verify` 脚本项目里 `review` 写「自动测试：❌ 失败」（应是「未运行」）；**K8** 非 TTY 下 `review --fix` 先跑完整轮审查再拒修复（白花一轮钱）；**K9** git 身份未配时 `commit` 回吐英文原始错误并截断（`Omit --gl…`）；**K11** 同一文件三次审查 A 级数 12/9/4（波动大）；**K12** 场景提示指向 `self-heal` 而非动词 `fix`。 |
| **pty/mock 测试脚本拼 env 纪律（AGENTS 第 31 条「探针自证」变体）** | ✅ **已在代码落地**（2026-10-29，写进 3 个脚本注释与实现） | **纪律两条**：① **拼 env 不能直通 `{...process.env}`**——mock 场景必须经单一出口（`childEnv()`）显式 `delete DEEPSEEK_API_KEY`，否则开发机真 Key 按「环境变量 > config」（ADR-029）顶掉 mock → **真花钱 + 断言假绿**（首轮实测泄漏 ¥0.0058/次，见 `.git/t233-evidence-run1-leak.md`）；② **mock 测试必须有 `MOCK_HITS > 0` 探针通电断言**——mock 一次都没收到请求时，「审批框出现了」这类断言照样可能过（走的是别的路径），全绿等于没测。**已落地位置**：`scripts/pty-drive-t233.mjs`、`scripts/cli-drive-t233.mjs`、`scripts/real-key-t233.mjs`（真 Key 方向相反：只给真 Key、绝不落盘）+ 报告 §五。**下次写任何 PTY/mock 驱动脚本先照抄这两条。** |
| **K13 `review --fix` 真能修之后，耗时/费用随问题条数线性增长** | ⬜ **待办**（🟡 体验问题，**不阻塞发布**，用户裁决「只修 K10/K1/K2」故本轮不动） | 复验时实测：首版 fixture（注释与实现不符的 `sum`）被审出 **14 条**建议级问题 → `--fix` 逐条调模型生成补丁 → 180s 与 245s 两次预算都跑不完（被 PTY 计时器杀掉，拿不到「修复结果」行）。**这恰恰是 K10 修好后才暴露的问题**（修复前一条都不修，所以瞬间结束）。建议下轮：`--fix` 加「最多修 N 条 + 明确告知还剩几条 + 进度可中断」，与 T16 `fix` 的 `MAX_SELF_HEAL_ATTEMPTS` 同口径。已记报告 §10.3。 |
| **测试脚本：审批类交互必须 `y` + `\r` 两步** | ✅ **已落地**（2026-10-29，写进 `scripts/t233-scenarios-67.mjs` 注释） | 复验 K10 时我最初只发 `y` 不发回车 → 进程一直等 `promptLine` 读整行 → 被预算计时器杀掉，**两次误判为「预算不够」**（先加预算到 245s，仍一样红才定位到真因）。**纪律**：任何走 `promptLine` 的交互（`commit` 审批 / `--fix` 批审批 / `init` 覆盖询问 / `login` 输 Key）在 PTY 脚本里都要「字符 + `\r`」两步，且两步都以同一就绪门（出现提示文案）为前置。**不要用「加大超时」掩盖「没发回车」**。 |
| **K15 成本熔断判据失效（🔴 纪律级，复验时发现）** | ✅ **已修复**（2026-10-31，按用户「继续」执行原修法 ①②；③ 见行尾） | **根因**：`balance` 结算有延迟且只 2 位小数 → 「场景前后差」在刚跑完时恒为 **¥0**，于是「单场景超 ¥1 立刻停」**在真正超支时不会响**（实证：`--only=7` 实花 **≈¥2.11** 却打印「差 0」）。**修法（① 计量）**：`src/model/usage-tally.ts`（新增）+ `DeepSeekClient.recordUsage` —— 响应 `usage` 在 **client 单点**捕获，按**本次请求的模型与时刻**用 T7 `costFor` 就地计价（覆盖 loop / autofix / commit-message / self-heal **四条花钱链路**，共用同一 client 实例故无需各自透传）；`measured` 把「花了 0」与「量不到」分开，量不到时三动词说「未统计」，**不打印假 ¥0**。**（② 可见）** `src/cli/usage-line.ts`（新增）+ `review` / `commit` / `fix` 结束各打一行「💰 本次消耗：N 次调用 ｜ 输入 A / 输出 B tokens ≈ ¥C」（6 位小数，i18n zh/en 同构）。**（③ 闸门）** `scripts/lib/cost-gate.mjs`（新增纯函数 `parseCostLine` / `gateDecision` / `totalGateDecision`）+ 两个驱动脚本删掉余额差记账改读成本行，**读不到 → fail-closed 停手**，`T233_COST_LIMIT` 可注入阈值做闸门自证。**真 Key 实测（2026-10-31 15:0x）**：`real-key-t233.mjs` **23 断言全 PASS**——场景 6 本地累加 **¥0.001255** 而余额即时差 **¥0**；场景 7 本地累加 **¥0.118300**（review ¥0.0595 + `--fix` ¥0.0588）而余额即时差 **¥0.02**，约 10 分钟后重读追到 **¥0.09** —— 这就是旧口径「差 0 / 差一分钱」完全看不见的钱。**回归**：`npm run verify` **2310 全绿**（基线 2254，**+56**：usage-tally 13 / client 7 / usage-line 9 / review 3 / commit 3 / fix 4 / cost-gate 18）；`LUMEN_LOCALE=en` 换环境复跑全绿 + 探针自证（`balance` 输出切英文）。**未并入**：原 ③「`--fix` 最多修 N 条」= **K13**，仍单独挂账（熔断是事后刹车、硬上限是事前油门限制，二者配套，等裁决）。 |
| **K16 审查子代理全失败却报「✅ 未发现明显问题」（🔴 假绿，复验时发现）** | ✅ **已修复**（2026-10-30，用户授权独立提交 `438a8b4`） | **两段修**：① 首版 `3e3ba6a` 加了 495 行源码 / 0 行测试，行为对但**带 `TypeError` 提交且 verify 全绿**——`engine.ts` 用 `def.name as ReviewAgentGroup`（`review-architecture-style`）查 `AGENT_DIMENSIONS`（键为 `architecture-style`）得 `undefined`，5 组全中，401 一跑就崩在 `incompleteCount`，报告根本渲染不出来。② `438a8b4` 新增 `reviewGroupOfAgentName()` 唯一映射入口（取不到返 `undefined`，禁 `as`）+ `incompleteCount` 加 `Array.isArray` 守卫 + 花 token 前校验映射 + 删重复 `AGENT_DIMENSIONS_MAP`。**顺带修**写测试时抓到的真 bug：`classifySubagentFailure` 把 spawner 原话「子代理达到 5 轮上限」归成「网络不可达」（network 正则含裸「代理」）→ `turn-limit` 判定前移 + 正则改「代理连接/代理不可用/代理不通」。**测试 2225→2254（+29）**，探针通电已自证（放回 `as` 则 3 条 e2e 立刻红）。真实 401 探针 exit 1 + `0/9 维已审` + 原因 + 下一步。 |
| **K14 `review` / `commit` / `fix` 不读 config 的 `providers.deepseek.baseUrl`（🟡，复验时发现）** | ✅ **已修复**（2026-10-31） | 现象：`review` / `commit` / `fix` 构造客户端只 `new DeepSeekClient({ apiKey })`，**丢掉 `baseUrl`** → 配了自定义端点（企业代理 / Ollama 兼容网关 / 自建中转）的用户，`chat` 走自定义端点而这三个动词静默改打 `api.deepseek.com`（要么 401、要么按官方价真花钱），用户完全看不出来；K15 的成本回执还会据此报出「不是这笔账」的金额（假账单）。**修法**：`cli/provider-runtime.ts` 新增 `resolveVerbRuntime()` / `resolveVerbClient()` / `buildVerbClient()` / `needsVerbApiKey()` / `isOfficialDeepSeekEndpoint()`，三动词**全部改走它**（唯一解析入口；入口只解析一次后传 `runtime` 下来）；DeepSeek 才做 `resolveModel()` 模型表校验（否则 ollama 用户被「未知模型」挡死）；入口**先解析端点再判 Key**（`needsVerbApiKey` 收窄到 deepseek，ollama 不再被 Key 引导挡在门外）；三动词补透传全局 `--provider`；成本回执新增 `customEndpoint` 维度（非官方端点标注「按公开价估算，非账单」）；网络不可达文案不再写死 `api.deepseek.com`。**回归**：`npm run verify` 全绿 **2344**（基线 2310，+34）；`LUMEN_LOCALE=en` 换环境复跑全绿（并自证 `--help` 随 locale 切英文）；真端到端自证（假 Key + `baseUrl=127.0.0.1:9`）输出 `fetch failed` 且无 `401/request_id`。顺带发现并记录 **K17**。 |
| **复盘归因错先查编排层有没有并行体** | ⬜ **待办**（下次复盘时执行） | v5.0 T22 复盘把外部 agent（Codex）并行写入的 `2c20945` 误记成「自己范围没做全」，性质判断错了一整轮。**下次复盘若出现归因错，先查编排层有没有并行体（`tasklist \| findstr /i codex`），别急着改 loop 流程。** 这条是本次事件的真病根：属元认知提醒、无可机械判据，故**不写入 AGENTS**，但必须留在看板上，不能只活在对话里。 |
| **C1 未知命令/未知选项走 commander 英文报错（🟡 中文优先缺口，T23.4 自审发现）** | ✅ **已修复**（2026-11-03 提交 `4b4d7ac`，2026-11-04 补文档与否定面护栏） | 实测：`concertoai bogus-xyz` → `error: too many arguments. Expected 0 arguments but got 1: bogus-xyz.`；`--bogus-opt` → `error: unknown option '--bogus-opt'`。**三条问题**：① 全英文（违背「全中文交互」定位，而这恰是新用户最高频的失败）；② 说反了原因（用户以为参数给多了，实际是**命令名不存在**）；③ 无下一步（不提示 `--help`、不列可用命令、无「你是不是想输入 x」）。**根因**：`src/cli/index.ts` 末尾直接 `program.parse()`，无 `configureOutput` / `exitOverride` / 通配 `.command('*')`；`src/i18n/zh.ts` 搜 `unknownCommand`/`unknownOption` **0 命中**（从没为这条路径写过中文）。**修法**：通配命令兜底 + 中文文案 + 最近命令建议（Levenshtein ≤2），zh/en 同构。证据见 `docs/08-审查记录/REVIEW-v5.0-self-review-2026-10-30.md` §2.3。**闭环（2026-11-04）**：`src/cli/cli-errors.ts`（唯一渲染点，与 K17 `fatal-report.ts` 同构）+ `src/cli/index.ts` 挂 `configureOutput`/`exitOverride`（**必须在注册子命令之前**）+ zh/en `errors.cliArgs` 段；八类 code 映射、顶层多余参数**归类修正**为「没有这个命令」、未知 code 回落原文、建议阈值实测校准为「距离 ≤2 且相似度 >0.5」（初版 ≤3 时 `bogus-xyz→balance` 属瞎猜）。回归 `npm run verify` **165 文件 / 2416 用例**全绿 + `LUMEN_LOCALE=en` 同数全绿。决策 D90；踩坑 `docs/09-踩坑记录/2026-11-04-编辑距离漏加一导致建议乱猜.md`（含**否定面 + 变异探针**证据）。 |
| **C2 help 选项说明混英文（🟡 与 C1 同源，自审发现）** | ✅ **已修复**（2026-11-05，与 C1 同批） | `-V, --version  output the version number` / `-h, --help  display help for command` 是 commander 默认串，主 help 与所有子命令 help 都有。不影响可用，但破坏「全中文」一致性。**闭环**：`.version(VERSION, '-V, --version', t().cli.versionOption)` + `.helpOption('-h, --help', t().cli.helpOption)`，zh/en 词典各 +2 键；**必须在注册子命令之前调用**（`copyInheritedSettings` 只在 `.command()` 时拷贝一次，挪到末尾子命令就不跟随）。真进程实测 zh `-V, --version  输出版本号` / `-h, --help  显示帮助`（`plugin --help` 同）、en 保留原文、两语言 `--version` exit 0。护栏 `tests/cli/help.test.ts` +3（含**子命令 help** 用例与 en 正例自证）。回归 165 文件 / 2416 用例全绿 + `LUMEN_LOCALE=en` 同数全绿。 |
| **C3 `review` 在非 git + 无 Key 时先报「缺 Key」（🟢，自审发现）** | ✅ **已修复**（2026-11-05） | 空目录跑 `review`，第一反馈曾是「未检测到 API Key」，没有先提「这里不是 git 仓库 / 没有可审查的改动」。**根因是顺序不是文案**：入口 `needsVerbApiKey(runtime) ? await getApiKey() : …` 里 `getApiKey()` 缺 Key 时**打印引导并 `exit 1`**，导致 `runReviewCommand` 的「非仓库 / 无改动」分支永远轮不到执行。**修法**：判定顺序收敛到命令内一处（范围 → Key），入口只递 `runtime`；缺 Key 且真有东西可审时才打 `needsApiKey` + **完整三种配置引导**（仅 deepseek，避免拿 DeepSeek 引导指向 openai/网关用户）。**真进程实测**：空目录 → 「不是 git 仓库」+ exit 1 + stderr 零 Key 引导；有范围无 Key → Key 提示 + 完整引导 + exit 1。测试 +4（含正例对照与源码护栏）+ **e2e +2**（真进程、换 cwd 到非 git 空目录：`tests/e2e/missing-key.test.ts`——单测测不到入口，bug 就在入口），变异探针 3 红 + e2e 2 红。回归 165 文件 / **2430** 用例（zh + en 双环境）。 |
| **C4 审查报告「📊 汇总」表在 0 问题时只剩表头（🟢，自审发现）** | ✅ **已修复**（2026-11-05） | `ReviewerEngine.formatReport` 只列「有问题的维度」，全 0 时输出两行表头，读起来像渲染坏了。**闭环**：三种态分开说——① 有问题 → 照常出表；② 0 问题且审完 → `summaryEmpty`（「✅ 9 个维度均无问题（无需汇总表）」）不出表头；③ 0 问题但**没审完** → `summaryEmptyIncomplete`（不给「9 维都干净」这种假绿）。**第 3 态是强制项**：少它就是 K16「没看 ≠ 干净」的倒退。测试 +3（三态各一，①为正例兜底），变异（`=== 0`→`< 0`）⇒ **3 红 / 45 绿**（除 ②③ 外，既有「空报告 → 显示无问题」也红——它本来就守着这个行为）。回归 165 文件 / 2430 用例（zh + en）。 |
| **C5 未完成行的 detail 内嵌原始 JSON 偏长（🟢，自审发现）** | ✅ **已修复**（2026-11-05） | K16 报告里每行形如 `认证失败（…）（DeepSeek API 请求失败（HTTP 401）: {"error":{"message":"…"},"t…）`，截断 160 字仍偏长、括号套三层；而这一行正是决定「查 Key 还是查网络」的依据。**闭环**：`dimensions.ts` 新增纯函数 `extractJsonErrorSummary()`（只认「JSON 对象 + message 是字符串」，留 `error.message`/顶层 `message` + `request_id`），`condense()` 改为**先压 JSON 再截断**（`CONDENSE_LIMIT`=160）；**提炼失败一律回落原文**（`undefined`，绝不返回空串——解析失败比长十倍更糟）。测试 +6（正例 2 + **否定面 7** + 有牙 1 + 兜底 1），变异（`extractJsonErrorSummary` → `undefined`）⇒「有牙」1 红。 |
| **C6 依赖审计：6 条漏洞，其中 zod 是运行时直接依赖（🔴 发布前需裁决，2026-10-30 版本联动时实测发现）** | ✅ **已修复**（2026-11-05，按选项 ① 执行：`npm audit` 由 **6 → 0**，见 `docs/execution-log-20261105-2222.md`） | **实测 `npm audit`：4 high + 2 moderate（总数 6，非 0）**。旧 README 状态行写的「`npm audit` 0 漏洞」为**过期声明**，已改成指向本条。逐条：**zod 4.4.3（high，直接运行时依赖）**——GHSA-mrhx-c7xc-m3w5「验证超大受限集合时内存耗尽」→ **会随包发布给用户**，需 ≥4.6.6（当前 latest 4.6.7）；**vitest 4.1.10（moderate，直接开发依赖）**——@vitest/mocker 路径穿越/任意文件读，需 >4.1.10；其余 4 条均为开发依赖传递（vite 8.2.1 / nanoid 3.3.17 / source-map-js 1.2.1 / @vitest/mocker）。**`npm audit fix` 跑不了**：`npm error Cannot read properties of null (reading 'edgesOut')`（npm 自身 bug），必须显式 `npm install zod@^4.6.6 vitest@^4.1.11` + 全量复验。修法选项：① 发布前升（推荐，zod 同 major 内 minor，风险低但必须重跑 verify）；② 接受并保持 README 如实声明（现状）。**闭环（2026-11-05，选项 ①）**：`zod` → **4.6.7**、`vitest` → **4.1.12**（`--legacy-peer-deps`：`npm install vitest` 撞上同一个 `edgesOut` bug）；三条传递依赖 `vite` 8.2.1 / `nanoid` 3.3.17 / `source-map-js` 1.2.1 **仅靠升 vitest 修不掉**（升后仍有 3 high：vite 8.2.1 仍低于 8.2.4），改用 `package.json` **`overrides`** 钉 `vite ^8.2.4` / `nanoid ^3.3.18` / `source-map-js ^1.2.2` ⇒ 实装 vite 8.3.6 / nanoid 3.3.20 / source-map-js 1.2.2 ⇒ **`npm audit` found 0 vulnerabilities**。**新增护栏** `tests/cli/dependency-audit.test.ts`（6 条）：把「已知漏洞的最低已修复版本」钉进仓库（zod 4.6.6 / vitest 4.1.12 / vite 8.2.4 / nanoid 3.3.18 / source-map-js 1.2.2），声明、override、**实装**三处都查，任何人降级即红；含版本比较阶梯自证 + 变异探针（恒 0 ⇒ **1 红 / 5 绿**，实测只有阶梯那条有牙，注释已写明）。**另纠正一处旧文档事实**：README/声明里「运行时依赖会被打包进 `dist/`」为**假**——探针实测（临时改名 `node_modules/zod`）dist CLI 直接 `ERR_MODULE_NOT_FOUND: Cannot find package 'zod'`，证明产物是 external `import`；`THIRD_PARTY_NOTICES` 的说明段与生成脚本已同步改正。回归：`npm run verify` **166 文件 / 2436 用例**全绿，`LUMEN_LOCALE=en` 同数全绿。 |
| **K15 后续①：价格表一手核价（🟡，2026-10-31 复验时发现）** | ✅ **已修复**（2026-11-05：程序化抓取官方定价页复核，flash 输出价 **4.5/9 → 4/8**，见 `docs/execution-log-20261107-0020.md` + `DECISIONS.md` ADR-038「一手核价订正」） | K15 真 Key 复验里，**本地累加 ¥0.118300 vs 结算后余额差 ¥0.09**（约 1.3 倍，2026-10-31 15:0x，¥0.94 → ¥0.85）。差 1.3 倍属「同量级」可接受，但**「≈¥」的可信度取决于 `MODEL_PROFILES` 单价是否与官方一致**，而该表是 **2026-08 的静态快照**（当天是周六 = 空闲档：输入 ¥1/M、输出 ¥4.5/M、缓存 ¥0.02/M）。需：取官方定价页一手核对 flash/pro 双档，若已变价则同步价格表 + 测试夹具；核不到就保持现状并在文档写明「金额是相对量级，非对账级」。**注意**：这条只影响「≈¥ 有多准」，不影响 K15 的结论（旧口径是「差 0 / 差一分」，连量级都不对）。**闭环（2026-11-05，一手核价）**：程序化抓取官方定价页实测，flash 输出价官方 **4 / 8**（空闲/高峰），代码原值 **4.5 / 9 偏高 12.5%**（成本被高估），已订正；pro 三项与 flash 缓存命中/输入价均一致。交叉校验：官方脚注「空闲档是高峰档一半」在 `4/8` 与 `13.5/27` 两组**同时**成立。连带重算：示例用量成本 `0.00948 → 0.00888`、flash→pro 倍率 `3.67 → 3.92`（显示 3.9 倍）、doctor 月成本 `5.69 → 5.33`；`models`/`auto`/`providers`/`slash-model`/`balance` 5 个测试文件按新价重算断言（`tier-label.test.ts` **刻意未动**：它的护栏断言「models.ts 不含高峰价/空闲价字面量」，改法是调整 `models.ts` 注释措辞而非放宽护栏——**护栏不动、被测对象让路**），`user-guide.md` 的 `/model` 示例块由真实处理器**实跑抓取**后替换（顺带修掉三处同时过期：价格 1.5/4.5/0.05、上下文 128,000、倍率 3.0）。回归：`npm run verify` **166 文件 / 2437 用例**全绿（zh + en）。**根因**：ADR-038 那次订正只核了「缓存命中」与「输入」两行，输出价按任务书原值保留，文档写的是「用户未提出订正」——「未提出」被当成了「核对过」。**范围说明**：本条只解决「单价是否准」；「余额结算延迟导致即时差偏小」属 DeepSeek 结算机制，已由 K15 的本地计价绕开（那个修复不改）。 |
| **`en` 词典存量漏译：`balance` 的价格档标签仍是中文（🟢，2026-10-31 换环境复跑时发现）** | ✅ **已修复**（2026-11-03，K18 闭环，见 `docs/execution-log-20261102-232000.md` §七）：`tierLabel()` 从 `src/model/models.ts` **迁到 `src/i18n/index.ts`**（D89，价格层零 i18n 依赖），zh/en 词典各新增 `tierLabel: { peak, offpeak }`；4 个调用点统一改从 i18n 取；顺带补 zh 模板「当前」与模型名之间的空格 | 实测（`k18-probe-after.log`）：`setLocale('en')` 下 `priceTierSummary` 整行 **零 CJK**（`📊 Current DeepSeek V4 Flash off-peak hours: input ¥1/M …`），zh 侧仍是「高峰价 / 空闲价」（存量断言一条未改）。回归：`npm run verify` **163 文件 / 2379 用例**（基线 2367，+12）；`LUMEN_LOCALE=en npm run verify` 同数全绿。新增用例：`tests/i18n/tier-label.test.ts`（12 条，含源码护栏 + 反向样本）；范围外仍挂账：`/model` 整段中文、`auto.ts` 整段中文、StatusBar 剩余字面量 | `LUMEN_LOCALE=en node dist/cli/index.js balance` 实测输出 `💰 Balance: ¥0.85` + `📊 Current DeepSeek V4 Flash **空闲价**: input ¥1/M …` —— 同一行中英混排。属既有 `en.ts` 漏译（本次 K15 只新增 `usage` 段，已确认 zh/en 同构）。修法：把 `tierLabel` 的返回值改为走 i18n（**修前**是 `models.ts` 里写死的中文常量，K18 已迁至 `src/i18n/index.ts`），并补 `en` 断言「无 CJK 字符」。 |
| **K17 `run` 端点点不通时抛未处理 Promise 拒绝、堆栈直接砸屏（🟡，2026-10-31 K14 取证时撞见）** | ✅ **已修复**（2026-11-02） | **现象**（可复现，0 花费）：隔离 `HOME` 写 `config.providers.deepseek.baseUrl = http://127.0.0.1:9/v1` 后跑 `concertoai run 'say hi'`，用户看到的是 `[ConcertoAI] 未处理的 Promise 拒绝，详情见 ~/.concertoai/crash.log` + `TypeError: fetch failed` 完整堆栈（`dist/chunk-*.js` 内部帧），退出码 1；**没有任何一句中文说明**「连不上你配置的端点 127.0.0.1:9」。对照：同一环境的 `review` 走 API 错误路径，给出的是完整中文归因（HTTP 401 + 恢复建议）。**根因候选**：`runTask` 链路未把 `fetch failed` 归一化为 `ApiError`/可读错误（`DeepSeekClient.fetchWithTimeout` 只区分超时与重试，网络层异常原样上抛），而 `cli/run.ts` 的 `safeAction` 未覆盖 → 落到 `crash-handler`。**修法**：`fetch failed`（含 `ECONNREFUSED` / DNS 失败）归一成「端点不可达：<baseUrl>，检查 config.providers.\<p\>.baseUrl 或网络」+ 可操作下一步，与 `review/commit` 的错误措辞同源；补一条单测断言「不可达时不出现堆栈、必出现 baseUrl」。**注意**：K14 修完后 baseUrl 会真正生效，**这条更容易被用户撞到**，建议与 K14 同批或紧随其后。**实际落点（2026-11-02）**：① `deepseek` 客户端新增 `EndpointUnreachableError`（事实字段 `url` / `baseUrl` / `detail`）+ `normalizeFetchError()`，是网络层异常的**唯一**归一点（`streamChat` 首字节前失败 + 流中中断两处）；`isNetworkFailure()` 三层判据（`cause` 链错误码 / **整条链 message 特征串** / 已是归一类型），**刻意不收裸 `TypeError`**（程序 bug 不可说成用户配错）——判据第一版只认 `cause.code`，而 `127.0.0.1:9` 走 fetch 规范的 `bad port` 分支（无 code）导致归一空转，靠**重跑探针逐字读回日志**才发现；② 新增 `src/cli/fatal-report.ts`（`describeFatalError`）作**唯一措辞点**：端点不可达 / 超时 → 一句话 + 下一步、**不打堆栈也不提 crash.log**，其余（含 `ApiError`）→ 消息 + 堆栈 + crash.log；③ `run` / `plan` 补包 `safeAction`（此前 7 个入口只包了 5 个），前缀 `errors.commandFailed` 也入字典（en 用户此前拿到「命令执行失败: Cannot reach…」中英混排）；④ `isRetryable` 改认归一类型，**重试次数不变**（仍 2 次 → 共 3 次请求）。**回归**：`npm run verify` 全绿 **162 文件 / 2367 用例**（基线 2344，+23：`client-network-error` 12 + `fatal-report` 7 + e2e 4）；`LUMEN_LOCALE=en` 换环境复跑全绿；真进程 e2e（假 Key + 死端口 + 隔离 `HOME`）`run` / `plan` 均退出码 1、含完整 URL、无 `TypeError` / `at async` / `crash.log` / 「软件缺陷」，且 en 整段无 CJK。踩坑：`docs/09-踩坑记录/2026-11-02-端点不可达被渲染成程序崩溃.md`；决策 D88。 |

---

### 冻结护栏测试（T20 遗留）实施计划 —— `tests/cli/freeze.test.ts`

> **状态：✅ 已实施完成（2026-11-07），代码与文档同步落盘**
> 实施结果：`tests/cli/freeze.test.ts` **26 用例**，`npm run verify` **167 文件 / 2463 用例**全绿（zh + en 双环境同数）；反向自证 N1–N6/N8 + 正例 N7 + 变异探针 **M1–M7**（原计划 M1–M4，实测后按需新增 M5–M7 钉住「隐藏临时目录」这条假红根因）。
> 与计划的差异（如实记录）：① 用例数 14 → **26**；② 探针 4 → **7**；③ 新增**隐藏条目不计入**的判定（计划里没有，是实测逼出来的）。
> 上游依据：`docs/FEATURE_FREEZE.md` §三 / §五 · ADR-048 / D83 · 本文件「`tests/cli/freeze.test.ts` 未建立（T20 遗留）」行
> 基线取证时间：**2026-11-07 00:44**（本机实测，复验命令见 §7）

#### 0. 前提纠正：被测文件不存在，没有「输出」可依据

指令要求「针对 `tests/cli/freeze.test.ts` 的**输出**」写计划。取证结论如下（四条互相独立）：

| 取证动作 | 结果 |
|---|---|
| `list_directory tests/cli`（46 个文件逐个看） | **无 `freeze.test.ts`** |
| `git ls-files` + `findstr /i freeze` | 只命中 `docs/FEATURE_FREEZE.md` **1 个**（该检索对 `freeze` 有命中 ⇒ 链路通电，不是「搜不到就宣布干净」的空转） |
| `docs/FEATURE_FREEZE.md` §五 原文 | 「T20 原计划用 `tests/cli/freeze.test.ts` 代码断言上述第 3 条……**该测试至今未建立**」 |
| 本文件待办行 | 「`tests/cli/freeze.test.ts` 未建立（T20 遗留）⬜ **待办**（属代码改动，需单独授权）」 |

⇒ **没有任何测试输出可供「针对」**。本计划因此改为针对**设计意图**落地：把 `FEATURE_FREEZE.md` §五「机械判定三条」与本文件待办行写明的三条断言，从**人工核对**升级为**代码断言**——目标不是「补一个文件」，而是「冻结层被悄悄扩写时，`npm run verify` 自己会红」。

#### 1. 目标（一句话）

冻结层新增 / 改名 / 消失一个文件，或新冒出一级模块目录、新冒出一条命令时，`verify` **必须红**，并且指名道姓说是哪个路径、哪条命令。

#### 2. 测试要覆盖的具体目录（实测基线，2026-11-07 00:44）

| 目录 | 等级（FEATURE_FREEZE §三） | 实测文件数 | 基线文件清单（排序后写死） |
|---|---|---|---|
| `src/market/` | 冻结（停扩） | **6** | `download.ts` `index.ts` `installer.ts` `promote.ts` `registry.ts` `types.ts` |
| `src/plugin/` | 冻结（停扩） | **7** | `builtin.ts` `installer.ts` `loader.ts` `manager.ts` `permissions.ts` `runtime.ts` `types.ts` |
| `src/agents/` | 冻结（Agent 市场） | **8** | `architect.ts` `coder.ts` `index.ts` `orchestrator.ts` `protocol.ts` `qa.ts` `registry.ts` `reviewer.ts` |
| `src/lsp/` | 只修不扩 | **5** | `diagnostics.ts` `framing.ts` `index.ts` `protocol.ts` `server.ts` |
| **合计** | — | **26** | 与 `FEATURE_FREEZE.md` §三 台账 6/7/8/5 **逐个吻合** |

另覆盖两类「面」（缺了它们，冻结层只被守住一半）：

- **`src/` 一级子目录集合 = 23 个**：`agent` `agents` `balance` `cli` `core` `i18n` `knowledge` `loop` `lsp` `market` `mcp` `model` `observable` `orchestrator` `planner` `plugin` `reviewer` `skill` `store` `tools` `ui` `utils` `workflow`（一级文件 2 个：`index.ts` `version.ts`）
  ⚠️ `agent`（单数·子代理）与 `agents`（复数·团队/市场）**并存**，故必须**精确集合相等**，禁止 `startsWith('agent')` 一类前缀匹配（那样删掉 `agents/` 也照样绿）。
- **注册命令面 = 26 条**（真跑 `--help --all` 的 `Commands:` 段）：`chat` `run` `plan` `snapshot` `project` `team` `lsp` `self-heal` `audit` `reflect` `balance` `init` `check` `fix` `commit` `review` `update` `doctor` `login` `logout` `whoami` `account` `workflow` `plugin` `provider` `config`
  （已实测两路互证：`--help --all` 输出 64 行、`Commands:` 段 26 条；`src/cli/index.ts` 内 `.command(` 亦 26 处，`src/core/suggestion.ts` 另有 2 处是 **JSDoc 注释**，不算注册——解析前必须先去注释。）

#### 3. 断言规则（每条都能判真假）

| 编号 | 规则 | 判据 |
|---|---|---|
| **R1** | 冻结层文件清单**双向精确相等** | `toEqual`（禁用 `arrayContaining` / 只比 `length`）；失败信息分两栏：`新增（冻结违规）` / `消失（可能误删）` |
| **R2** | `src/` 一级子目录集合精确相等 | 新增一级目录 ⇒ 红（FEATURE_FREEZE §五 判据 2） |
| **R3** | 命令名集合精确相等（26） | 从**真实进程** `--help --all` 解析，不读源码字面量（对照 T14「顺序表不是文案表」：源码改了没注册也能被抓住） |
| **R4** | **正例探针**（防假绿） | 比较前先断言：基线总数 26 > 0、每个目录 `actual.length > 0`、命令集合 `size === 26`。否则「解析返回空 + 基线为空」会静默全等 |
| **R5** | 基线**写死**，禁止运行时现算 | 从仓库现算再比对 = 同义反复 = 恒绿（AGENTS「度量类必须有否定面」） |
| **R6** | 只读，不留垃圾 | 不写仓库任何路径；fixture 一律 `mkdtempSync(os.tmpdir())` + `try/finally`，并断言清理后目录已不存在 |
| **R7** | 环境钉死 | 真跑 CLI：`LUMEN_LOCALE=zh` + `HOME`/`USERPROFILE` → 临时目录 + `NO_COLOR=1` + `CONCERTOAI_HINTS=off`（AGENTS 进程级全局状态隔离；照抄 `tests/cli/help.test.ts` 的 `runCliHelp`，超时 180s 同值） |
| **R8** | 路径归一 | 基线一律 `path.posix` 相对路径（Windows 反斜杠不得进基线），并留 1 条用例守它 |

#### 4. 反向自证（核心：证明「护栏有牙」）

做法：断言逻辑抽成**可注入 root 的纯函数** `scanFreezeLayout(root)` + `diffLayout(actual, baseline)` ⇒ 合成 fixture 里「故意塞假文件」**不必污染真实 `src/`**（也避免「为了自证把仓库搞脏」这种事故）。

| 编号 | 反向场景（怎么造） | 期望 |
|---|---|---|
| **N1** | tmp fixture 的 `src/market/` 塞入 `extra.ts` | 红，且信息含 `src/market/extra.ts` + 「冻结违规」 |
| **N2** | 把 `src/plugin/types.ts` 改名 `types-renamed.ts` | 红（**数量没变**也要红，证明不是只数个数） |
| **N3** | 删掉 `src/lsp/server.ts` | 红（防「只查增不查减」） |
| **N4** | 新建一级目录 `src/foo/` | 红 |
| **N5** | 命令集合多一条 `deploy` / 少一条 `check` | 各红 |
| **N6** | 基线里故意写错一个文件名（模拟基线过期） | 红（证明基线真被比较，不是装饰） |
| **N7** | **正例**：真实仓库 vs 基线 | **绿且 0 差异**（护栏一上来就红 = 没护栏） |

**变异探针（实测后把结果表贴进执行日志，不许只写「已验证」）**：

| 探针 | 把实现改坏成 | 必须变红的用例 |
|---|---|---|
| **M1** | R1 退化为「只比数量」`actual.length === baseline.length` | **N2**（改名） |
| **M2** | R1 退化为「只查缺失」`baseline.every(x => actual.includes(x))` | **N1**（塞假文件） |
| **M3** | R3 的解析恒返回 `[]`（解析空转） | **R4 正例探针 / R3** |
| **M4** | 把 `root` 指向不存在路径 | 必须红（而不是「0 文件 ⇒ 相等」） |

每条反向用例的注释都要写明「**配变异探针 Mx 验证有牙**」；探针必须「改坏 → 指定用例红 → 改回 → 绿」三态齐全。

#### 5. 用例清单（预估 14 条）

1–4. 四层文件清单与基线精确一致（各自带正例探针 `length > 0`）· 5. 四层合计 26 与 §三 台账 6/7/8/5 交叉校验 · 6. `src/` 一级目录集合一致（含「`agent` 与 `agents` 并存」显式断言）· 7. `--help --all` 命令集合 26 条（真进程）· 8–13. N1–N6 反向自证 · 14. R6 临时目录清理 + R8 posix 路径归一。

#### 6. 预期影响范围

**（a）代码与产物**

- 新增**唯一**文件：`tests/cli/freeze.test.ts`。`src/` **零改动**——断言逻辑留在测试内，不新增运行时模块（否则「护栏」自己变成需要被守的东西，得不偿失；放进 `src/core/` 虽属活跃层、技术上不违冻结，但无必要）。
- `package.json` 零改动（不新增 npm script，`verify` 已含 `npm test`）⇒ **版本联动 6 处一处都不用碰**。
- 包体积零变化：`files` 白名单实为 `["dist","LICENSES","THIRD_PARTY_NOTICES.md"]`，`tests/` 不进包；仍按 AGENTS 发布门跑一次 `npm pack --dry-run` 复核（**不靠推断**，`files` 管不住 README/LICENSE/package.json 的教训在本次不适用，但要看到清单）。
- 运行时行为零变化（无 src / i18n / dist 语义改动，用户侧无感）。

**（b）verify 与计数**

- 文件数 155 → **156**，用例数 **+14**（最终数字以开工当日 `npm run verify` 实测刷新为准；看板上的 2209 是 2026-10-29 口径，此后 K16 / C1–C6 / K15 等任务已增用例，**禁止直接抄**）。
- 时长：新增 1 次 tsx 冷启动（`--help --all`，与 `help.test.ts` 同类调用，超时上限沿用 180s）；具体耗时开工时实测记录。

**（c）维护义务（主要成本，属设计内）**

- 冻结层**合法**变更（解冻 / 加文件 / 加命令）会让 verify 必红 ⇒ 必须**同一提交**内更新基线，提交信息写明理由；解冻还须按 FEATURE_FREEZE §七 新建 ADR。牙就在这里，代价是「正常重构也会被拦一次」。
- 缓解：失败信息写成可操作的人话——① 差异（新增/消失各列全）② 为什么这算冻结违规（附 `FEATURE_FREEZE.md` §三 位置）③ 三条处置路径：改基线（合法）/ 回退（不合法）/ 走解冻 ADR。

**（d）明确不做（划界）**

- 不新增 `src/` 模块、不加 npm script、不写 `scripts/` 门禁脚本。
- **不**解析 `FEATURE_FREEZE.md` 表格做「文档 ↔ 基线」自动校验（markdown 表格解析脆弱、属过度设计）；改为文档里写明「改基线须同步 §三 台账」。
- 不做 markdown lint（独立待办，须单独评估 `biome.json` 回归面）。

#### 7. 复验命令（任何一条都能当场推翻本计划的数字）

```
dir /b src\market src\plugin src\agents src\lsp
node -e "console.log(require('fs').readdirSync('src',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).join(' '))"
npx tsx src/cli/index.ts --help --all     :: 64 行，Commands: 段 26 条
npx tsx src/cli/index.ts --help           :: 36 行，无命令平铺
findstr /n ".command(" src\cli\index.ts   :: 26 处（core\suggestion.ts 的 2 处是 JSDoc）
```

#### 8. 开工顺序与验收标准（授权后执行，预估 **2–3h**）

| 步骤 | 内容 | 验收 |
|---|---|---|
| **F1** | 写死基线常量（4 目录清单 + 23 一级目录 + 26 命令名），**先写 N7 正例** | 真实仓库跑出 0 差异 |
| **F2** | `scanFreezeLayout(root)` + `diffLayout()` 纯函数（root 可注入） | 可对 tmp fixture 独立驱动 |
| **F3** | 反向自证 N1–N6 + R4 正例探针 + R6/R8 | 6 条反向全红、正例全绿 |
| **F4** | 变异探针 M1–M4 实测 | 三态齐全（改坏红 / 指定用例红 / 改回绿），结果表进执行日志 |
| **F5** | `npm run verify` 全绿 + **换环境复跑**（`LUMEN_LOCALE=en`）+ `git status` 干净 | 两条命令 exit 0，工作区无残留 |
| **F6** | 三处同步：`FEATURE_FREEZE.md` §五（把「该测试至今未建立」改为「已由代码守护」）/ 本文件待办行改 ✅ / `CHANGELOG.md` | 裸子串重搜「未建立」零命中（不用正则转义） |

**发布门（本任务专属）**：① verify 全绿；② 4 个变异探针实测记录在案；③ `npm pack --dry-run` 清单里**无** `tests/`；④ 工作区归零。

#### 9. 风险速查

| 风险 | 会怎么发生 | 缓解 |
|---|---|---|
| 基线硬编码与合理重构冲突 | 冻结层正常加文件，verify 红，人直接改基线了事 | 失败信息指路 + 「改基线须同提交写明理由」写进 F6 |
| **假护栏（恒绿）** | 只比数量 / 只查缺失 / 解析空转 / root 指错 | M1–M4 变异探针 + R4 正例探针（AGENTS「度量类必须有否定面」硬要求） |
| 平台差异 | Windows 反斜杠进基线；macOS 大小写不敏感 | R8 posix 归一 + 存**精确文件名**（换大小写也能抓） |
| 新克隆跑不通 | 未 `npm ci` 时 tsx 不存在 | verify 前置就是 build/lint/typecheck，缺依赖会先红，不额外兜底 |
| 冻结层被合法解冻 | 走 ADR 后忘了改基线 | 基线更新与 ADR **同提交**，写进 §七 维护约定 |

---

## 📊 总览（截至 v4.1.1）

| 指标 | 数值 |
|------|------|
| 总任务数 | 222（v1.0: 20 ✅ + v1.1: 12 ✅ + v2.0: 15 ✅ + v2.1: 25 ✅ + v3.0: 24 ✅ + v3.1: 27 ✅ + v3.2: 29 ✅ + v3.3: 9 ✅ + v3.4: 12 ✅ + v4.0: 41 ✅ + v4.1: 8 ✅ 全部完成） |
| P0 任务 | 102（v1.1: 6 ✅ + v2.0: 5 ✅ + v2.1: 5 ✅ + v3.0: 14 ✅ + v3.1: 7 ✅ + v3.2: 15 ✅ + v3.3: 9 ✅ + v3.4: 8 ✅ + v4.0: 27 ✅ + v4.1: 6 ✅ 全部完成） |
| P1 任务 | 70（v1.1: 6 ✅ + v2.0: 10 ✅ + v2.1: 4 ✅ + v3.0: 10 ✅ + v3.1: 14 ✅ + v3.2: 14 ✅ + v3.4: 4 ✅ + v4.0: 6 ✅ + v4.1: 2 ✅ 全部完成） |
| P2 任务 | 22（v2.1: 8 ✅ + v3.1: 6 ✅ + v4.0: 8 ✅ 全部完成） |
| 待开始 | 0 |
| 进行中 | 0 |
| 已完成 | 222（全部里程碑完成，v4.1.0 已发布 npm + tag） |
| 已阻塞 | 0 |

---

## 🎯 里程碑进度

| 里程碑 | 级别 | 任务数 | 状态 |
|--------|------|--------|------|
| ~~V1-M1 可靠性加固~~ | P0 | 6 | ✅ 已完成 |
| ~~V1-M2 体验升级~~ | P1 | 4 | ✅ 已完成 |
| ~~V1-M3 能力扩展~~ | P1 | 4 | ✅ 已完成 |
| ~~V1-M4 发布工程~~ | P1 | 6 | ✅ 已完成 |
| **V1.1-M1 MCP 基础接入** | **P0** | **3** | 🟢 已完成 |
| **V1.1-M2 任务规划增强** | **P0** | **3** | 🟢 已完成 |
| **V1.1-M3 跨会话记忆** | **P1** | **3** | 🟢 已完成 |
| **V1.1-M4 集成测试与文档** | **P1** | **3** | ✅ 已完成 |
| **V2.0-M1 Token 精度与上下文智能** | **P0** | **3** | ✅ 已完成 |
| **V2.0-M2 子代理系统** | **P0** | **5** | ✅ 已完成 |
| **V2.0-M3 技能系统** | **P1** | **4** | ✅ 已完成 |
| **V2.0-M4 MCP 动态管理与体验增强** | **P1** | **3** | ✅ 已完成 |
| **V2.0-M5 集成测试与文档** | **P1** | **3** | ✅ 已完成 |
| **V2.1-M1 子代理 MCP 工具支持** | **P0** | **3** | ✅ 已完成 |
| **V2.1-M2 技能嵌套与子代理调用** | **P0** | **4** | ✅ 已完成 |
| **V2.1-M3 技能市场基础** | **P1** | **4** | ✅ 已完成 |
| **V2.1-M4 轻量级知识图谱 + RAG** | **P1** | **4** | ✅ 已完成 |
| **V2.1-M5 Reviewer Agent 代码评审智能体** | **P0** | **8** | ✅ 已完成 |
| **V2.1-M6 集成测试与文档** | **P1** | **2** | ✅ 已完成 |
| **V3.0-M0 启动前置** | **P0** | **2** | ✅ 已完成 |
| **V3.0-M1 接口定义与基础协议** | **P0** | **3** | ✅ 已完成 |
| **V3.0-M2 Orchestrator 核心** | **P0** | **3** | ✅ 已完成 |
| **V3.0-M3 多角色 Agent 团队** | **P0** | **6** | ✅ 已完成 |
| **V3.0-M4 Agent 市场基础** | **P1** | **4** | ✅ 已完成 |
| **V3.0-M5 可观测性面板** | **P1** | **3** | ✅ 已完成 |
| **V3.0-M6 集成测试与文档** | **P1** | **3** | ✅ 已完成 |
| **V3.1-M0 启动前置（版本归位 + 基线校准）** | **P0** | **2** | ✅ 已完成 |
| **V3.1-M1 AI 自我修复闭环** | **P0** | **5** | 🟢 已完成 |
| **V3.1-M2 多项目管理** | **P1** | **5** | 🟢 已完成 |
| **V3.1-M3 多租户登录** | **P2** | **4** | 🟢 已完成 |
| **V3.1-M4 结构化错误增强** | **P2** | **2** | 🟢 已完成 |
| **V3.1-M5 Orchestrator CLI 入口 + 运维命令补全** | **P1** | **5** | 🟢 已完成 |
| **V3.1-M6 集成测试与文档** | **P1** | **4** | 🟢 已完成 |
| **V3.2-M0 启动前置** | **P0** | **2** | ✅ 已完成 |
| **V3.2-M1 跨平台兼容性增强** | **P0** | **5** | ✅ 已完成（a5d30b1） |
| **V3.2-M2 self-heal 模块化重构** | **P0** | **4** | ✅ 已完成（4b5bf55） |
| **V3.2-M3 错误处理强化** | **P1** | **4** | ✅ 已完成（本次） |
| **V3.2-M4 用户体验优化** | **P1** | **5** | ✅ 已完成（本次） |
| **V3.2-M5 文档与扩展能力** | **P1** | **5** | ✅ 已完成（本次） |
| **V3.2-M6 集成测试与发布** | **P0** | **4** | ✅ 已完成（v3.2.0 已发布 npm，2026-08-11） |
| **V3.3-M1 审查遗留修复** | **P0** | **5** | 🟢 已完成（5996836：W1/W2/S1/S2/S3） |
| **V3.3-M2 回归与发布** | **P0** | **4** | 🟢 已完成（v3.3.0 已发布 npm + tag，2026-08-11） |
| **V3.4-M1 审查建议闭环** | **P0** | **4** | 🟢 已完成（7a60729：S-C1/I1/I2/I3） |
| **V3.4-M3 VS Code 崩溃防护** | **P1** | **4** | 🟢 已完成（5e62f79：doctor --vscode 四维） |
| **V3.4-M2 回归与发布** | **P0** | **4** | 🟢 已完成（v3.4.0 已发布 npm + tag，2026-08-12） |
| **V4.0-M0 启动前置** | **P0** | **3** | ✅ 已完成（0ca0524 / 36da80c） |
| **V4.0-M1 审查完就能修** | **P0** | **6** | ✅ 已完成（b184ed3，92 文件 / 1080 用例） |
| **V4.0-M2 流程能记住了** | **P0** | **6** | ✅ 已完成（e8466ea，98 文件 / 1127 用例） |
| **V4.0-M3 模型能换了** | **P0** | **7** | ✅ 已完成（968a373，103 文件 / 1187 用例） |
| **V4.0-M4 生态能扩展了** | **P1** | **6** | ✅ 已完成（本次提交，108 文件 / 1277 用例） |
| **V4.0-M5 多 Agent 能并行** | **P2** | **3** | ✅ 已完成（c23d5b7，109 文件 / 1299 用例） |
| **V4.0-M6 IDE 能诊断** | **P2** | **3** | ✅ 已完成（4bb3501，112 文件 / 1334 用例） |
| **V4.0-M7 TS7 评估** | **P2** | **2** | ✅ 已完成（34edf8b，NO-GO 决策门） |
| **V4.0-M8 回归与发布** | **P0** | **5** | ✅ 已完成（本次提交，v4.0.0 已发布 npm + tag） |
| **V4.1-M1 跑得通 + 失败不慌** | **P0** | **4** | ✅ 已完成（T1.1-T1.4：截断摘要 / F 等待态 / maxRetries 归零 + retry 语义 / preflight 自动初始化） |
| **V4.1-M2 出错有指引 + 界面专业 + 新手能上手** | **P1** | **2** | ✅ 已完成（T2.1-T2.2：下一步指引 / help 分组 + 首次欢迎引导） |
| **V4.1-M3 规范固化 + 回归 + 发布** | **P0** | **2** | ✅ 已完成（T3.1-T3.2：AGENTS 边缘路径规范 + 文档同步 + 发布，v4.1.0 已发布 npm + tag，117 文件 / 1390 用例） |

---

## 📋 任务清单（按里程碑分组）

### V1-M1：可靠性加固（P0，约 10h）

- [x] **T1.1** 核实 DeepSeek 模型 ID 与定价
  - 涉及文件：`src/model/models.ts`
  - 预估：1h
  - 依赖：无
  - ✅ 2026-08-07 完成：按官方定价页数据更新（flash 1/2 元、pro 3/6 元、缓存命中价、并发限制、上下文 1M）

- [x] **T1.2** 透传真实 API usage
  - 涉及文件：`src/model/client.ts`, `src/loop/loop.ts`, `src/ui/StatusBar.tsx`
  - 预估：1.5h
  - 依赖：无
  - ✅ 2026-08-07 完成：LoopEvent 新增 usage 事件，状态条结束后显示真实 token（带「真实」标记），流式中仍为估算

- [x] **T1.3** 流式取消与断流策略（含用户中断）
  - 涉及文件：`src/loop/loop.ts`, `src/ui/App.tsx`, `src/model/client.ts`
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-07 完成：Ctrl+C 中断生成，已生成内容保留回填会话；网络断流给出中文错误，不自动重连

- [x] **T1.4** 编辑工具 CRLF/BOM 加固
  - 涉及文件：`src/tools/read.ts`, `src/tools/edit.ts`
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-07 完成：read_file/search 剥离 BOM；edit 规范化匹配（CRLF 与 LF 等价），写入保留原换行风格

- [x] **T1.5** 会话并发写保护
  - 涉及文件：`src/store/session.ts`
  - 预估：1.5h
  - 依赖：无
  - ✅ 2026-08-07 完成：进程内互斥锁 + 临时文件 rename 原子写 + 写后 size 校验（SessionConflictError 提示）

- [x] **T1.6** 上下文窗口管理（预算 + 裁剪）
  - 涉及文件：`src/loop/messages.ts`, `src/loop/context.ts`
  - 预估：3h
  - 依赖：T1.2
  - ✅ 2026-08-07 完成：80% 预算裁剪，保留 system + 最近整轮，裁剪日志记录，仅发送视角裁剪（历史完整持久化）

---

### V1-M2：体验升级（P1，约 9.5h）

- [x] **T2.1** markdown 渲染 + 代码高亮
  - 涉及文件：`src/ui/StreamingView.tsx`
  - 预估：3h
  - 依赖：无
  - ✅ 2026-08-07 完成：纯 ANSI 渲染（标题/列表/加粗/行内码/代码块），cli-highlight 高亮，控制字符剥离

- [x] **T2.2** 输入框光标与历史
  - 涉及文件：`src/ui/PromptInput.tsx`
  - 预估：3h
  - 依赖：无
  - ✅ 2026-08-07 完成：←/→ 光标、Home/End、Backspace/Delete、↑/↓ 历史浏览（去重）、光标 ANSI 反显标记

- [x] **T2.3** resume 交互式会话列表
  - 涉及文件：`src/cli/chat.tsx`, `src/store/session.ts`
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-07 完成：-r 无 ID 交互选择（↑/↓ Enter Esc），-l 仅列表，SessionPicker 组件

- [x] **T2.4** 生成中断与进度指示
  - 涉及文件：`src/ui/App.tsx`, `src/ui/StreamingView.tsx`
  - 预估：1.5h
  - 依赖：T1.3
  - ✅ 2026-08-07 完成：Braille spinner（思考中/工具执行），审批等待状态行，Ctrl+C 中断经 T1.3 链路

---

### V1-M3：能力扩展（P1，约 13h）

- [x] **T3.1** 并行工具调度
  - 涉及文件：`src/loop/loop.ts`, `src/tools/registry.ts`
  - 预估：3h
  - 依赖：无
  - ✅ 2026-08-07 完成：parallelSafe 组内 Promise.all 并行，审批类串行；tool_call/result 事件按原始顺序

- [x] **T3.2** 工具调用修复管线（限次重试）
  - 涉及文件：`src/loop/loop.ts`, `src/tools/registry.ts`
  - 预估：3h
  - 依赖：无
  - ✅ 2026-08-07 完成：repairable 字段区分错误类型，可修复失败累计限 2 次，审批拒绝/越界/未知工具不计数

- [x] **T3.3** plan 模式
  - 涉及文件：`src/ui/modals.tsx`, `src/loop/loop.ts`, `src/cli/run.ts`
  - 预估：4h
  - 依赖：T3.1
  - ✅ 2026-08-07 完成：concertoai plan 命令（计划→批准→执行三段式）+ 对话内 /plan（PlanConfirm 审批框，y/n）

- [x] **T3.4** 配置系统（`~/.lumen/config.json`）
  - 涉及文件：`src/store/config.ts`, `src/cli/chat.tsx`
  - 预估：3h
  - 依赖：无
  - ✅ 2026-08-07 完成：schema 版本配置，默认模型/白名单/审批策略/会话目录/locale，CLI > 环境变量 > 配置 > 默认

---

### V1-M4：发布工程（P1，约 12h）

- [x] **T4.1** npm 包与 bin
  - 涉及文件：`package.json`, `tsup.config.ts`
  - 预估：2h
  - 依赖：T1.1
  - ✅ 2026-08-07 完成：包名 @concertoai/cli（未被占用），bin + CLI 入口，npm pack 预演 + 干净目录全局安装冒烟通过

- [x] **T4.2** 发布管线（Trusted Publishing）
  - 涉及文件：`package.json`, `CHANGELOG.md`
  - 预估：2h
  - 依赖：T4.1
  - ✅ 2026-08-07 完成：prepublishOnly=verify，npm version 同步 VERSION 常量，Trusted Publishing workflow，发布文档

- [x] **T4.3** CI（GitHub Actions）
  - 涉及文件：`.github/workflows/ci.yml`
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-07 完成：push/PR 自动 verify（Node 22），workflow_dispatch 真实 API 冒烟（secrets）；本地模拟冒烟通过

- [x] **T4.4** 依赖升级评估
  - 涉及文件：`package.json`, `vitest.config.ts`
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-07 完成：ts 5.9.3 / commander 15 / vitest 4.1.10 全量无回归；esbuild overrides 后 npm audit 0 漏洞

- [x] **T4.5** EN 文案与 locale 架构
  - 涉及文件：`src/i18n/`, 全项目文案引用
  - 预估：3h
  - 依赖：T3.4
  - ✅ 2026-08-07 完成：en.ts 字典（与 zh 键同构）+ i18n/index（resolveLocale/setLocale/t），--lang/LUMEN_LOCALE/LANG/配置优先级，默认中文

- [x] **T4.6** 文档与发布件
  - 涉及文件：`README.md`, `docs/`
  - 预估：3h
  - 依赖：T4.1
  - ✅ 2026-08-07 完成：README 发布版、用户手册、CONTRIBUTING、ARCHITECTURE 同步 v1.0（D13-D19）

---

### V1.1-M1：MCP 基础接入（P0，约 8h）

- [x] **T1.1** 实现 MCP 客户端核心（连接、发现、调用工具）
  - 涉及文件：`src/mcp/client.ts`, `src/mcp/manager.ts`, `src/mcp/types.ts`, `src/mcp/zod-adapter.ts`, `src/mcp/index.ts`
  - 预估：3h | 实际：约 2h
  - 依赖：无
  - ✅ 2026-08-08 完成：stdio 客户端（握手/请求/响应/超时）+ 多服务管理器（并发/聚合/路由/故障隔离）+ mock 服务 + 18 测试全绿

- [x] **T1.2** 集成 filesystem MCP 服务
  - 涉及文件：`src/mcp/builtin-servers.ts`, `src/store/config.ts`, `src/cli/chat.tsx`
  - 预估：2.5h | 实际：约 1.5h
  - 依赖：T1.1
  - ✅ 2026-08-08 完成：配置系统支持 mcpServers，内置 3 种预配置，chat 启动自动连接 + 注册工具，5 集成测试

- [x] **T1.3** 集成 memory MCP 服务
  - 涉及文件：`src/mcp/builtin-servers.ts`, `src/loop/memory-injector.ts`
  - 预估：2.5h | 实际：约 1.5h
  - 依赖：T1.1
  - ✅ 2026-08-08 完成：MemoryInjector（检索/注入/写入）+ App 集成 + 4 测试

---

### V1.1-M2：任务规划增强（P0，约 6h）

- [x] **T2.1** 实现计划步骤依赖检测
  - 涉及文件：`src/planner/deps.ts`, `src/planner/types.ts`
  - 预估：2h | 实际：约 1h
  - 依赖：无
  - ✅ 2026-08-08 完成：步骤提取 + 显式/文件/隐式依赖 + 拓扑排序 + 循环检测 + 并行组 + 12 测试

- [x] **T2.2** 实现计划执行进度跟踪
  - 涉及文件：`src/planner/progress.ts`, `src/ui/modals.tsx`
  - 预估：2h | 实际：约 1h
  - 依赖：T2.1
  - ✅ 2026-08-08 完成：PlanProgress 状态机 + PlanProgressView 组件 + 8 测试

- [x] **T2.3** 实现计划回滚/撤销能力
  - 涉及文件：`src/planner/rollback.ts`, `src/tools/edit.ts`, `src/tools/registry.ts`
  - 预估：2h | 实际：约 1h
  - 依赖：T2.2
  - ✅ 2026-08-08 完成：SnapshotStore + ToolContext 注入 + edit 自动快照 + 5 测试

---

### V1.1-M3：跨会话记忆（P1，约 6h）

- [x] **T3.1** 实现项目级记忆存储
  - 涉及文件：`src/store/memory-store.ts`
  - 预估：2h | 实际：约 45min
  - 依赖：无
  - ✅ 2026-08-08 完成：JSONL CRUD + 标签/关键词检索 + 项目隔离 + 11 测试

- [x] **T3.2** 实现记忆检索与注入
  - 涉及文件：`src/loop/local-memory.ts`, `src/loop/memory-injector.ts`, `src/ui/App.tsx`, `src/cli/chat.tsx`
  - 预估：2h | 实际：约 30min
  - 依赖：T3.1
  - ✅ 2026-08-08 完成：双源记忆注入（本地 + MCP）合并到 system prompt

- [x] **T3.3** 实现记忆管理命令（`/remember`, `/forget`）
  - 涉及文件：`src/cli/slash/memory.ts`, `src/ui/App.tsx`
  - 预估：2h | 实际：约 45min
  - 依赖：T3.1
  - ✅ 2026-08-08 完成：parseMemoryCommand + executeMemoryCommand + App 拦截 + 8 测试（`/remember`, `/forget`）

---

### V1.1-M4：集成测试与文档（P1，约 4h）

- [x] **T4.1** MCP 全链路集成测试
  - 涉及文件：`tests/mcp/e2e.test.ts`, `tests/mcp/mock-server.ts`
  - 预估：1.5h | 实际：约 30min
  - 依赖：T1.1、T1.2、T1.3
  - ✅ 2026-08-08 完成：3 个 E2E 用例（单服务全链路/多服务并发/ToolSpec 注册）

- [x] **T4.2** 更新 README 与用户手册
  - 涉及文件：`README.md`, `docs/05-用户与开发指南/user-guide.md`, `CHANGELOG.md`
  - 预估：1.5h | 实际：约 1h
  - 依赖：全部功能实现后
  - ✅ 2026-08-08 完成：README 新增 MCP/记忆/计划增强章节；用户手册新增第 5-6 章 MCP 配置与跨会话记忆、配置表增加 mcpServers；CHANGELOG v1.1 条目校验完整

- [x] **T4.3** 更新架构文档与测试报告
  - 涉及文件：`docs/02-架构设计/ARCHITECTURE.md`, `docs/07-测试报告.md`
  - 预估：1h | 实际：约 45min
  - 依赖：T4.2
  - ✅ 2026-08-08 完成：架构文档新增 mcp/planner/memory-store 模块、MCP 数据流（§3.5）、决策 D20-D23、测试数更新；测试报告全面更新为 32 文件/292 用例、v1.1 模块分层统计、E2E/计划/记忆场景

---

### V2.0-M1：Token 精度与上下文智能（P0，约 6h）

- [x] **T1.1** 集成 BPE tokenizer（tiktoken / gpt-tokenizer 降级）
  - 涉及文件：`src/model/tokenizer.ts`（重写）
  - 预估：2h | 实际：约 0.5h
  - 依赖：无
  - ✅ 2026-08-08 完成：tiktoken o200k_base 编码器 + 懒加载单例 + 降级 CJK 加权 + 向后兼容别名

- [x] **T1.2** 精确成本计算 + 缓存命中显示
  - 涉及文件：`src/model/models.ts`、`src/model/client.ts`、`src/ui/StatusBar.tsx`
  - 预估：1.5h | 实际：约 0.5h
  - 依赖：T1.1
  - ✅ 2026-08-08 完成：costFor 缓存命中拆分 + cacheHitCostFor + StatusBar 💾 缓存命中行

- [x] **T1.3** 智能摘要压缩
  - 涉及文件：`src/loop/context.ts`（重写）、`src/loop/loop.ts`、`src/loop/messages.ts`
  - 预估：2.5h | 实际：约 1h
  - 依赖：T1.1
  - ✅ 2026-08-08 完成：compressContext 异步智能压缩 + trimContext 降级 + 摘要注入 + 11 测试

---

### V2.0-M2：子代理系统（P0，约 8h）

- [x] **T2.1** 定义子代理类型与通信协议
  - 涉及文件：`src/agent/types.ts`（新增）
  - 预估：1h | 实际：约 15min
  - 依赖：无
  - ✅ 2026-08-08 完成：SubagentDef/Task/Result/ToolName 类型定义

- [x] **T2.2** 实现子代理 spawner
  - 涉及文件：`src/agent/spawner.ts`（新增）、`src/agent/index.ts`（新增）
  - 预估：3h | 实际：约 45min
  - 依赖：T2.1
  - ✅ 2026-08-08 完成：SubagentSpawner（隔离 runLoop + 白名单 + 超时）+ LoopOptions.maxTurns

- [x] **T2.3** 内置 explore 子代理
  - 涉及文件：`src/agent/builtin/explore.ts`（新增）
  - 预估：2h | 实际：约 15min
  - 依赖：T2.2
  - ✅ 2026-08-08 完成：EXPLORE_AGENT（200 字结论 + 文件引用）

- [x] **T2.4** 内置 research 子代理
  - 涉及文件：`src/agent/builtin/research.ts`（新增）
  - 预估：1h | 实际：约 15min
  - 依赖：T2.3
  - ✅ 2026-08-08 完成：RESEARCH_AGENT（500 字结论 + 对比分析）

- [x] **T2.5** 主循环集成子代理调用
  - 涉及文件：`src/tools/registry.ts`、`src/loop/loop.ts`、`src/cli/chat.tsx`
  - 预估：1h | 实际：约 30min
  - 依赖：T2.2、T2.3、T2.4
  - ✅ 2026-08-08 完成：spawn_subagent 工具 + chat.tsx/run.ts 集成

---

### V2.0-M3：技能系统（P1，约 6h）

- [x] **T3.1** 定义 SKILL.md 规范 + 内置 3 个技能
  - 涉及文件：`docs/SKILL.md`（新增）、`skills/`（新增 3 个技能目录）
  - 预估：0.5h | 实际：约 15min
  - 依赖：无
  - ✅ 2026-08-08 完成：SKILL.md 规范 + code-review/explain/refactor 技能

- [x] **T3.2** 实现 Skill 加载器
  - 涉及文件：`src/skill/types.ts`（新增）、`src/skill/loader.ts`（新增）、`src/skill/index.ts`（新增）
  - 预估：2h | 实际：约 30min
  - 依赖：T3.1
  - ✅ 2026-08-08 完成：SkillLoader（YAML frontmatter 解析 + 双路径扫描 + 项目级覆盖全局级）

- [x] **T3.3** 实现 `/skill` 斜杠命令
  - 涉及文件：`src/cli/slash/skill.ts`（新增）、`src/ui/App.tsx`（修改）
  - 预估：1.5h | 实际：约 30min
  - 依赖：T3.2
  - ✅ 2026-08-08 完成：/skill list + /skill <name> + 技能注入 system prompt

- [x] **T3.4** 内置技能测试
  - 涉及文件：`tests/skill/loader.test.ts`（新增）、`tests/cli/slash-skill.test.ts`（新增）
  - 预估：2h | 实际：约 20min
  - 依赖：T3.2、T3.3
  - ✅ 2026-08-08 完成：19 测试（loader 8 + slash-skill 11）

---

### V2.0-M4：MCP 动态管理与体验增强（P1，约 4h）

- [x] **T4.1** `/mcp` 斜杠命令
  - 涉及文件：`src/cli/slash/mcp.ts`（新增）、`src/ui/App.tsx`（修改）、`src/mcp/manager.ts`（修改）
  - 预估：1.5h | 实际：约 30min
  - 依赖：无
  - ✅ 2026-08-08 完成：/mcp status/connect/disconnect + manager.connect/disconnectServer/statusAll

- [x] **T4.2** MCP 状态条展示
  - 涉及文件：`src/ui/StatusBar.tsx`（修改）、`src/mcp/manager.ts`（修改）
  - 预估：1h | 实际：约 15min
  - 依赖：T4.1
  - ✅ 2026-08-08 完成：状态条 🔌 N/M 服务摘要

- [x] **T4.3** 缓存命中 token UI 展示
  - 涉及文件：`src/ui/StatusBar.tsx`（修改）、`src/model/client.ts`（确认）
  - 预估：1.5h | 实际：已在 T1.2 完成
  - 依赖：T1.2、T4.2
  - ✅ 2026-08-08 完成：StatusBar 💾 缓存命中行

---

### V2.0-M5：集成测试与文档（P1，约 4h）

- [x] **T5.1** 子代理 + 技能系统 E2E 测试
  - 涉及文件：`tests/agent/spawner.test.ts`、`tests/agent/e2e.test.ts`、`tests/skill/e2e.test.ts`
  - 预估：1.5h | 实际：约 30min
  - 依赖：T2.5、T3.4
  - ✅ 2026-08-08 完成：13 新测试（spawner 7 + e2e 2 + skill-e2e 4）

- [x] **T5.2** 更新 README、用户手册、架构文档
  - 涉及文件：`README.md`、`docs/05-`、`docs/02-`
  - 预估：1.5h | 实际：约 20min
  - 依赖：全部功能实现后
  - ✅ 2026-08-08 完成：README 新增 v2.0 功能章节；ARCHITECTURE 更新决策 D24-D27

- [x] **T5.3** 更新 CHANGELOG、TASKS 看板、测试报告
  - 涉及文件：`CHANGELOG.md`、`TASKS.md`、`docs/07-`、`docs/07.1-`
  - 预估：1h | 实际：约 15min
  - 依赖：T5.2
  - ✅ 2026-08-08 完成：CHANGELOG v2.0 条目 + TASKS 全部标记完成

---

---

### V2.1-M1：子代理 MCP 工具支持（P0，约 4h）

- [x] **T1.1** SubagentDef.allowedMcpServers + spawner MCP 工具按需加载
  - 涉及文件：`src/agent/types.ts`（修改）、`src/agent/spawner.ts`（修改）
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-08 完成：SubagentDef.allowedMcpServers 字段 + spawner 构造接收 McpManager + 按声明加载 MCP 工具（原始名注册，不加前缀）+ 服务不可用降级不阻塞

- [x] **T1.2** explore/research 子代理声明 MCP 服务
  - 涉及文件：`src/agent/builtin/explore.ts`（修改）、`src/agent/builtin/research.ts`（修改）、`src/cli/chat.tsx`、`src/cli/run.ts`
  - 预估：1h
  - 依赖：T1.1
  - ✅ 2026-08-08 完成：explore 声明 filesystem、research 声明 filesystem+github、chat.tsx 传入 mcpManager 到 spawner

- [x] **T1.3** 子代理 MCP 集成测试
  - 涉及文件：`tests/agent/spawner.test.ts`（修改）
  - 预估：1h
  - 依赖：T1.1、T1.2
  - ✅ 2026-08-08 完成：5 个新测试（未声明不加载/无 McpManager 不崩溃/MCP 可用注册/MCP 不可用降级/内置 explore+research 声明验证）+ 342 用例全绿

---

### V2.1-M2：技能嵌套与子代理调用（P0，约 5h）

- [x] **T2.1** @skill / @agent 引用语法 + 加载器展开
  - 涉及文件：`src/skill/types.ts`（修改）、`src/skill/loader.ts`（修改）
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-08 完成：@skill/@agent 引用正则 + 两遍加载（先解析注册后展开）+ SkillRef/AgentRef 类型定义

- [x] **T2.2** 循环引用检测 + 深度限制
  - 涉及文件：`src/skill/loader.ts`（修改）
  - 预估：1h
  - 依赖：T2.1
  - ✅ 2026-08-08 完成：chain 追踪 + 直接/间接循环检测 + MAX_NEST_DEPTH=3 + rawBodies 保证深度检测正确

- [x] **T2.3** 技能内 @agent 触发子代理
  - 涉及文件：`src/cli/slash/skill.ts`（修改）、`src/ui/App.tsx`（修改）
  - 预估：2h
  - 依赖：T2.1、T2.2、V2.1-M1 T1.2
  - ✅ 2026-08-08 完成：SkillCommandResult.agentRefs 传递 + App.tsx inline 模式异步 spawn 子代理替换占位符

- [x] **T2.4** 技能嵌套集成测试
  - 涉及文件：`tests/skill/loader.test.ts`（修改）
  - 预估：1h
  - 依赖：T2.1、T2.2、T2.3
  - ✅ 2026-08-08 完成：7 个新测试（@skill 展开/@agent 收集/直接循环/间接循环/3 层正常/深度限制/4 层拒绝）+ 349 用例全绿

---

### V2.1-M3：技能市场基础（P1，约 4h）

- [x] **T3.1** 注册表规范 + 内置注册表文件
  - 涉及文件：`skills/registry.json`（新增）
  - 预估：1h
  - 依赖：无
  - ✅ 2026-08-08 完成：RegistryEntry schema + 3 内置技能条目（sha256 校验值）+ 注册表 JSON

- [x] **T3.2** /skill install 命令
  - 涉及文件：`src/cli/slash/skill.ts`（修改）
  - 预估：2h
  - 依赖：T3.1
  - ✅ 2026-08-08 完成：fetchRegistry + fetchSkill + sha256 校验 + 版本比较 + 写入 globalSkillsDir

- [x] **T3.3** /skill search + /skill update 命令
  - 涉及文件：`src/cli/slash/skill.ts`（修改）、`src/ui/App.tsx`（修改）
  - 预估：1h
  - 依赖：T3.2
  - ✅ 2026-08-08 完成：search 模糊匹配 / update 全部或指定 + App.tsx 路由市场命令

- [x] **T3.4** 技能市场集成测试
  - 涉及文件：`tests/cli/slash-skill.test.ts`（修改）
  - 预估：1h
  - 依赖：T3.2、T3.3
  - ✅ 2026-08-08 完成：12 新测试（install 成功/已安装跳过/未找到/网络错误 + search 模糊/全部 + 解析 6 个）+ 361 用例全绿

---

### V2.1-M4：轻量级知识图谱 + RAG（P1，约 6h）

- [x] **T4.1** 知识图谱存储层（types + store）
  - 涉及文件：`src/knowledge/types.ts`（新增）、`src/knowledge/store.ts`（新增）、`src/knowledge/index.ts`（新增）
  - 预估：2h
  - 依赖：无
  - ✅ 2026-08-08 完成：Entity/Relation/Observation 三层模型 + JSONL 持久化 + Map 内存索引 + LRU 淘汰

- [x] **T4.2** 向量化与检索 + knowledge_* 工具
  - 涉及文件：`src/knowledge/search.ts`（新增）、`src/tools/knowledge.ts`（新增）
  - 预估：2h
  - 依赖：T4.1
  - ✅ 2026-08-08 完成：TF-IDF 关键词搜索 + 关系关联度加权 + 5 个知识图谱工具注册

- [x] **T4.3** 双源记忆合并（本地图谱 + MCP memory）
  - 涉及文件：`src/loop/memory-injector.ts`（修改）
  - 预估：2h
  - 依赖：T4.1、T4.2
  - ✅ 2026-08-08 完成：MemoryInjector 支持双源检索 + (entityName, observation) 联合去重

- [x] **T4.4** 知识图谱集成测试
  - 涉及文件：`tests/knowledge/store.test.ts`（新增）
  - 预估：1h
  - 依赖：T4.1、T4.2、T4.3
  - ✅ 2026-08-08 完成：8 个测试（CRUD/搜索/LRU/持久化）+ 369 用例全绿

---

### V2.1-M5：Reviewer Agent 代码评审智能体（P0，约 8h）

- [x] **T5.1** RA 类型定义 + SubagentDef.knowledgeBase 扩展
  - 涉及文件：`src/reviewer/types.ts`（新增）、`src/agent/types.ts`（修改）
  - 预估：1h
  - 依赖：无
  - ✅ 2026-08-08 完成：ReviewDimension/Severity/ReviewIssue/ReviewReport + SubagentDef.knowledgeBase

- [x] **T5.2** RA 知识库加载器
  - 涉及文件：`src/reviewer/knowledge.ts`（新增）
  - 预估：1h
  - 依赖：T5.1
  - ✅ 2026-08-11 完成：src/cli/slash/orchestrate.ts（新增）+ App.tsx 拦截：/orchestrate <任务> 解析 → 包装 runTeamCommand 执行（chat 内用户已显式授权拆解/写盘，confirm 自动放行）→ 结果转聊天消息（✅/❌ 摘要）；无任务提示用法；可观测性：runTeamCommand 透传 traceStore，拆解/闭环 spans 经 o 键面板可见；审计日志记录 /orchestrate 操作
  - ✅ 2026-08-08 完成：三级优先级加载 + 字符数截断 + formatKnowledgeContext

- [x] **T5.3** 9 维审查子代理定义（5 个子代理）
  - 涉及文件：`src/reviewer/dimensions.ts`（新增）
  - 预估：2h
  - 依赖：T5.1
  - ✅ 2026-08-08 完成：9 维聚合为 5 子代理 + 各自 system prompt + JSON 解析 + 严重程度倾向

- [x] **T5.4** RA 工作流引擎（上下文收集 + 知识激活）
  - 涉及文件：`src/reviewer/engine.ts`（新增）
  - 预估：1h
  - 依赖：T5.2、T5.3
  - ✅ 2026-08-08 完成：ResolveScope（files/auto/PR）+ 知识库注入 + createReviewAgents

- [x] **T5.5** RA 工作流引擎（并行子代理 + 结果聚合）
  - 涉及文件：`src/reviewer/engine.ts`（新增）
  - 预估：1h
  - 依赖：T5.4、V2.1-M1
  - ✅ 2026-08-08 完成：Promise.allSettled 并行 spawn + 去重 + 严重程度排序 + buildSummary

- [x] **T5.6** RA 工作流引擎（自动测试 + 自动修正/回滚）
  - 涉及文件：`src/reviewer/engine.ts`（新增）
  - 预估：1h
  - 依赖：T5.5
  - ✅ 2026-08-08 完成：execSync npm run verify + autoFix 方法（仅 suggestion）+ 审批流集成

- [x] **T5.7** /review 命令 + 报告渲染
  - 涉及文件：`src/cli/slash/review.ts`（新增）、`src/ui/ReviewReport.tsx`（新增）、`src/ui/App.tsx`（修改）
  - 预估：1.5h
  - 依赖：T5.6
  - ✅ 2026-08-08 完成：/review auto/files/PR 三模式 + Ink 报告组件 + App.tsx 引擎集成

- [x] **T5.8** RA 知识库 10 份文档编写
  - 涉及文件：`skills/reviewer/knowledge/KB-01~KB-10`（新增）
  - 预估：0.5h
  - 依赖：无
  - ✅ 2026-08-08 完成：项目规范/架构模式/类型安全/错误处理/安全清单/性能/测试/反模式/报告模板/自动修正规则

---

### V2.1-M6：集成测试与文档（P1，约 3h）

- [x] **T6.1** RA + 子代理 MCP + 技能嵌套 + 知识图谱 E2E
  - 涉及文件：`tests/reviewer/engine.test.ts`（新增）
  - 预估：1.5h
  - 依赖：M1-M5 全部完成
  - ✅ 2026-08-08 完成：11 个测试（命令解析/命令执行/报告格式化）+ 380 用例全绿

- [x] **T6.2** 更新 CHANGELOG、TASKS 看板、测试报告
  - 涉及文件：`CHANGELOG.md`、`TASKS.md`、`docs/07.2-手工测试报告-v2.1.md`
  - 预估：1h
  - 依赖：T6.1
  - ✅ 2026-08-08 完成：CHANGELOG v2.1 条目 + TASKS 全部 25 任务完成 + 手工测试报告 v2.1（41 项）

- [x] **T6.2** 文档更新 + CHANGELOG + TASKS 看板
  - 涉及文件：`README.md`、`docs/02-`、`docs/05-`、`docs/SKILL.md`、`docs/07-`、`CHANGELOG.md`、`TASKS.md`
  - 预估：1.5h
  - 依赖：T6.1
  - ✅ 2026-08-08 完成：TASKS 全部 25 任务完成 + CHANGELOG v2.1 + 手工测试报告 v2.1（41 项）
  - 待开始

---

### V3.0-M0：启动前置（P0，约 1h）

- [x] **T0.1** ADR-009~014 回填 DECISIONS.md
  - 涉及文件：`docs/06-会议与决策记录/DECISIONS.md`（修改 — 新增 ADR-009~014）
  - 预估：0.5h
  - 依赖：无
  - ✅ 2026-08-09 完成：6 条 ADR 按 ADR-001~008 格式回填（状态/日期/上下文/选项/结论/理由），409 用例全绿

- [x] **T0.2** 接口草图评审
  - 涉及文件：`src/orchestrator/types.ts`（草图 — 评审对象，仅定稿不实现）
  - 预估：0.5h
  - 依赖：T0.1
  - ✅ 2026-08-09 完成：AgentMessage/AgentContext/AgentDef 三类型评审通过，结论记入 ADR-016（含 5 项未决问题 → M1 修正项）

### V3.0-M1：接口定义与基础协议（P0，约 6h）

- [x] **T1.1** 定义 Agent 通信协议类型
  - 涉及文件：`src/orchestrator/types.ts`（新增）、`src/orchestrator/index.ts`（新增）
  - 预估：2h
  - 依赖：T0.2
  - ✅ 2026-08-11 完成：/agent update [name]（slash/agent.ts + App.tsx）：指定名称复用 installer.install update 语义（版本落后覆盖 / ALREADY_INSTALLED 提示已最新）；无参数 fetch 注册表 + listInstalled + compareVersion 列出可更新项；/review --severity <strict|normal|lenient>：reviewer/types.ts 新增 ReviewSeverity/REVIEW_SEVERITIES + determineReviewAction(issues,{severity,testPassed}) 三档（strict=medium 必拒 / normal=critical 必拒+medium 结合 QA 失败可拒 / lenient=仅 critical 拒）；ReviewOptions/TeamReviewerOptions/ReviewEngineLike 透传 severity；slash/review.ts 解析 + 非法值报错列出合法值；App.tsx 短路非法值 + 透传 severity
  - ✅ 2026-08-11 完成：src/cli/audit.ts（新增）+ index.ts 注册 concertoai audit export [--out <file>]：遍历 ~/.concertoai/audit/*.jsonl，复用 AuditLogger.exportJson() 读回（损坏行跳过）→ 按 seq 保序合并输出 JSON 数组；默认 stdout / --out 写文件（目录自动创建）；无审计文件 → 「暂无审计日志」退出码 0
  - ✅ 2026-08-11 完成：src/cli/team.ts（新增）+ index.ts 注册 concertoai team <task>：decomposeRequirement 拆解 → 展示清单 + 终端确认（非 TTY 报错，--auto-approve 跳过）→ 装配 4 角色（CoderAgent+DiskFileWriter / TeamReviewerAgent+ReviewerEngine+SubagentSpawner / QaAgent+ChildProcessQaRunner）→ runTeamLoop 对抗性闭环（MAX_LOOP_ATTEMPTS=5）→ SnapshotManager 事务回滚兜底（onRollback，成功 commit）→ 聚合输出工件引用（code/review-result/test-report）+ 中文 summary；--dry-run 仅输出拆解清单不执行 Agent；formatTaskList 可读清单；拆解失败给中文错误不静默
  - ✅ 2026-08-09 完成：AgentMessage 泛型 + 判别联合 + 类型守卫、AgentContext/Artifact、AgentDef（zod schema）、AgentState/AgentRuntimeState 分离，落实 ADR-016 全部 5 项修正项；15 测试（424 全绿）

- [x] **T1.2** 定义 Agent 注册表接口 + 标准 Agent 接口
  - 涉及文件：`src/agents/protocol.ts`（新增）、`src/agents/registry.ts`（新增）、`src/agents/index.ts`（新增）
  - 预估：2h
  - 依赖：T0.2、T1.1
  - ✅ 2026-08-09 完成：Agent 契约（execute/send/receive + AgentRuntimeState + 输入输出 Schema 校验）+ InMemoryAgentRegistry（register/unregister/get/list/has/permissionsOf）；16 测试（440 全绿）

- [x] **T1.3** 实现显式上下文管理器
  - 涉及文件：`src/orchestrator/context.ts`（新增）、`tests/orchestrator/context.test.ts`（新增）、`src/orchestrator/index.ts`（修改）
  - 预估：2h | 实际：约 1h
  - 依赖：T0.2、T1.1
  - ✅ 2026-08-09 完成：serialize/deserialize 往返一致 + extractSubset 按 taskId 子集提取 + mergeContexts 合并去重（artifactId）+ 64KB 上限保护（serialize 抛 ContextLimitError / enforceLimit 截断标记）+ createArtifact 来源追踪（fromAgent/messageId/taskId）；修复 mergeContexts 4 个类型安全错误（ctx 空值检查 + first 可选链 ?? 默认值）；19 测试（473 全绿）

### V3.0-M2：Orchestrator 核心（P0，约 8h）

- [x] **T2.1** 实现任务状态机
  - 涉及文件：`src/orchestrator/state-machine.ts`（新增）、`tests/orchestrator/state-machine.test.ts`（新增）、`src/orchestrator/index.ts`（修改）
  - 预估：3h | 实际：约 1h
  - 依赖：T1.1、T1.2
  - ✅ 2026-08-09 完成：TRANSITIONS 转换表（主流程 + reject/QA 失败打回 in_progress + 非终止态→failed）+ pending→in_progress 依赖守卫（fail-closed：未完成/状态未知/未配置查询均拒绝）+ canTransition/canTransitionTask 查询 + transition 执行（InvalidTransitionError / TransitionGuardError 抛错并记录 violations，上限 100）+ onTransition 事件订阅（可取消、多监听器、监听器异常不阻断）；27 测试（500 全绿）

- [x] **T2.2** 实现任务调度器
  - 涉及文件：`src/orchestrator/scheduler.ts`（新增）、`tests/orchestrator/scheduler.test.ts`（新增）、`src/orchestrator/index.ts`（修改）
  - 预估：3h | 实际：约 1.5h
  - 依赖：T1.1、T1.2、T2.1
  - ✅ 2026-08-09 完成：topologicalSort 拓扑排序 + 循环依赖检测（CyclicDependencyError 含环路径）+ hasDependencyPath + detectFileConflicts 文件级依赖冲突 + TaskScheduler 逐层并行（默认并发 3）+ 重试（最多 2 次指数退避）+ 级联跳过 + 8 个 barrel 导出接入 index.ts；修复 2 个 noUncheckedIndexedAccess 类型错误（游标越界防御）；26 测试（526 全绿）

- [x] **T2.3** 实现 Orchestrator Agent 核心
  - 涉及文件：`src/agents/orchestrator.ts`（新增）、`tests/agents/orchestrator.test.ts`（新增）、`src/agents/index.ts`（修改）
  - 预估：2h | 实际：约 1.5h
  - 依赖：T2.1、T2.2
  - ✅ 2026-08-09 完成：decomposeRequirement 模型拆解（低温度 + zod 校验 + JSON 围栏容错）→ onPlan 审批流（确认执行/拒绝取消无副作用）→ TaskScheduler 按 task.agent 分发到注册表 Agent → 聚合输出（executions/artifacts 中间工件引用/中文 summary）；artifactTypeForAgent 角色映射（spec/code/review-result/test-report）；13 测试（539 全绿）

### V3.0-M3：多角色 Agent 团队（P0，约 14h）

- [x] **T3.1** 实现 Architect Agent
  - 涉及文件：`src/agents/architect.ts`（新增）、`tests/agents/architect.test.ts`（新增）、`src/agents/index.ts`（修改）
  - 预估：3h | 实际：约 1.5h
  - 依赖：T1.x、T2.3
  - ✅ 2026-08-09 完成：ArchitectSpec（接口定义 + 文件结构 + 约束条件，供 Coder 直接消费）+ generateArchitectSpec/parseArchitectSpec（流式收集 + zod 校验 + 围栏容错 + 空设计拒产出）+ ArchitectAgent 标准契约（def 输入 description/输出 spec + 权限最小只读）+ onSpec 审批流（拒绝抛错不产出工件）；11 测试（550 全绿）

- [x] **T3.2** 实现 Coder Agent
  - 涉及文件：`src/agents/coder.ts`（新增）、`tests/agents/coder.test.ts`（新增）、`src/agents/index.ts`（修改）
  - 预估：3h | 实际：约 1.5h
  - 依赖：T1.x、T2.3、T3.1
  - ✅ 2026-08-09 完成：CoderInput（spec 实现 / issues 修复双模式）+ generateImplementation/generateFix（模型生成 + zod 校验 + 围栏容错）+ CoderAgent（审批后写盘，拒绝不写盘 fail-closed）+ CoderFileWriter 抽象（DiskFileWriter 写盘 + T3.6 事务接入点）+ diffForWrite 复用 planEdit SEARCH/REPLACE 语义；修复测试 3 个类型错误（ReviewIssue 需 dimension 字段 + FILES 常量）；14 测试（564 全绿）

- [x] **T3.3** 升级 Reviewer Agent（Team Reviewer）
  - 涉及文件：`src/agents/reviewer.ts`（新增）、`tests/agents/reviewer.test.ts`（新增）、`src/reviewer/`（修改）
  - 预估：3h | 实际：约 1.5h
  - 依赖：T1.x、T2.3
  - ✅ 2026-08-09 完成：ReviewResult 结构化输出（action + issues[] + summary + testPassed + report）+ determineReviewAction 判定（🔴 critical 必 reject / 🟡 medium 可 reject / 🟢 suggestion 不阻断）+ buildReviewResult（Report→Result 转换）+ TeamReviewerAgent（标准 Agent 契约，包装 v2.1 9 维审查引擎，保留 autoFix 🟢 走审批能力，权限只读）；13 测试（577 全绿）

- [x] **T3.4** 实现 QA Agent
  - 涉及文件：`src/agents/qa.ts`（新增）、`tests/agents/qa.test.ts`（新增）、`src/agents/index.ts`（修改）
  - 预估：2h | 实际：约 1h
  - 依赖：T1.x、T2.3
  - ✅ 2026-08-09 完成：ChildProcessQaRunner 沙箱执行 npm run verify（Windows taskkill 子树 + 超时 5min 保护）+ parseVerifyOutput 结构化解析（Test Files/Tests 计数 + FAIL 段提取文件/用例/错误）+ QaAgent（标准契约，权限 run_command 白名单 npm run verify）+ formatFeedbackIssues 失败详情→feedback 传回 Coder + 退出码兜底防漏判；修复 2 个解析 bug（failed 误匹配 FAIL / ✗ 用例行先命中 Error）；14 测试（591 全绿）

- [x] **T3.5** 实现对抗性闭环流程
  - 涉及文件：`src/orchestrator/loop.ts`（新增）、`tests/orchestrator/loop.test.ts`（新增）、`src/orchestrator/index.ts`（修改）
  - 预估：1h | 实际：约 0.5h
  - 依赖：T3.1、T3.2、T3.3、T3.4
  - ✅ 2026-08-09 完成：runTeamLoop 对抗性闭环（Coder 实现 → Reviewer 审查 → reject 反馈 Coder 修复 → approve → QA 验证 → 失败反馈修复）+ 终止条件（approve 且 QA 全绿）+ MAX_LOOP_ATTEMPTS=5 超限退出保留中间结果 + onRollback 触发（T3.6 接入点）+ 每轮上下文 artifacts（code/review-result/test-report）+ 依赖接口 CoderLike/ReviewerLike/QaLike（测试注入 Fake）；8 测试（599 全绿）

- [x] **T3.6** 实现多文件事务回滚
  - 涉及文件：`src/orchestrator/transaction.ts`（新增）、`tests/orchestrator/transaction.test.ts`（新增）、`src/cli/snapshot.ts`（新增）、`src/cli/index.ts`（修改）
  - 预估：2h | 实际：约 1h
  - 依赖：T3.2、T3.5
  - ✅ 2026-08-09 完成：SnapshotManager（begin 快照全部涉及文件 + recordWrite 任务写入登记 + rollback 外部修改检测恢复 + commit 清理）+ 回滚失败保留快照不静默覆盖 + `concertoai snapshot`/`concertoai snapshot clean` 命令（list/clean）+ taskId 路径编码防穿越；15 测试（614 全绿）

### V3.0-M4：Agent 市场基础（P1，约 7h）

- [x] **T4.1** 定义 Agent 市场注册表格式
  - 涉及文件：`src/market/types.ts`（新增）、`src/market/registry.ts`（新增）、`src/market/index.ts`（新增）、`tests/market/registry.test.ts`（新增）
  - 预估：2h | 实际：约 30min
  - 依赖：T1.2
  - ✅ 2026-08-09 完成：RegistryItemType/RegistryItemBase/AgentRegistryItem/MarketRegistry 类型（复用技能市场 registry.json + type 区分 skill/agent + AgentDef.interfaces/permissions/runtime 扩展 + 接口版本号）；zod schema 共用校验（parseMarketRegistry/parseAgentItem）；内置 4 Agent 条目（architect/coder/reviewer/qa）；fetchAgentContent sha256 校验 + fetchMarketRegistry 网络加载；13 测试，627 用例全绿

- [x] **T4.2** 实现 Agent 安装器
  - 涉及文件：`src/market/installer.ts`（新增）、`src/market/download.ts`（新增）、`src/market/registry.ts`（修改）、`src/market/index.ts`（修改）、`src/cli/slash/skill.ts`（修改）、`tests/market/installer.test.ts`（新增）
  - 预估：2h | 实际：约 1h
  - 依赖：T4.1
  - ✅ 2026-08-09 完成：AgentInstaller（注册表匹配→下载→sha256 校验→接口合规检查→写入 ~/.lumen/agents/<name>/→刷新 AgentRegistry）；parseAgentPackage 接口合规检查（interfaces/permissions 完整，fail-closed，8 种失败码）；download.ts 抽取共享 fetchVerifiedContent（技能市场 fetchSkill 同步复用）；agentDefFromPackage/compareVersion/listInstalled/remove 预埋 T4.3；13 测试 + 648 用例全绿

- [x] **T4.3** 实现 /agent 管理命令
  - 涉及文件：`src/cli/slash/agent.ts`（新增）、`src/ui/App.tsx`（修改）、`src/cli/chat.tsx`（修改）、`tests/cli/slash-agent.test.ts`（新增）
  - 预估：2h | 实际：约 1.5h
  - 依赖：T4.2
  - ✅ 2026-08-09 完成：/agent list（内置 4 Agent 条目 + 已安装外部 Agent，含权限/安装时间）、/agent install <name>（复用 T4.2 AgentInstaller，8 种失败码中文提示）、/agent remove <name>（内置拒绝卸载 + 注销 AgentRegistry）；chat.tsx 装配全局 AgentRegistry + AgentInstaller 注入 App；18 测试 + 666 用例全绿

- [x] **T4.4** 实现 /agent promote <skill>
  - 涉及文件：`src/market/promote.ts`（新增）、`src/cli/slash/agent.ts`（修改）、`src/market/index.ts`（修改）、`tests/market/promote.test.ts`（新增）
  - 预估：1h | 实际：约 1h
  - 依赖：T4.3、v2.1 技能系统（src/skill/）
  - ✅ 2026-08-09 完成：promoteSkill（读 SKILL.md → 生成 ~/.lumen/agents/<name>/agent.json + index.js 可执行骨架 → 注册 AgentRegistry）；derivePermissions 从技能 tools 推导（无 tools 默认只读三件套，fail-closed）；agent.json 与安装器 InstalledAgent 格式兼容（/agent list 可见）；技能原样保留；buildScaffoldIndexJs 生成可 import() 的 CJS 骨架（技能正文 JSON 字面量嵌入，转义安全）；/agent promote 命令接入（App.tsx 异步分支 + deps.loader）；10 测试 + 680 用例全绿

### V3.0-M5：可观测性面板（P1，约 4h）

- [x] **T5.1** 实现调用链追踪
  - 涉及文件：`src/observable/trace.ts`（新增）、`src/observable/index.ts`（新增）、`tests/observable/trace.test.ts`（新增）
  - 预估：1.5h | 实际：约 1h
  - 依赖：T1.1、T2.1
  - ✅ 2026-08-09 完成：TraceStore 内存 LRU（默认上限 5000 条，防无限增长）+ record 记录输入/输出/决策/耗时 + queryByTaskId 递归收集父子任务树（parentTaskId）+ subscribeToStateMachine 订阅状态机 onTransition 自动记录 decision span；6 测试

- [x] **T5.2** 实现审计日志
  - 涉及文件：`src/observable/audit.ts`（新增）、`tests/observable/audit.test.ts`（新增）
  - 预估：1h | 实际：约 0.5h
  - 依赖：T5.1
  - ✅ 2026-08-09 完成：AuditLogger JSONL 追加写入（O_APPEND，异步不阻塞主流程）+ AuditEntry（自增 seq + ts + kind：message/state-change/approval/rollback）+ exportJson 保序导出 + 损坏行跳过；性能基准单条写入 <10ms 单测断言；5 测试

- [x] **T5.3** 实现可观测性面板 TUI
  - 涉及文件：`src/ui/ObservabilityPanel.tsx`（新增）、`src/ui/App.tsx`（修改）、`src/cli/chat.tsx`（修改）、`tests/ui/observability-panel.test.tsx`（新增）
  - 预估：1.5h | 实际：约 1h
  - 依赖：T5.1、T5.2
  - ✅ 2026-08-09 完成：ObservabilityPanel 流程树组件（节点 = 任务/Agent，实时状态/耗时/消息数；输入→决策→输出摘要；可展开/收起不阻塞主对话）+ App/chat 挂载 TraceStore + AuditLogger 注入；50 节点渲染 <100ms 性能断言；4 测试

### V3.0-M6：集成测试与文档（P1，约 4h）

- [x] **T6.1** 多 Agent 协作 E2E 测试
  - 涉及文件：`tests/e2e/orchestrator.test.ts`（新增）、`tests/e2e/team-loop.test.ts`（新增）、`tests/orchestrator/transaction.test.ts`（新增）、`tests/market/installer.test.ts`（新增）、`tests/observable/trace.test.ts`（新增）
  - 预估：1.5h | 实际：约 1h
  - 依赖：M1-M5 全部完成
  - ✅ 2026-08-09 完成：E2E-1 FakeModel→Orchestrator 拆解 5 子任务→拓扑调度正确 + 并行组并发峰值 ≥2 + 聚合 5 工件；E2E-2 需求→拆解→Architect 设计 spec→闭环（approve + QA 通过）→上下文 artifacts；E2E-3 闭环超 5 次→onRollback→SnapshotManager 回滚→文件恢复任务前状态 + 快照清理；E2E-4 市场 install + promote→/agent list 识别全链路；4 个 e2e 用例 + 全量 750 用例全绿（v3.0 完成时 699，T0.1 基线校准；≥440 验收通过）

- [x] **T6.2** 文档更新
  - 涉及文件：`README.md`（修改）、`docs/02-架构设计/ARCHITECTURE.md`（修改）、`docs/05-用户与开发指南/user-guide.md`（修改）、`docs/05-用户与开发指南/agent-dev-guide.md`（新增）、`docs/06-会议与决策记录/DECISIONS.md`（修改 — ADR-015/017~020 回填）
  - 预估：1.5h | 实际：约 1.5h
  - 依赖：T6.1
  - ✅ 2026-08-09 完成：README v3.0 功能章节（多 Agent 团队 / Agent 市场 / 事务回滚 / 可观测性）+ snapshot 命令；ARCHITECTURE 新增 orchestrator/agents/market/observable 模块（§2 全景图 + §4 D33-D38 + §5 目录树核对 + §8.5 v3.0 已解决）；用户手册新增 6-8 章（多 Agent / Agent 市场 / 可观测性）+ snapshot 命令 + 章节顺延至 13；Agent 开发指南完整（接口契约 + 脚手架 + 打包发布 + 发布清单）；ADR-015/017~020 回填 DECISIONS.md（发布门要求 ADR-015~020 齐）

- [x] **T6.3** CHANGELOG + TASKS 看板 + 测试报告
  - 涉及文件：`CHANGELOG.md`（修改）、`docs/03-开发计划与任务/TASKS.md`（修改）、`docs/07-测试报告.md`（修改）
  - 预估：1h | 实际：约 1h
  - 依赖：T6.2
  - ✅ 2026-08-09 完成：CHANGELOG v3.0.0 条目（Added/Changed/Fixed，M0-M6 全部变更 + 修复原 Unreleased 格式错位）；TASKS 看板 24 个任务全部标记完成（M0-M6 全绿）；测试报告更新为 69 文件/750 用例（v3.0 完成时 63/699，T0.1 基线校准）+ v3.0 模块分层统计 + 关键场景 + 手动用例 M-23~26 + 覆盖缺口；v3.0.0 tag 待发布时打

---

### V3.1-M0：启动前置（P0，约 1h）

- [x] **T0.1** 版本归位决策落盘 + 基线校准
  - 涉及文件：`CHANGELOG.md`（修改 — `[Unreleased]` 标注「v2.2 + v3.1 功能随 v3.1.0 发布」）、`docs/03-开发计划与任务/TASKS.md`（修改 — 基线 750/69 校准 + v3.1 看板）、`docs/02-架构设计/ARCHITECTURE.md`（修改 — 版本基线核对）
  - 预估：0.5h
  - 依赖：无
  - ✅ 2026-08-10 完成：CHANGELOG `[Unreleased]` 标注「v2.2（peak-time/model-switcher/ADR-023）+ v3.1（balance/doctor）随 v3.1.0 一并发布（不补发 v2.2.0）」；全项目基线校准为 69 文件/750 用例（AGENTS.md / 07-测试报告 / 07.3 同步，ARCHITECTURE 已一致）；版本号三处一致 3.0.0；实测 `npm test -- --silent` 69 文件/750 用例全绿

- [x] **T0.2** 审查遗留复核（S1/S2/S3/S4）
  - 涉及文件：`docs/08-审查记录/v3.0-dev-review.md`（参考）、`src/core/peak-time.ts`（核对）、`src/core/model-switcher.ts`（核对）
  - 预估：0.5h
  - 依赖：T0.1
  - ✅ 2026-08-10 完成：S3 确认已在 7f477a5 修复（`agents/orchestrator.ts` 区分「Agent 未注册」/「Agent 已注册但未提供实现实例」+ 2 测试用例，verify 输出可见）；S1/S2/S4 处置与 v3.1-dev-plan-ai.md §7 一致（S1=v3.2 可选 E4、S2=维持 no-op v3.2 评估、S4=纳入 M6-T6.3）；`src/core/peak-time.ts` + `model-switcher.ts` 与 ARCHITECTURE D41 核对一致（9-12/14-18 左闭右开 / ask/switch/ignore / resolveStartupModel CLI 集成 / App.tsx 本地模型成本按 0）

### V3.1-M1：AI 自我修复闭环（P0，约 7h）

- [x] **T1.1** Verify 分类器（四段统一解析）
  - 涉及文件：`src/loop/self-heal.ts`（新增）、`src/agents/qa.ts`（复用 — parseVerifyOutput）
  - 预估：1.5h
  - 依赖：T0.2
  - ✅ 2026-08-10 完成：`VerifyReport`（passed + errors[]: {stage,file,line,code,message} + parseFailed）四段统一解析；`splitStages` 按 npm 段标记（`> @concertoai/cli@x.y.z <script>`）切分（typecheck→type 归一）；lint 段 Biome（FIXABLE / lint/rule / 文件:行:列）、type 段 tsc（`file(line,col): error TSxxxx` 标准 + pretty 格式）、build 段 tsup 失败标记、test 段复用 `parseVerifyOutput`；入口剥离 ANSI 颜色码；尽力而为解析（无法识别标记 parseFailed 不崩溃）；真实 verify 输出实测 4 段全解析（parseFailed 全 false）

- [x] **T1.2** 修复策略执行器
  - 涉及文件：`src/loop/self-heal.ts`（修改 — repairVerifyReport / isSimpleTypeError / generateModelFixPlan / runLintFixCommand / runVerifyCommand）
  - 预估：2.5h
  - 依赖：T1.1
  - ✅ 2026-08-10 完成：`MAX_SELF_HEAL_ATTEMPTS=2` + `repairVerifyReport(report, options)` 主流程：lint → 确定性 `npm run lint:fix`（走 shell 工具 + 白名单免审批）；type 简单错误（`Cannot find name/module` / `implicitly has an 'any' type` / `Property 'x' has no initializer`）→ 模型生成修复（每次 1 个，审批 fail-closed，拒绝跳过）；type 复杂（TS2322 等）/ build / test → 不自动修，`suggestionFor` 结构化反馈；模型修复输出 zod 校验（`parseModelFixOutput`）+ `planEdit` 唯一性校验；生产辅助 `runVerifyCommand`（复用 ChildProcessQaRunner）/ `runLintFixCommand`（shell 白名单）

- [x] **T1.3** 快照与回滚
  - 涉及文件：`src/loop/self-heal.ts`（修改）、`src/orchestrator/transaction.ts`（复用）
  - 预估：1h
  - 依赖：T1.1、T1.2
  - ✅ 2026-08-10 完成：模型修复落盘前 `SnapshotManager.begin(taskId, [file])` + `recordWrite` 登记快照（taskId 加随机后缀防同毫秒冲突；登记失败降级跳过回滚保护）；修复后强制 verify + `diffLineStat` diff 审查（变更文件 + 每文件变更行数）；回滚判定基于错误指纹（`file:code` 忽略行号——修复后行号漂移）：目标错误未消失或引入新错误（与修复前指纹集合比较）→ `rollback()` 恢复原状；修复有效 → `commit()` 清理快照；写盘失败 / 回滚失败（外部修改检测）→ 明确报错并保留快照；`SelfHealAttempt` 新增 `rolledBack` / `rollbackReason` 字段；未启用快照时修复无效保留变更并提示人工检查；新增 12 测试（T1.1 分类器 3 + 工具 2 + T1.2 执行器 2 + T1.3 快照回滚 5），`npm run verify` 70 文件 / 762 用例全绿

- [x] **T1.4** 触发入口（/self-heal + CLI）
  - 涉及文件：`src/cli/slash/self-heal.ts`（新增）、`src/cli/index.ts`（修改）、`src/ui/App.tsx`（修改）、`src/loop/self-heal.ts`（修改）
  - 预估：1h
  - 依赖：T1.2、T1.3
  - ✅ 2026-08-10 完成：`runSelfHeal` 主流程导出（RunSelfHealOptions 增加可注入 runVerify/runLintFix 供测试与两入口共用）；chat 内 `/self-heal` 拦截（App.tsx send 前置分支：置 streaming 阶段 + busy，修复期间状态条可见，完成后回写 assistant 消息并落盘会话）；`concertoai self-heal` CLI 子命令（src/cli/self-heal.ts 新增，非交互：`--auto-approve` 才放行模型修复，默认 fail-closed，无 TTY 可跑 lint 直修 + 结构化反馈）；同时修复历史 BUG：审批/计划审批阶段 Esc 与 Ctrl+C 不再退出应用而是拒绝当前操作（fail-closed），流式生成中 Esc 与 Ctrl+C 一致为中断生成不退出，仅 idle 态 Esc 退出（src/ui/App.tsx useInput，配套 4 个 UI 测试）

- [x] **T1.5** M1 单元测试
  - 涉及文件：`tests/loop/self-heal.test.ts`（新增）、`tests/cli/slash-self-heal.test.ts`（新增）、`tests/ui/app.test.tsx`（修改）
  - 预估：1h
  - 依赖：T1.1~T1.4
  - ✅ 2026-08-10 完成：新增 build 段（tsup 失败）+ test 段（vitest FAIL + ✗ 用例名）分类器样本；修复超限（连续失败 2 次 → exceeded=true + 每轮 model-fix 回滚 + 文件复原 + 快照清理）；runSelfHeal 触发入口 3 用例（verify 通过 / lint 直修闭环 / 无 client 时结构化反馈不崩溃）；slash-self-heal 9 用例（parse 识别 + execute 注入 runVerify/runLintFix + formatSelfHealReport 三类报告）；App 审批 Esc/Ctrl+C 行为 4 用例；`npm run verify` 71 文件 / 781 用例全绿

### V3.1-M2：多项目管理（P1，约 6h）

- [x] **T2.1** 项目注册表
  - 涉及文件：`src/store/projects.ts`（新增）、`src/store/paths.ts`（修改）
  - 预估：1.5h
  - 依赖：T0.2
  - ✅ 2026-08-10 完成：`ProjectRegistry`（load/save/add/remove/get/list/has + findByPath + updateConfig）读写 `~/.concertoai/projects.json`；重名抛 `PROJECT_ALREADY_EXISTS`；路径规范化（Windows 反斜杠→正斜杠，盘符大小写不敏感）；嵌套注册拒绝 `PROJECT_NESTED`（分隔符边界比较，`/foo/bar2` 不误判）；损坏 JSON / 版本不匹配 → 空注册表 + 警告（宽松读取）；原子写（临时文件 + rename）；`paths.ts` 新增 `projectsPath()`

- [x] **T2.2** project 命令
  - 涉及文件：`src/cli/project.ts`（新增）、`src/cli/index.ts`（修改）
  - 预估：1.5h
  - 依赖：T2.1
  - ✅ 2026-08-10 完成：`concertoai project add <name> [path]`（path 缺省 cwd；重名/嵌套输出明确错误）/ `list`（表格 name/path/addedAt）/ `remove`（🗑️ 卸载不删目录）/ `info`（path/whitelist/mcpServers）；命令无副作用（add 不创建目录）；`registryFile` 可注入供测试

- [x] **T2.3** 项目切换（switch + -p）
  - 涉及文件：`src/cli/project.ts`（修改）、`src/cli/index.ts`（修改）、`src/cli/chat.tsx`（修改）、`src/cli/common.ts`（修改 — resolveProjectForCwd / mergeAllowlist）
  - 预估：1.5h
  - 依赖：T2.1、T2.2
  - ✅ 2026-08-10 完成：`concertoai project switch <name>` 校验存在并提示 `-p`/cd 启动；全局 `-p, --project <name>`（commander preAction hook：校验项目存在 → chdir 到项目路径 → 后续 chat/run/plan 以项目路径为 cwd 装配）；未指定 `-p` 时 `resolveProjectForCwd(cwd)` 按 cwd 精确匹配已注册项目（未匹配 → 全局默认）；`mergeAllowlist` 全局白名单 + 项目级去重合并（全局前缀 + 项目追加）；会话目录按项目隔离（`~/.concertoai/sessions/<projectKey>/`，resume/-l 天然按项目过滤）；路径统一 `path.join`/`path.resolve` 跨平台一致

- [x] **T2.4** 隔离矩阵落地
  - 涉及文件：`src/store/paths.ts`（修改 — projectKeyFor / projectSessionsDir）、`src/cli/chat.tsx`（修改 — 会话目录/MCP 按项目）、`src/cli/common.ts`（修改 — 白名单合并）、`src/store/projects.ts`（修改 — updateConfig）
  - 预估：1h
  - 依赖：T2.1、T2.3
  - ✅ 2026-08-10 完成：会话按项目分目录 `~/.concertoai/sessions/<projectKey>/`（`projectKeyFor` 项目名安全化防路径穿越：空格/中文→`_`、`.`/`..` 前缀 `p_`）；resume 列表按项目过滤；审批白名单项目级 `whitelist[]` 与全局合并生效（`mergeAllowlist` 去重，词边界匹配规则不变）；MCP 服务按项目 `mcpServers[]` 启动（`project?.mcpServers ?? resolved.mcpServers`，未配置回退全局）；无项目时行为与 v3.0 完全一致

- [x] **T2.5** M2 单元测试
  - 涉及文件：`tests/store/projects.test.ts`（新增）、`tests/cli/project.test.ts`（新增）、`tests/store/paths.test.ts`（修改 — projectKeyFor/projectSessionsDir）、`tests/cli/project-isolation.test.ts`（新增 — 隔离矩阵）
  - 预估：0.5h
  - 依赖：T2.1~T2.4
  - ✅ 2026-08-10 完成：注册表 CRUD/重名/嵌套/路径规范化/宽松读取（14 用例）；命令 add/list/remove/info/switch 正常与异常路径（12 用例）；隔离矩阵项目 A/B 会话目录/白名单/MCP 互不串 + 默认模式兼容（11 用例）；`projectKeyFor`/`projectSessionsDir`（5 用例）；`npm run verify` 74 文件 / 828 用例全绿（新增 18 用例，含 M1 lint 修复后基线）

### V3.1-M3：多租户登录（P2，约 4h）

- [x] **T3.1** accounts 存储
  - 涉及文件：`src/store/accounts.ts`（新增）、`src/store/paths.ts`（修改）
  - 预估：1.5h
  - 依赖：T0.2
  - ✅ 2026-08-11 完成：AccountStore（saveAccount / getApiKeyFor / setActiveAccount / getActiveAccount / listAccounts / removeAccount）读写 `~/.concertoai/accounts/<name>/config.json` + `active-account` 指针；saveAccount 原子写（临时文件 + rename）+ chmod 0600（POSIX；Windows 尽力而为跳过不报错）；重名默认返回 `exists`（overwrite=true 才覆盖）；listAccounts 只返回账号名不含 Key；removeAccount purge 语义（purge=false 仅清 active 指针 / purge=true 删账号目录）；Key 值不写日志不进入审计输出；修复 `readdir(withFileTypes)` 返回 `Dirent[]` 的类型标注（原误标 `string[]`）

- [x] **T3.2** account 命令
  - 涉及文件：`src/cli/account.ts`（新增）、`src/cli/index.ts`（修改）
  - 预估：1.5h
  - 依赖：T3.1
  - ✅ 2026-08-11 完成：`src/cli/account.ts`（新增）+ `account-types.ts`（新增）+ index.ts 注册 `login`/`logout`/`whoami`/`account list|switch`；login 交互输入 Key 不回显（promptSecret 掩码拦截 readline 输出，非 TTY 提示用 `--key`）+ `--key` 非交互注入（CI 场景）；重名覆盖前交互确认（fail-closed）；logout 清除 active 指针（提示不删文件，`--purge` 才删）；whoami 显示账号名 + `maskApiKey` 打码（`sk-****abcd`，短 Key 全掩码）；account list 表格 + active 标记；任意命令输出不包含完整 Key；修复 `readline.Interface` 实例无 `output` 属性（类型定义核实）→ 改用创建 rl 时传入的 `process.stdout`（行为等价）

- [x] **T3.3** API Key 解析接入
  - 涉及文件：`src/cli/index.ts`（修改）、`src/cli/common.ts`（修改）、`src/cli/doctor.ts`（修改）
  - 预估：0.5h
  - 依赖：T3.1、T3.2
  - ✅ 2026-08-11 完成：`resolveApiKey` 解析链（CLI `--api-key` 预留 > 环境变量 `DEEPSEEK_API_KEY` > active account > config.json 预留）；无任何来源返回 `{source:none}` 由调用方报错退出（fail-closed）；`maskApiKey` 打码（后 4 位 + sk- 前缀，短 Key 全掩码）；index.ts `getApiKey` 包装 + doctor 传 `keySource`/`keyAccountName`；doctor 余额行标注 `账号: work (sk-****abcd)` / `（环境变量优先）`；环境变量与账号并存时明确显示环境变量优先

- [x] **T3.4** M3 单元测试
  - 涉及文件：`tests/store/accounts.test.ts`（新增）、`tests/cli/account.test.ts`（新增）
  - 预估：0.5h
  - 依赖：T3.1~T3.3
  - ✅ 2026-08-11 完成：`tests/store/accounts.test.ts`（新增）+ `tests/cli/account.test.ts`（新增）；存储 CRUD（save/list/remove/purge/setActive/getActive）+ POSIX 0600 权限（Windows 跳过）+ 重名状态；命令 login/logout/whoami/switch/list 正常与异常路径 + 打码正则断言（任意输出不含完整 Key）；`resolveApiKey` 优先级（env > account > config）+ `maskApiKey` 边界（短 Key/非 sk 前缀）；`npm run verify` **76 文件 / 858 用例全绿**（基线 69/750 校准，门检要求 ≥785/72 已达成）

### V3.1-M4：结构化错误增强（P2，约 1h）

- [x] **T4.1** 统一错误结构 + 补齐建议
  - 涉及文件：`src/tools/registry.ts`（修改）、`src/tools/read.ts`（修改）、`src/tools/edit.ts`（修改）、`src/tools/shell.ts`（修改）、`src/loop/loop.ts`（修改）
  - 预估：0.5h
  - 依赖：T1.2
  - ✅ 2026-08-11 完成：新增 `src/tools/error-codes.ts`（ToolErrorCode 15 码 + TOOL_ERROR_SUGGESTIONS 中文建议 + toolError 构造器 + SandboxError + inferErrorCode 兜底）；ToolResult 扩展 `code?`/`suggestion?`（可选，向后兼容）；read（PATH_OUTSIDE_SANDBOX/FILE_NOT_FOUND/DIR_NOT_FOUND/SENSITIVE_FILE）、edit（SEARCH_NOT_FOUND/SEARCH_NOT_UNIQUE/FILE_ALREADY_EXISTS/WRITE_FAILED/EDIT_REJECTED）、shell（SHELL_REJECTED/TIMEOUT/COMMAND_NOT_FOUND/EXIT_N）、knowledge（ENTITY_NOT_FOUND/STORE_UNAVAILABLE）全带 code+suggestion；registry.run 未知工具 UNKNOWN_TOOL + 异常兜底 inferErrorCode；loop.ts ToolRepairError 失败详情行渲染 6 空格缩进 💡 suggestion（无则保持旧格式）

- [x] **T4.2** M4 单元测试
  - 涉及文件：`tests/loop/error-reporting.test.ts`（新增）
  - 预估：0.5h
  - 依赖：T4.1
  - ✅ 2026-08-11 完成：`tests/loop/error-reporting.test.ts`（新增 15 用例）：read/edit/shell/knowledge 各错误分类断言（code + suggestion 非空）+ ToolRepairError 渲染兼容（含 suggestion 渲染 💡 / 旧结构不渲染 / registry 兜底 UNKNOWN_TOOL）；同步校准 read.test.ts 两处过时断言（v3.0 ENOENT/不是文件 → M4 中文错误码消息 + code 断言）；清理 ~/.concertoai/skills 72 个 install-test/skip-test 测试残留（SkillLoader 扫全局目录导致计数不稳定）；`npm run verify` **77 文件 / 874 用例全绿**

### V3.1-M5：Orchestrator CLI 入口 + 运维命令补全（P1，约 4h）

- [x] **T5.1** concertoai team 命令
  - 涉及文件：`src/cli/team.ts`（新增）、`src/cli/index.ts`（修改）、`src/agents/orchestrator.ts`（复用）、`src/orchestrator/loop.ts`（复用）、`src/orchestrator/transaction.ts`（复用）
  - 预估：1.5h
  - 依赖：T0.2
  - ✅ 2026-08-11 完成：`src/cli/team.ts`（新增）+ index.ts 注册 `concertoai team <task>`：`decomposeRequirement` 拆解 → 展示清单 + 终端确认（非 TTY 报错，--auto-approve 跳过）→ 装配 4 角色（CoderAgent+DiskFileWriter / TeamReviewerAgent+ReviewerEngine+SubagentSpawner / QaAgent+ChildProcessQaRunner）→ `runTeamLoop` 对抗性闭环（MAX_LOOP_ATTEMPTS=5）→ SnapshotManager 事务回滚兜底（onRollback，成功 commit）→ 聚合输出工件引用（code/review-result/test-report）+ 中文 summary；`--dry-run` 仅输出拆解清单不执行 Agent；`formatTaskList` 可读清单；拆解失败给中文错误不静默

- [x] **T5.2** /orchestrate 斜杠命令
  - 涉及文件：`src/cli/slash/orchestrate.ts`（新增）、`src/ui/App.tsx`（修改）
  - 预估：1h
  - 依赖：T5.1
  - ✅ 2026-08-11 完成：`src/cli/slash/orchestrate.ts`（新增）+ App.tsx 拦截：`/orchestrate <任务>` 解析 → 包装 runTeamCommand 执行（chat 内用户已显式授权拆解/写盘，confirm 自动放行）→ 结果转聊天消息（✅/❌ 摘要）；无任务提示用法；可观测性：runTeamCommand 透传 traceStore，拆解/闭环 spans 经 `o` 键面板可见；审计日志记录 /orchestrate 操作

- [x] **T5.3** concertoai audit export
  - 涉及文件：`src/cli/audit.ts`（新增）、`src/cli/index.ts`（修改）、`src/observable/audit.ts`（复用）
  - 预估：0.5h
  - 依赖：T0.2
  - ✅ 2026-08-11 完成：`src/cli/audit.ts`（新增）+ index.ts 注册 `concertoai audit export [--out <file>]`：遍历 ~/.concertoai/audit/*.jsonl，复用 `AuditLogger.exportJson()` 读回（损坏行跳过）→ 按 seq 保序合并输出 JSON 数组；默认 stdout / --out 写文件（目录自动创建）；无审计文件 → 「暂无审计日志」退出码 0

- [x] **T5.4** /agent update + /review --severity
  - 涉及文件：`src/cli/slash/agent.ts`（修改）、`src/cli/slash/review.ts`（修改）、`src/reviewer/engine.ts`（修改）
  - 预估：0.5h
  - 依赖：T0.2
  - ✅ 2026-08-11 完成：`/agent update [name]`（slash/agent.ts + App.tsx）：指定名称复用 `installer.install` update 语义（版本落后覆盖 / ALREADY_INSTALLED 提示已最新）；无参数 fetch 注册表 + listInstalled + compareVersion 列出可更新项；`/review --severity <strict|normal|lenient>`：reviewer/types.ts 新增 `ReviewSeverity`/`REVIEW_SEVERITIES` + `determineReviewAction(issues,{severity,testPassed})` 三档（strict=medium 必拒 / normal=critical 必拒+medium 结合 QA 失败可拒 / lenient=仅 critical 拒）；ReviewOptions/TeamReviewerOptions/ReviewEngineLike 透传 severity；slash/review.ts 解析 + 非法值报错列出合法值；App.tsx 短路非法值 + 透传 severity

- [x] **T5.5** M5 单元测试
  - 涉及文件：`tests/cli/team.test.ts`（新增）、`tests/cli/audit.test.ts`（新增）、`tests/cli/slash/orchestrate.test.ts`（新增）、`tests/cli/slash/agent.test.ts`（修改）、`tests/cli/slash/review.test.ts`（修改）
  - 预估：0.5h
  - 依赖：T5.1~T5.4
  - ✅ 2026-08-11 完成：tests/cli/team.test.ts（7 用例：dry-run 不执行/审批拒绝不写盘/闭环成功聚合工件/超限回滚/拆解失败）/ tests/cli/audit.test.ts（4 用例：无文件/保序合并/--out/损坏行）/ tests/cli/slash-orchestrate.test.ts（7 用例）/ tests/cli/slash-review.test.ts（12 用例：三档阈值差异）/ tests/cli/slash-agent.test.ts（+5 update 用例）；校准 tests/agents/reviewer.test.ts medium 语义（normal 下结合 testPassed）；npm run verify **81 文件 / 912 用例全绿**

### V3.1-M6：集成测试与文档（P1，约 4h）

- [x] **T6.1** E2E 集成测试
  - 涉及文件：`tests/e2e/team-cli.test.ts`（新增）、`tests/e2e/self-heal.test.ts`（新增）、`tests/e2e/project-isolation.test.ts`（新增）
  - 预估：1h
  - 依赖：M1-M5 全部完成
  - ✅ 2026-08-11 完成：`tests/e2e/team-cli.test.ts`（2 用例：FakeModel 拆解 → autoApprove → 对抗性闭环收敛文件落地 + 快照提交清理；QA 连续失败 → onRollback 事务回滚新增文件删除）/ `tests/e2e/self-heal.test.ts`（2 用例：注入 lint 错误 → verify 失败 → 自动 lint:fix → verify 通过闭环收敛；注入 type 简单错误 → 模型修复审批 → 修复后 verify 仍失败 → 快照回滚恢复原状）/ `tests/e2e/project-isolation.test.ts`（3 用例：注册项目 A/B → resolveProjectForCwd 按 cwd 命中 → 会话 JSONL 写各自目录 + list 互不可见；白名单合并去重；项目 MCP 声明互不串 + audit export 保序导出）

- [x] **T6.2** 文档更新
  - 涉及文件：`README.md`（修改）、`docs/05-用户与开发指南/user-guide.md`（修改）、`docs/02-架构设计/ARCHITECTURE.md`（修改）、`CHANGELOG.md`（修改）
  - 预估：1.5h
  - 依赖：T6.1
  - ✅ 2026-08-11 完成：README 新增 v3.1 功能章节（self-heal / project / account / team+audit / 结构化错误）；user-guide 新增 5 章节（self-heal / project / team / audit export / account）+ v3.1 快速了解 + 配置目录迁移；ARCHITECTURE 新增 D42~D46 决策 + 目录树与实际文件核对（project/self-heal/team/audit/account/error-codes/projects/accounts/crash-handler/orchestrate 全部入树）+ §8.7 v3.1 已解决；CHANGELOG 归位 `[3.1.0]` 条目（v2.2 + v3.1 功能合并，无 `[Unreleased]` 残留）

- [x] **T6.3** 收尾：S4 优化 + 预留功能条目 + ADR 记录
  - 涉及文件：`src/observable/trace.ts`（修改）、`docs/05-用户与开发指南/user-guide.md`（修改）、`docs/06-会议与决策记录/DECISIONS.md`（修改 — ADR-024~028）
  - 预估：1h
  - 依赖：T6.2
  - ✅ 2026-08-11 完成：`src/observable/trace.ts` S4 优化（childIndex parentTaskId→子任务索引，record 增删/覆盖/LRU 淘汰同步维护，queryByTaskId BFS 收集子树 + 单次遍历，O(n²)→O(n)）+ `tests/observable/trace.test.ts` 新增 4 用例（深链跨任务/覆盖改挂/LRU 淘汰/5000 条冒烟）；user-guide 补 balance/doctor/目录迁移章节；DECISIONS.md 记录 ADR-024~028（self-heal 确定性 / 项目隔离矩阵 / 多账号 git-credential / Orchestrator CLI 入口 / 版本归位）+ E1~E4 评估结论（点对点否决 / Docker 沙箱否决 / TS7 延后 / 评分否决+S1 延后）

- [x] **T6.4** 测试报告落盘
  - 涉及文件：`docs/07.4-手工测试报告-v3.1.md`（新增）
  - 预估：0.5h
  - 依赖：T6.3
  - ✅ 2026-08-11 完成：`docs/07.4-手工测试报告-v3.1.md` 新增（发布前模板：四大新能力 12 项 + v3.0 回归 + 已知问题；基线 84 文件 / 923 用例全绿）

---

### V3.2-M0：启动前置（P0，约 1h）

- [x] **T0.1** 版本归位 + 基线校准
  - 涉及文件：`CHANGELOG.md`、`TASKS.md`、`ARCHITECTURE.md`
  - ✅ 2026-08-11 完成：CHANGELOG `[3.1.1]` 补丁归位（无 `[Unreleased]` 残留）；ARCHITECTURE/TASKS 基线校准 85 文件 / 937 用例

- [x] **T0.2** 审查遗留复核（处置矩阵落盘）
  - 涉及文件：`REVIEW-v3.1-full-2026-08-11.md`、`v3.1-综合评价-2026-08-11.md`
  - ✅ 2026-08-11 完成：问题清单 1~9 校准为「已修 7 / 待办 2」（⚠️#7 → T4.1 一并验证、ℹ️#9 → P2 i18n），矩阵落盘执行日志 135704

### V3.2-M1：跨平台兼容性增强（P0，约 6h）

- [x] **T1.1** Windows/macOS CI 矩阵
- [x] **T1.2** spawn 命令适配审计
- [x] **T1.3** UNC 路径处理
- [x] **T1.4** accounts EXDEV 回退
- [x] **T1.5** 跨平台样本库
  - ✅ 2026-08-11 完成（a5d30b1）：三平台 CI 矩阵（fail-fast: false）+ spawn 审计清单落盘（v3.2-m1-spawn审计清单.md，5 调用点全合规）+ UNC normalize/isNested（盘符/UNC 双分支）+ atomicReplace EXDEV 回退（copyFile+unlink）+ platform-samples 22 项；**86 文件 / 960 用例全绿**（+23）；踩坑记录「vitest 失败文件解析漏判 Windows 盘符路径」

### V3.2-M2：self-heal 模块化重构（P0，约 5h）

- [x] **T2.1** 拆分为 3 模块（classifier/repair/snapshot-guard + index barrel）
- [x] **T2.2** applyModelFix 抽取（状态机独立，attempt 第 4 参数）
- [x] **T2.3** 增量 verify（lint 段修复跳过全量，≤2 次调用）
- [x] **T2.4** 快照失效通知（snapshotWarning 字段 + CLI 展示）
  - ✅ 2026-08-11 完成（4b5bf55）：870 行单文件 → 5 模块（目录内最大 311 行 <400）+ applyModelFix 状态机 + 增量 verify（lint 确定性修复跳过全量）+ snapshotWarning；公共 API 不变（旧文件删除，目录 index 承接）；**86 文件 / 965 用例全绿**（+5）

### V3.2-M3：错误处理强化（P1，约 2h）

- [x] **T3.1** 残留 __dirname 扫描
  - 涉及文件：全项目 `src/`
  - ✅ 2026-08-11 完成：grep `__dirname|__filename` → 裸引用 0 命中（loader.ts 用 `fileURLToPath(import.meta.url)` 合法推导；reviewer/knowledge.ts 仅注释）
- [x] **T3.2** audit export 损坏行统计
  - 涉及文件：`src/observable/audit.ts`、`src/cli/audit.ts`、`tests/cli/audit.test.ts`
  - ✅ 2026-08-11 完成：`exportJson` 返回 `{ entries, skipped }`（损坏行不再静默）；CLI 输出「共 N 条（跳过 M 条损坏行）」——stdout 模式走 stderr 不污染 JSON 管道，`--out` 模式并入导出文案
- [x] **T3.3** /orchestrate diagnostics
  - 涉及文件：`src/cli/team.ts`、`src/cli/slash/orchestrate.ts`、`tests/cli/team.test.ts`
  - ✅ 2026-08-11 完成：`OrchestratorDecomposeError`（kind parse/network + raw ≤500）+ `TeamCommandResult.diagnostics`；/orchestrate 失败消息展示「🔍 诊断（格式解析失败/网络调用失败）+ 原始输出截断」
- [x] **T3.4** inferErrorCode en 样本回归测试
  - 涉及文件：`tests/loop/error-reporting.test.ts`
  - ✅ 2026-08-11 完成：4 断言（spawn ENOENT Windows 变体 / outside sandbox 反斜杠路径 / command not found .cmd / 无关键词不误报），含 Windows 样本
  - ✅ **86 文件 / 976 用例全绿**（+11，本次提交）

### V3.2-M4：用户体验优化（P1，约 4h）

- [x] **T4.1** team 进度推送（onProgress 回调 + CLI stdout + /orchestrate 消息流两处接入）
  - ✅ 2026-08-11 完成：TeamProgress 联合类型 + formatTeamProgress 中文文案 + onProgress 透传；CLI stdout（index.ts）与 App.tsx 聊天消息流渐进推送（拆解/每轮闭环/收尾）；测试断言回调序列（decomposed→loop-attempt×3→done、审批拒绝 done:false）
- [x] **T4.2** self-heal 阶段进度（activeTool 随阶段动态更新）
  - ✅ 2026-08-11 完成：SelfHealPhase 类型（verify/lint-fix/model-fix/verify-fix/rollback/done）+ repair/index 透传 onPhase + selfHealPhaseLabel 中文名 + App.tsx activeTool 名称随阶段更新；测试断言阶段序列
- [x] **T4.3** project/account 视觉（project list 三列表格 + active 高亮）
  - ✅ 2026-08-11 完成：project list 三列表格（名称|路径|注册时间）+ 当前 cwd 项目 ★（当前）chalk.green 高亮；account list active 绿色高亮；测试断言表头/高亮/非 active 不带标记
- [x] **T4.4** whoami 修复提示 + doctor 账号完整性检查
  - ✅ 2026-08-11 完成：whoami 缺失提示改为「请重新登录：concertoai login <name>」（可复制）；doctor 新增账号完整性检查项（无 active→ok、指针指向缺失/损坏账号→fail + 修复命令）；i18n zh/en 补字段；测试覆盖两分支
- [x] **T4.5** 启动期缓存（apiKey/keySource/accountName + ProjectRegistry + config 一次解析）
  - ✅ 2026-08-11 完成：resolveApiKeyCached / loadProjectRegistryCached 模块级缓存（同 accountsRoot/registryFile 命中，clear 失效）；index.ts getApiKey/doctor/preAction 接入；resolveProjectForCwd 复用；新增 tests/cli/common.test.ts（4 用例）
  - ✅ **87 文件 / 990 用例全绿**（M4，本次提交）

### V3.2-M5：文档与扩展能力（P1，约 3h）

- [x] **T5.1** 用户手册补全（self-heal/team/project-account/audit 章节）
  - ✅ 2026-08-11 完成：user-guide.md 版本头 v3.0→v3.2；doctor 账号完整性检查项 + 典型场景；self-heal 典型场景 + /self-heal 阶段进度说明；project list 三列表格 + 当前高亮示例；team 进度推送说明 + 典型场景；audit 损坏行统计 + 示例；whoami 修复命令 + account list 高亮示例；/agent list 版本对比 + update --all 命令与示例；v3.2 新增能力章节（≥4 章节含示例）
- [x] **T5.2** ARCHITECTURE 增量同步（第 2 节全景图 + 第 5 节目录树 + D 决策表）
  - ✅ 2026-08-11 完成：版本头 v3.2 + v3.2 新增能力摘要；第 2 节全景图 slash/ 标注 /agent 版本对比 + update --all；D 决策表新增 D47~D50（ADR-029~032 引用）；第 5 节目录树 M4 已同步（common 缓存 / self-heal onPhase / tests 基线 88/1004）
- [x] **T5.3** DECISIONS ADR-029~032（API Key 解析链 / self-heal 范围限定 / 项目嵌套拒绝 / 跨平台 CI 基线）
  - ✅ 2026-08-11 完成：ADR-029（API Key 解析链统一 + 启动期缓存）/ ADR-030（self-heal 修复范围限定 + 模块化）/ ADR-031（项目注册表路径规范化 + 嵌套拒绝）/ ADR-032（跨平台 CI 矩阵 + spawn 兼容基线）全部落盘，上下文/选项/结论/理由四要素齐备
- [x] **T5.4** Agent 市场版本管理增强（/agent list 版本对比 + update --all；共享策略 P2 评估）
  - ✅ 2026-08-11 完成：agent.ts `SlashAgentCommand.update` 扩展 all 字段 + parse `/agent update --all`；`executeAgentMarketCommand` list 走异步拉注册表 → `formatAgentListWithLatest`（落后「↑ 可更新到 <latest>」/ 最新「最新」/ 下架不标注，网络失败降级同步列表）；update --all 批量更新（复用 install + 注册表引用避免重复拉取，逐条 ✅/⏭️/❌）；App.tsx list 接入异步分支；测试 +8 用例（parse --all / 批量成功 / 无可更新 / 注册表不可达 / 单失败不中断 / list 版本对比 3 分支 + 下架不标注）
  - ✅ 共享策略 P2 评估结论（v3.2-dev-plan.md P2 评估项落盘）：**不做项目级声明**——Agent 安装目录已是全局 `~/.concertoai/agents/` 天然共享（ADR-025 隔离矩阵「全局配置/技能/Agent 共享」），项目级版本/权限声明收益低，避免过度设计
- [x] **T5.5** 执行日志功能（P0，用户要求）— ✅ 已提前落地：execution-log-20260811-135318/135704/140143/144648/170827/173015 + AGENTS.md 规范
  - ✅ **88 文件 / 1004 用例全绿**（M5+M6 E2E，本次提交）

### V3.2-M6：集成测试与发布（P0，约 3h）

- [x] **T6.1** E2E（team 进度全链路 / self-heal 增量 verify / Windows spawn 回归 / UNC 路径）
  - ✅ 2026-08-11 完成：`tests/e2e/team-cli.test.ts` +onProgress 回调序列 E2E（decomposed → loop-attempt×3 → done + 真实写盘）；`tests/e2e/self-heal.test.ts` +增量 verify E2E（lint 修复后仅 rerun lint 段通过即跳过全量，verify 仅 1 次）；`tests/e2e/platform-e2e.test.ts` 新增（E2E-A Windows spawn 回归：npx→npx.cmd + shell:true 真实 spawn；E2E-B UNC 路径规范化：findByPath 精确匹配 + 分隔符边界）；版本号 3.1.0→3.2.0 全量同步（version.ts / classifier.ts 注释 / smoke / slash-self-heal / self-heal 测试）；**88 文件 / 1004 用例全绿**（npm run verify 全绿）
- [x] **T6.2** 文档同步（README / user-guide / ARCHITECTURE / CHANGELOG v3.2.0 条目）
  - ✅ 2026-08-11 完成：README 状态行 1004 用例 / 88 测试文件 + v3.2 新增功能章节；ARCHITECTURE 测试现状 + 目录树基线 88/1004（tests/e2e/ 含 platform-e2e）；CHANGELOG v3.2.0 条目基线校准 87/999 → 88/1004；user-guide 无 3.1.0 残留引用（T5.1 已同步 v3.2）
- [x] **T6.3** 手工测试报告 07.5（Windows 重点：self-heal/team/project/account 全流程）
  - ✅ 2026-08-11 完成：`docs/07.5-手工测试报告-v3.2.md` 落盘（前置准备 + 1.1-1.5 新功能测试 24 用例 + v3.0/v3.1 回归抽查 12 用例 + 统计表；自动化基线已执行全绿，真实 API 冒烟待执行）
- [x] **T6.4** 发布动作（npm run verify → npm version 3.2.0 → npm publish → git tag v3.2.0）
  - ✅ 2026-08-11 完成：**v3.2.0 已发布 npm**（2026-08-11 14:23 UTC，`@concertoai/cli@3.2.0`）；T6.5 手工测试 3 问题已修复（self-heal stderr 归段 / team 快照动态登记 registerWrite / 超时 killTree 等待），88 文件 / 1014 用例全绿；tag v3.2.0 移至含修复提交 9921a77

---

## ⚠️ 阻塞任务清单（Blockers）

> 暂无阻塞任务

---

## 📝 变更日志

| 日期 | 变更内容 | 作者 |
|------|---------|------|
| 2026-08-11 | **V3.2-M5 完成**：T5.1-T5.5 文档与扩展能力（user-guide 补全 ≥4 章节 + ARCHITECTURE D47~D50 + ADR-029~032 + Agent 市场版本对比/update --all + 共享策略 P2 评估结论）；**87 文件 / 999 用例全绿**（+9） | Carbon Code |
| 2026-08-11 | **V3.2-M6 完成（v3.2 全部 29 任务收官）**：T6.1 E2E（team 进度回调全链路 + self-heal 增量 verify + platform-e2e Windows spawn/UNC）→ **88 文件 / 1004 用例全绿**（+5）；T6.4 **v3.2.0 发布 npm**；T6.5 手工测试 3 问题修复（stderr 归段 / registerWrite / killTree）→ **88 文件 / 1014 用例全绿**（+10） | Carbon Code |
| 2026-08-11 | **V3.2-M4 完成**：T4.1-T4.5 用户体验优化（team/self-heal 进度推送 + project/account 视觉高亮 + whoami 修复提示 + doctor 账号完整性 + 启动期缓存）；**87 文件 / 990 用例全绿**（+14） | Carbon Code |
| 2026-08-11 | **V3.2-M3 完成**：T3.1-T3.4 错误处理强化（__dirname 扫描 0 命中 / audit export 损坏行统计 / /orchestrate diagnostics / inferErrorCode en 样本回归）；**86 文件 / 976 用例全绿**（+11） | Carbon Code |
| 2026-08-11 | **V3.1-M6 完成（v3.1 全部 27 任务收官）**：T6.1 E2E 集成测试（team 全链路 / self-heal 修复+回滚 / project 隔离 / audit export）+ T6.2 文档更新（README / user-guide / ARCHITECTURE D42~D46 / CHANGELOG v3.1.0 归位）+ T6.3 收尾（trace S4 O(n²)→O(n) + ADR-024~028 + E1~E4 评估）+ T6.4 测试报告落盘（07.4）；**84 文件 / 923 用例全绿**（门检 ≥785/72） | Carbon Code |
| 2026-08-07 | T1.1 完成：核实 DeepSeek 模型 ID 与定价 | Carbon Code |
| 2026-08-07 | T1.2 完成：透传真实 API usage | Carbon Code |
| 2026-08-07 | T1.3 完成：流式取消与断流策略 | Carbon Code |
| 2026-08-07 | T1.4 完成：编辑工具 CRLF/BOM 加固 | Carbon Code |
| 2026-08-07 | T1.5 完成：会话并发写保护 | Carbon Code |
| 2026-08-07 | T1.6 完成：上下文窗口管理（V1-M1 全部完成） | Carbon Code |
| 2026-08-07 | T2.1 完成：markdown 渲染 + 代码高亮 | Carbon Code |
| 2026-08-07 | T2.2 完成：输入框光标与历史 | Carbon Code |
| 2026-08-07 | T2.3 完成：resume 交互式会话列表 | Carbon Code |
| 2026-08-07 | T2.4 完成：生成中断与进度指示（V1-M2 全部完成） | Carbon Code |
| 2026-08-07 | T3.1 完成：并行工具调度 | Carbon Code |
| 2026-08-07 | T3.2 完成：工具调用修复管线 | Carbon Code |
| 2026-08-07 | T3.3 完成：plan 模式 | Carbon Code |
| 2026-08-07 | T3.4 完成：配置系统（V1-M3 全部完成） | Carbon Code |
| 2026-08-07 | T4.1 完成：npm 包与 bin | Carbon Code |
| 2026-08-07 | T4.2 完成：发布管线 | Carbon Code |
| 2026-08-07 | T4.3 完成：CI | Carbon Code |
| 2026-08-07 | T4.4 完成：依赖升级评估 | Carbon Code |
| 2026-08-07 | T4.5 完成：EN 文案与 locale 架构 | Carbon Code |
| 2026-08-07 | T4.6 完成：文档与发布件（**v1.0 全部 20 个任务完成**） | Carbon Code |
| 2026-08-07 | T4.6 完善：文档重构收尾（docs 目录编号 01-06、修复死链与 `concertoai init` 笔误、补充 ADR 与计划文档） | Carbon Code |
| 2026-08-08 | v1.1 计划启动：生成 `v1.1-dev-plan.md`、`v1.1-dev-tasks.md`，更新 TASKS 看板（+12 任务、4 里程碑） | Carbon Code |
| 2026-08-08 | **V1.1-M1 完成**：T1.1 MCP 客户端 + T1.2 filesystem 集成 + T1.3 memory 注入（23 新测试，mcp/ 模块全链路） | Carbon Code |
| 2026-08-08 | **V1.1-M2 完成**：T2.1 依赖检测 + T2.2 进度跟踪 + T2.3 文件回滚（25 新测试，planner/ 模块） | Carbon Code |
| 2026-08-08 | **V1.1-M3 完成**：T3.1 记忆存储 + T3.2 检索注入 + T3.3 管理命令（19 新测试，memory + slash 模块） | Carbon Code |
| 2026-08-08 | **V1.1-M4 全部完成**：T4.1 E2E 测试 ✅ + T4.2 README/用户手册更新 ✅ + T4.3 架构/测试报告更新 ✅（v1.1 全部 12 个任务 100% 完成） | Carbon Code |
| 2026-08-08 | v2.0 计划启动：生成 `v2.0-dev-plan.md`、`v2.0-dev-tasks.md`，更新 TASKS 看板（+15 任务、5 里程碑）、ADR-006/007/008 决策记录 | Carbon Code |
| 2026-08-08 | **V2.0-M1 完成**：T1.1 BPE tokenizer + T1.2 精确成本/缓存命中 + T1.3 智能摘要压缩（305 测试） | Carbon Code |
| 2026-08-08 | **V2.0-M2 完成**：T2.1-T2.5 子代理系统（spawner + explore/research + spawn_subagent 工具集成） | Carbon Code |
| 2026-08-08 | **V2.0-M3 完成**：T3.1-T3.4 技能系统（SKILL.md 规范 + SkillLoader + /skill 命令 + 19 测试） | Carbon Code |
| 2026-08-08 | **V2.0-M4 完成**：T4.1-T4.3 MCP 动态管理（/mcp 命令 + 状态条 MCP 摘要 + 缓存命中 UI） | Carbon Code |
| 2026-08-08 | **V2.0-M5 全部完成**：T5.1-T5.3 E2E 测试 + 文档更新（337 测试 / 37 文件） | Carbon Code |
| 2026-08-08 | 🎉 **v2.0 全部 15 个任务 100% 完成**（总 47 任务、337 测试、37 文件、npm run verify 全绿） | Carbon Code |
| 2026-08-08 | v2.1 计划启动：生成 `v2.1-dev-plan.md`、`v2.1-dev-tasks.md`，更新 TASKS 看板（+25 任务、6 里程碑）、ADR-009~014 待记录 | Carbon Code |
| 2026-08-08 | **V2.1-M1 完成**：T1.1-T1.3 子代理 MCP 工具支持（3 文件修改/3 任务/5 新测试/342 全绿） | Carbon Code |
| 2026-08-08 | **V2.1-M2 完成**：T2.1-T2.4 技能嵌套与子代理调用（7 文件修改/4 任务/7 新测试/349 全绿） | Carbon Code |
| 2026-08-08 | **V2.1-M6 完成**：T6.1-T6.2 集成测试 + 文档（11 E2E 测试/CHANGELOG/TASKS 终态/380 全绿） | Carbon Code |
| 2026-08-08 | **V2.1-M5 完成**：T5.1-T5.8 Reviewer Agent（16 文件新增/8 任务/369 全绿） | Carbon Code |
| 2026-08-08 | **V2.1-M4 完成**：T4.1-T4.4 轻量级知识图谱 + RAG（5 文件新增/4 任务/8 新测试/369 全绿） | Carbon Code |
| 2026-08-08 | **V2.1-M3 完成**：T3.1-T3.4 技能市场基础（4 文件修改/4 任务/12 新测试/361 全绿） | Carbon Code |
| 2026-08-09 | v3.0 计划建立：`v3.0-dev-plan.md`（v0.7）+ `v3.0-dev-tasks.md`，更新 TASKS 看板（+24 任务 / 7 里程碑） | Carbon Code |
| 2026-08-09 | **V3.0-M0 启动**：T0.1 ADR-009~014 回填 DECISIONS.md（6 条 ADR 格式对齐 ADR-001~008，409 用例全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M0 完成**：T0.2 接口草图评审（AgentMessage/AgentContext/AgentDef 定稿，ADR-016 已采纳，5 项 M1 修正项） | Carbon Code |
| 2026-08-09 | **V3.0-M1 启动**：T1.1 Agent 通信协议类型（src/orchestrator/types.ts + index.ts，15 测试，424 全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M1 推进**：T1.2 Agent 注册表 + 标准 Agent 接口（src/agents/，16 测试，440 全绿，达 v3.0 用例目标） | Carbon Code |
| 2026-08-09 | **V3.0-M1 完成**：T1.3 显式上下文管理器（serialize/extractSubset/mergeContexts，64KB 上限，19 测试，473 全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M2 完成**：T2.1-T2.3 状态机 + 调度器 + Orchestrator 核心（27/26/13 测试，591 全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M3 完成**：T3.1-T3.6 多角色 Agent 团队 + 事务回滚（architect/coder/reviewer/qa + runTeamLoop + SnapshotManager，614 全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M4 完成**：T4.1-T4.4 Agent 市场基础（注册表/安装器//agent 命令/promote，680 全绿） | Carbon Code |
| 2026-08-09 | **V3.0-M5 完成**：T5.1-T5.3 可观测性（TraceStore + AuditLogger + 面板，699 全绿 → T0.1 校准 750） | Carbon Code |
| 2026-08-09 | **V3.0-M6 完成**：T6.1-T6.3 集成测试 + 文档 + 收尾（4 E2E / README / 架构文档 / 用户手册 / Agent 开发指南 / ADR-015~020 / CHANGELOG / 测试报告，699 全绿 → T0.1 校准 750） | Carbon Code |
| 2026-08-09 | **V3.0 手工测试报告**：新增 `docs/07.3-手工测试报告-v3.0.md`（六大核心功能 18 项 + v2.1 回归 12 项 + 参考脚本 + 已知问题 5 条） | Carbon Code |
| 2026-08-11 | **V3.1-M4 完成**：T4.1-T4.2 结构化错误增强（error-codes 15 码 + read/edit/shell/knowledge code+suggestion + ToolRepairError 渲染兼容；77 文件/874 用例全绿） | Carbon Code |
| 2026-08-11 | **V3.1-M5 完成**：T5.1-T5.5 Orchestrator CLI 入口 + 运维命令补全（team 命令 / /orchestrate / audit export / /agent update / /review --severity；81 文件/912 用例全绿） | Carbon Code |
| 2026-08-11 | **V3.1-M3 完成**：T3.1-T3.4 多租户登录（accounts 存储 + login/logout/whoami/account 命令 + API Key 解析链 + doctor 账号标注；76 文件/858 用例全绿） | Carbon Code |
| 2026-08-10 | **V3.1-M0 启动（T0.1 完成）**：版本归位决策落盘（v2.2 + v3.1 随 v3.1.0 一并发布，不补发 v2.2.0）+ 全项目基线校准（69 文件 / 750 用例）+ v3.1 任务看板建立（27 任务 / 7 里程碑） | Carbon Code |
| 2026-08-10 | **V3.1-M0 完成（T0.2 完成）**：审查遗留复核（S3 已在 7f477a5 修复；S1/S2/S4 处置与计划 §7 一致；src/core/ 与 ARCHITECTURE D41 核对一致）→ M0 两任务全绿，v3.1 进入 M1 | Carbon Code |
| 2026-08-10 | **V3.1-M1 启动（T1.1 完成）**：Verify 分类器四段统一解析（src/loop/self-heal.ts 新增；复用 qa.parseVerifyOutput；ANSI 剥离 + 段标记切分 + 尽力而为）→ 真实 verify 输出实测 4 段全解析 | Carbon Code |
| 2026-08-10 | **V3.1-M1 推进（T1.2 完成）**：修复策略执行器（lint→lint:fix 免审批 / type 简单→模型修复走审批 / 复杂→结构化反馈 / MAX_SELF_HEAL_ATTEMPTS=2）+ 生产辅助 runVerifyCommand/runLintFixCommand | Carbon Code |

---

### V3.3-M1：审查遗留修复（P0，约 2h）

> 背景：v3.2 审查报告（REVIEW-v3.2-full-2026-08-11，总评 9.2/10）标注的「v3.3 方向」5 项（W1/W2 + S1-S3）全部消化，不做新功能面。4.0 决策：先做 v3.3，4.0（插件市场/DAG/TS7）延后（见 v3.3-dev-plan §1）。

- [x] **T1.1** W1：lint:fix 失败 break 语义显式化
  - 涉及文件：`src/loop/self-heal/repair.ts`
  - ✅ 2026-08-11 完成：`if (!fix.ok)` 分支补注释 + log「剩余 type 错误已跳过（环境问题），转人工」（行为不变，仍 break）

- [x] **T1.2** W2：全局正则常量去 `g` 标志
  - 涉及文件：`src/loop/self-heal/classifier.ts`
  - ✅ 2026-08-11 完成：`BIOME_RULE_ERROR_RE` / `BIOME_FORMAT_ERROR_RE` 去 `g` + W2 注释（使用处 new RegExp(source,'g') 行为等价）

- [x] **T1.3** S1：self-heal 文案 i18n
  - 涉及文件：`src/i18n/zh.ts`、`src/i18n/en.ts`、`src/cli/slash/self-heal.ts`
  - ✅ 2026-08-11 完成：新增 `selfHeal` 分组（阶段 6 + 动作 3 + 报告 15 键）；`selfHealPhaseLabel`/`actionLabel`/`formatSelfHealReport` 走 `t()`/`fmt()`；`--lang en` 全英文；en.test.ts 键一致性通过

- [x] **T1.4** S3：缓存过期机制注释
  - 涉及文件：`src/cli/common.ts`
  - ✅ 2026-08-11 完成：`resolveApiKeyCached` JSDoc 补「缓存永不过期，仅适用 CLI 一次性进程；长驻进程应 clearApiKeyCache 或直接 resolveApiKey」

- [x] **T1.5** S2：存量解析测试迁移到 platform-samples
  - 涉及文件：`tests/fixtures/platform-samples.ts`、`tests/agents/qa.test.ts`
  - ✅ 2026-08-11 完成：新增 `VITEST_FAIL_MIXED_POSIX`；qa.test.ts 删除内联 `PASS_OUTPUT`/`FAIL_OUTPUT` 改用样本库（22 用例语义不变、用例数不减）

### V3.3-M2：回归与发布（P0，约 1.5h）

- [x] **T2.1** 回归
  - ✅ 2026-08-11 完成：`npm run verify` 88 文件 / 1014 用例全绿 + `npm audit` 0 漏洞

- [x] **T2.2** 文档同步
  - 涉及文件：`CHANGELOG.md`、`ARCHITECTURE.md`、`TASKS.md`、`AGENTS.md`
  - ✅ 2026-08-11 完成：CHANGELOG [3.3.0] 条目、ARCHITECTURE 版本头 v3.3 + 能力行 + 配套文档、TASKS 总览/里程碑/本区块、AGENTS.md 版本头 v3.3

- [x] **T2.3** 手工测试报告 07.6
  - 涉及文件：`docs/07.6-手工测试报告-v3.3.md`（新增）
  - ✅ 2026-08-11 完成：5 项修复 + 10 回归抽查；实测 `LUMEN_LOCALE=en` 全英文；修复 config.test.ts 环境变量敏感假失败

- [x] **T2.4** 发布动作
  - 涉及文件：`package.json` / `package-lock.json` / `src/version.ts` / `tests/smoke.test.ts`（版本号联动）
  - ✅ 2026-08-11 完成：npm version 3.3.0 → verify 88/1014 全绿 → npm whoami（mmclqx）→ npm publish（latest=3.3.0）→ git tag v3.3.0

---

### V3.4-M1：审查建议闭环（P0，约 1.5h）

> 背景：v3.3 C 审查唯一完善建议 S-C1（collectKeys 深度限制）+ v3.3 自我审查 I1/I2/I3（feedback 数据层 i18n / tsc 正则残留 gm / en 字符集校验）四项闭环，延续「0 遗留」标准。4.0 决策继续延后。

- [x] **T1.1** S-C1：collectKeys 加 maxDepth 参数
  - 涉及文件：`tests/i18n/en.test.ts`
  - ✅ 2026-08-12 完成：`collectKeys(obj, prefix, depth, maxDepth=5)` 超限抛清晰错误（含 maxDepth 值与路径）；2 层正常 + 6 层超限负面测试

- [x] **T1.2** I2：TSC 正则去 `gm` + 全项目 `/[gimy]` 复核
  - 涉及文件：`src/loop/self-heal/classifier.ts`、`src/tools/edit.ts`、`src/tools/read.ts`、`src/model/tokenizer.ts`、`src/planner/deps.ts`
  - ✅ 2026-08-12 完成：`TSC_ERROR_RE`/`TSC_ERROR_PRETTY_RE` 去 gm（使用处 new RegExp 显式带）；同步清理 `ANSI_RE`/`SECRET_PATTERN`/`CJK_RE`/`FILE_REF_RE`/mapOffset 内联 `\r\n`——全项目无带 g 标志常量残留（`/i` 保留）

- [x] **T1.3** I3：en.test.ts 字符集校验
  - 涉及文件：`tests/i18n/en.test.ts`
  - ✅ 2026-08-12 完成：非空英文断言增加「不含 CJK（\u4e00-\u9fff）」；负面测试（含中文 mock 字典断言失败）

- [x] **T1.4** I1：feedback 数据层 i18n
  - 涉及文件：`src/loop/self-heal/snapshot-guard.ts`、`src/loop/self-heal/model.ts`、`src/i18n/zh.ts`、`src/i18n/en.ts`
  - ✅ 2026-08-12 完成：`suggestionFor` 5 处 + snapshot-guard 3 处硬编码中文 → `selfHeal.feedback*` 键组（8 键），en 下拒绝/写盘失败/回滚路径全英文

### V3.4-M3：VS Code 崩溃防护（P1，约 2h）

> 背景：2026-08-11 深夜 VS Code 再次闪退（12 转储 / 511MB / 83 进程），根因是 argv.json 写错位置**且字段名写错**（单数 `disable-extension`）导致 5 个 AI 扩展从未禁用 + 14 窗口×全套扩展组合爆炸（踩坑记录 §五/§六）。将排查 SOP 固化为 `concertoai doctor --vscode` 健康检查。

- [x] **T3.1** VS Code 进程数检测
  - 涉及文件：`src/cli/vscode-health.ts`（新增）、`src/cli/doctor.ts`（接入）
  - ✅ 2026-08-12 完成：Windows `tasklist` / POSIX `ps` 解析 + 阈值分级（>60 ❌ / >40 ⚠️ / ≤40 ✅）；命令失败/超时降级「无法检测」不崩溃

- [x] **T3.2** 崩溃转储堆积检测
  - 涉及文件：`src/cli/vscode-health.ts`（新增）
  - ✅ 2026-08-12 完成：三平台 Crashpad 路径 + `*.dmp` 数量/体积统计（>5 或 >100MB ❌，1~5 ⚠️）+ 平台清理命令输出

- [x] **T3.3** AI 扩展数量与 argv.json 核对
  - 涉及文件：`src/cli/vscode-health.ts`（新增）
  - ✅ 2026-08-12 完成：`code --list-extensions` 解析对照已知 AI 清单（>3 告警）+ 已装未禁用核对；argv.json 字段名（复数 `disable-extensions`）/ 值格式（数组或 true）/ 扩展 ID 引号三项校验 + Windows 无效位置检测（踩坑记录 §六）

- [x] **T3.4** i18n + 测试 + CLI 接线
  - 涉及文件：`src/i18n/zh.ts`、`src/i18n/en.ts`、`src/cli/index.ts`、`tests/cli/vscode-health.test.ts`
  - ✅ 2026-08-12 完成：doctor.vscode 键组 zh/en 同构 28 键（en 全英文过 CJK 断言）；`doctor --vscode` 开关接线；28 个新测试（含集成回归）

### V3.4-M2：回归与发布（P0，约 1.5h）

- [x] **T2.1** 回归
  - ✅ 2026-08-12 完成：`npm run verify` 89 文件 / 1044 用例全绿 + `npm audit` 0 漏洞

- [x] **T2.2** 文档同步
  - 涉及文件：`CHANGELOG.md`、`ARCHITECTURE.md`、`TASKS.md`、`AGENTS.md`
  - ✅ 2026-08-12 完成：CHANGELOG [3.4.0] 条目、ARCHITECTURE 版本头 v3.4 + 能力行 + doctor/vscode-health 目录树 + D51/D52、AGENTS.md 版本头 v3.4 + v3.4 完成条目

- [x] **T2.3** 手工测试报告 07.7 + 自我审查报告
  - 涉及文件：`docs/07.7-手工测试报告-v3.4.md`（新增）、`docs/08-审查记录/REVIEW-v3.4-self-review-2026-08-12.md`（新增）
  - ✅ 2026-08-12 完成：07.7 报告（4 修复 + doctor --vscode 10 用例 + 7 回归抽查）；自我审查独立完成（发现 M1/M3 执行日志遗漏 + 3 个实现期问题已修复）

- [x] **T2.4** 发布动作
  - 涉及文件：`package.json` / `package-lock.json` / `src/version.ts` / `tests/smoke.test.ts`（版本号联动）+ 段标记样本 + README
  - ✅ 2026-08-12 完成：npm version 3.4.0 → verify 89/1044 全绿 → npm whoami（mmclqx）→ npm publish（latest=3.4.0）→ git tag v3.4.0

---

## V4.0-M1：审查能修了——/review --fix（P0，约 5h）✅ 已完成

> 用户故事：我运行 /review，ConcertoAI 告诉我 15 个建议。现在它批量审批一次，修好能自动修的，复杂的一起展示，修完自动跑 verify，修坏自动回滚。全程只敲一个「y」。
> 复用：self-heal snapshot-guard 状态机（快照→写盘→verify→commit/rollback，ADR-030）。
> 提交：`b184ed3` · verify 92 文件 / 1080 用例全绿

- [x] **T1.1** 一键修复入口
  - 涉及文件：`src/cli/slash/review.ts`（--fix 解析 + 提示）、`src/reviewer/engine.ts`（autoFix 委托 + 无问题短路）、`src/ui/App.tsx`（--fix 接线 + 进度推送）
  - ✅ 2026-08-12 完成：`/review --fix` 解析（auto/files/pr × --fix 组合）+ 审查完成后自动进入修复模式；无问题短路不进入修复流程（engine.autoFix + runAutoFix 双短路）；进度条「正在修复第 x/y 个问题…」渐进推送聊天消息（onProgress 接线）

- [x] **T1.2** 智能分批 + 批量审批
  - 涉及文件：`src/reviewer/autofix.ts`（新增，categorizeIssue A/B 分批）、`tests/reviewer/autofix.test.ts`（新增）
  - ✅ 2026-08-12 完成：A 类 = 🟢 suggestion + 可定位文件（尝试模型补丁，一次批量审批 diff 摘要）；B 类 = 🔴 critical / 🟡 medium / 无文件（聚合展示需人工判断，不自动修——安全阀门 fail-closed）

- [x] **T1.3** 修复执行引擎
  - 涉及文件：`src/reviewer/autofix.ts`（applyOneFix 快照→写盘→verify→commit/rollback）、`src/ui/App.tsx`（增量 verify：lint + typecheck 段）
  - ✅ 2026-08-12 完成：每个修复快照登记（SnapshotManager + 随机 taskId 防同毫秒冲突）→ 写盘 → 增量 verify（lint+type 段，跳过 build/test）→ 通过 commit / 失败自动 rollback；快照登记失败降级跳过回滚保护（与 self-heal 语义一致）

- [x] **T1.4** 修复报告
  - 涉及文件：`src/reviewer/types.ts`（fixResult 字段）、`src/reviewer/engine.ts`（formatReport 修复结果区块 + compactDiff 摘要）、`src/ui/ReviewReport.tsx`（UI 区块）、`tests/ui/review-report.test.tsx`（新增）
  - ✅ 2026-08-12 完成：报告底部「修复结果」区块——✅ 已修复 x / ⚠ 需人工 y / ❌ 自动回滚 z；每条带 diff 摘要（≤8 行截断）与失败原因；formatReport 文本 + ReviewReportView UI 双渲染，ink-testing-library UI 用例 2 个

- [x] **T1.5** 安全阀门
  - 涉及文件：`src/reviewer/autofix.ts`（批量审批 fail-closed + 回滚兜底）
  - ✅ 2026-08-12 完成：审批拒绝 → 全部 manual 不写盘（fail-closed）；verify 失败 → 自动 rollback 恢复原文件；拒绝后不自动重试；补丁生成失败（模型非法 JSON / search 不唯一 / 文件不存在）→ 降级 manual 不中断整体流程

- [x] **T1.6** i18n + 测试 + v3.4 遗留收尾
  - 涉及文件：`src/i18n/zh.ts`、`src/i18n/en.ts`（reviewer.autofix* 键组 + selfHeal.log* 日志语言化）、`src/loop/self-heal/repair.ts`（I4 遗留日志 i18n）、`tests/planner/deps.test.ts`（FILE_REF_RE lastIndex 回归）
  - ✅ 2026-08-12 完成：zh/en 键同构（collectKeys + CJK 断言通过）；repair.ts 硬编码中文日志 → `selfHeal.log*` 键组；FILE_REF_RE 跨 step lastIndex 回归测试；新增 36 用例（autofix 29 + UI 2 + engine 0 + deps 1 + 现有改造），verify 92 文件 / 1080 用例全绿

---

## V4.0-M2：流程能记住了——concertoai workflow（P0，约 6.5h）✅ 已完成

> 用户故事：每次发版手动跑 lint → test → build → changelog → publish。现在定义 release.yml 后敲 `concertoai workflow run release`，ConcertoAI 知道依赖顺序、审批节点、失败自动回滚。
> 复用：scheduler（DAG 拓扑/并行/重试）+ SnapshotManager（事务回滚）+ onProgress（进度推送）+ PlanConfirm（审批节点）——禁止另起炉灶（§3.4）。
> 提交：本次 · verify 98 文件 / 1127 用例全绿

- [x] **T2.1** 4 个开箱即用的工作流模板
  - 涉及文件：`src/workflow/templates.ts`（新增）、`src/workflow/types.ts`（新增）
  - ✅ 2026-08-12 完成：4 内置模板（init-ts / upgrade-deps / release / precommit）以 TS 常量定义（`workflow export` 序列化为 YAML）；release 含审批节点示例（publish 前 require: approval + files 快照跟踪）；`getWorkflowTemplate` 深拷贝防污染注册表；模板 roundtrip 可解析

- [x] **T2.2** 自然语言生成工作流
  - 涉及文件：`src/workflow/nl-generator.ts`（新增）、`src/workflow/parser.ts`（新增）
  - ✅ 2026-08-12 完成：`workflow create "<描述>"` 调模型生成 YAML → ```yaml 围栏剥离 → parseWorkflowYaml（zod 校验：缺失字段/非法名/未知键/缩进）→ 展示确认；非法 YAML → 降级提示「AI 生成失败，请手动编辑 YAML 或重试」；未配置模型直接报错不调模型

- [x] **T2.3** 工作流执行引擎
  - 涉及文件：`src/workflow/executor.ts`（新增，复用 TaskScheduler + SnapshotManager）
  - ✅ 2026-08-12 完成：DAG 拓扑排序（test 依赖 build 串行、无依赖并行并发 >1）；审批节点 require:approval 暂停等待（拒绝 fail-closed 视为失败）；失败恢复 UX R/S/F/A（retry 不重跑已完成 / skip 下游剔除依赖继续 / abort 整体快照回滚）；onProgress 进度推送；整体回滚边界（任一步失败且放弃 → 全部回滚，全部完成含跳过 → commit）

- [x] **T2.4** 步骤智能命名 + 自动依赖推断
  - 涉及文件：`src/workflow/parser.ts`（inferDependencies）、`src/cli/workflow.ts`（confirmInferredDependencies）
  - ✅ 2026-08-12 完成：命令语义启发式（test→build / publish→build / build→lint / lint→typecheck，每步最高优先级一条）；推断结果提示用户确认（y/N），非 TTY/拒绝保持原配置不静默写入；init/create 链路接入

- [x] **T2.5** 工作流分享
  - 涉及文件：`src/cli/workflow.ts`（export/import）
  - ✅ 2026-08-12 完成：`workflow export <name>` 输出 YAML（可重定向）；`workflow import <file>` 解析校验 → 注册到 `.concertoai/workflows/<name>.yml`（可提交 Git 团队共享）；roundtrip 等价 + 非法 YAML 报错带行号

- [x] **T2.6** CLI + /workflow + i18n + 测试
  - 涉及文件：`src/cli/workflow.ts`（新增）、`src/cli/slash/workflow.ts`（新增）、`src/cli/index.ts`、`src/ui/App.tsx`、`src/i18n/zh.ts`、`src/i18n/en.ts`、`tests/workflow/*.test.ts`、`tests/cli/workflow.test.ts`、`tests/cli/slash-workflow.test.ts`
  - ✅ 2026-08-12 完成：`concertoai workflow list/init/run/export/import/create` 全部可用（run 走 DAG 引擎 + 进度 `▎ 正在执行 step x/y` + 失败恢复交互）；`/workflow` chat 内可用（进度推送消息 + 审批走统一 requestApproval 弹窗 + SnapshotManager 快照）；zh/en `workflow.*` 键组同构（collectKeys + CJK 断言通过）；新增 47 用例（workflow 4 文件 36 + cli 2 文件 11），verify 98 文件 / 1127 用例全绿

---

## V4.0-M3：模型能换了——多 Provider 切换（P0，约 5.5h）✅ 已完成

> 用户故事：想试 OpenAI 的模型，以前只能 DeepSeek。现在 config 加一行或临时 `--provider` 立刻切换，切换前状态条告知成本对比；第一次用 `provider auth` 输 Key 安全存储；Ollama 本地模型自动探测。
> 复用：accounts/ 存储体系（Key 0600）、core/model-switcher（Ollama 复用）、model/client（重构为 Provider 接口）。
> 提交：`968a373` · verify 103 文件 / 1187 用例全绿

- [x] **T3.1** 一键切换模型
  - 涉及文件：`src/cli/index.ts`（--provider）、`src/cli/provider.ts`（新增）、`src/model/registry.ts`（新增 ProviderRegistry）、`src/model/router.ts`（新增 ProviderRouter）
  - ✅ 2026-08-12 完成：`--provider openai` 临时切换（本次进程生效）+ `config set provider` 持久化（写 defaultProvider）+ `provider list` 状态标记（🟢/🔴/🟡）+ `-m` 兼容（映射 defaultProvider.model）

- [x] **T3.2** 智能模型推荐
  - 涉及文件：`src/cli/doctor.ts`（模型推荐区块）、`src/model/recommend.ts`（detectComplexity + recommendProvider）
  - ✅ 2026-08-12 完成：项目复杂度检测（文件/依赖启发式）× 预算 × 本地 Ollama 探测 → 推荐 Provider+模型组合 + 月成本预估（日均 20 次对话）

- [x] **T3.2a** 实时成本提示
  - 涉及文件：`src/model/cost.ts`（compareCost/estimateMonthlyCost）、`src/ui/StatusBar.tsx`
  - ✅ 2026-08-12 完成：切换时状态条成本对比（倍率）+ 会话结束实际消费 vs 备选 Provider 估算；OpenAI 定价表独立

- [x] **T3.2b** Provider 认证流程
  - 涉及文件：`src/cli/provider.ts`（auth <name> / --verify）、`src/store/accounts.ts`（复用 0600 存储）
  - ✅ 2026-08-12 完成：交互输入 Key（不回显）→ healthCheck 验证 → 保存 accounts/<name>/config.json 0600；`--verify` 仅验证不保存；Key 不落日志/会话/审计

- [x] **T3.3** Provider 实现（DeepSeek/OpenAI/Ollama）
  - 涉及文件：`src/model/provider.ts`（接口四能力）、`src/model/providers/{deepseek,openai,ollama}.ts`（新增）
  - ✅ 2026-08-12 完成：Provider 接口 chat/tokenize/cost/healthCheck；DeepSeek 默认 + OpenAI 兼容协议（baseUrl 可配）+ Ollama（/api/tags 探测 + /v1 兼容端点 + 成本 0）

- [x] **T3.4** 无感 fallback
  - 涉及文件：`src/model/router.ts`（fallback ≤1 次）、`src/ui/StatusBar.tsx`（提示）
  - ✅ 2026-08-12 完成：主 Provider 故障 → 自动切备选（config 或默认）+ 状态条通知；用户可手动切回

- [x] **T3.5** config v3→v4 自动迁移 + CLI + i18n + 测试
  - 涉及文件：`src/store/migration.ts`（实现）、`src/store/config.ts`（V4Config schema + loadConfig 迁移）、`src/cli/doctor.ts`（迁移完整性四检测）、`src/cli/config.ts`（config set provider / restore）
  - ✅ 2026-08-12 完成：字段映射（defaultModel→providers.deepseek.model、ollamaModel+ollamaBaseUrl→providers.ollama）+ 备份 config.v3.bak + `_migrated` 幂等 + 原子写（临时文件 rename EXDEV 回退）+ doctor 四检测 + `config restore` 回滚；zh/en `provider.*`/`migration.*` 键组同构；M3 累计新增用例 ≥ 14

---

## V4.0-M4：生态能扩展了——插件市场（P1，约 5h）✅ 已完成

> 用户故事：团队有人写了「自动生成 API 文档」插件发布到市场。我 `concertoai plugin browse` 分类浏览（4.7 分 / 1.2k 下载），或 `plugin recommend` 自动推荐（检测到 Express+TypeORM → api-docs + migration-helper）。`plugin install api-docs` 输入 y 确认权限安装完成，输入 /api-docs 即用。
> 复用：market/ registry + installer（sha256/版本比较）、审批流（权限审批）、audit.ts（权限审计）；进程内 + 权限拦截（子进程隔离延后 v4.1，§3.2/§3.6）。
> 提交：本次 · verify 108 文件 / 1277 用例全绿（M4 新增 83 用例 ≥ 16 验收门）

- [x] **T4.1** 插件安装/搜索/列表/移除
  - 涉及文件：`src/plugin/installer.ts`（新增）、`src/plugin/loader.ts`（新增）、`src/cli/plugin.ts`（新增）
  - ✅ 2026-08-12 完成：install 全流程（注册表匹配 → 下载/builtin 直装 → sha256 校验 → 权限清单确认 fail-closed → 落盘 plugin.json + ESM 入口）+ search 模糊搜索（名称/描述/作者/分类，按下载量降序）+ list（已安装字典序）+ remove（删除安装目录）；内置插件（sha256='builtin'）从 builtin.ts 直装不下载；包 name 与注册表条目一致性校验；已安装最新版 ALREADY_INSTALLED 跳过重复下载

- [x] **T4.1a** 插件发现
  - 涉及文件：`src/cli/plugin.ts`（browse/recommend/popular）、`src/market/registry.ts`（分类/下载量/评分字段）
  - ✅ 2026-08-12 完成：browse 按分类（tool/workflow/agent）含下载量+评分；recommend 项目特征启发式（Express 路由 / TODO 标记 / package.json / git 仓库 → api-docs / todo-tracker / release-helper / git-status）；popular Top 10（下载量降序）

- [x] **T4.2** 权限一目了然
  - 涉及文件：`src/plugin/permissions.ts`（新增六类权限 + PermissionEnforcer）、`src/plugin/manager.ts`（新增生命周期）、`src/observable/audit.ts`（复用）
  - ✅ 2026-08-12 完成：六类权限（read/write/network/shell/knowledge/mcp）+ 彩色图标安装清单；运行时两层校验（调用门槛粗粒度声明检查 fail-closed + `ctx.guard` 白名单细粒度 network allowedDomains / shell allowlist / mcp servers）；shell 权限 guard 通过后仍走宿主审批流（approvalCtx 闭包捕获 mount 注入，插件不可绕过）；权限拒绝写审计日志（plugin-permission-denied）；无 detail 退化声明检查不误杀（D57）

- [x] **T4.3** 插件市场 registry 扩展
  - 涉及文件：`src/market/types.ts`（plugins[] + PluginRegistryItem + BUILTIN_PLUGIN_ITEMS）、`src/market/registry.ts`（pluginItemSchema + find/list/searchPluginItems）、`src/market/installer.ts`（installByType 分派）
  - ✅ 2026-08-12 完成：MarketRegistry 增加 plugins[]（type 判别联合，旧 skills[]/agents[] schema 不变零破坏回归）；内置 4 示例插件条目（git-status/api-docs/todo-tracker/release-helper，sha256='builtin'）；installByType 按 type 分派（plugin→PluginInstaller / agent→AgentInstaller / skill→installSkillFromRegistry 抽取 src/skill/installer.ts 单一来源，ADR-036 / D56）

- [x] **T4.4** 插件规范 plugin.json + 加载器
  - 涉及文件：`src/plugin/types.ts`（新增 Plugin/PluginContext/pluginJsonSchema）、`src/plugin/loader.ts`（新增双路径扫描 + ESM 强制）
  - ✅ 2026-08-12 完成：plugin.json 解析 + zod schema 校验（entry 必填、strict 未知字段拒绝、permissions 默认 []）；全局 `~/.concertoai/plugins/` + 项目 `.concertoai/plugins/` 双路径扫描（同名项目级覆盖全局级）；ESM 强制（.mjs 或 .js+同目录 package.json type=module，非 ESM 拒绝并明确报错）；目录名与 name 一致性校验；entry 缺失拒绝

- [x] **T4.5** CLI + /plugin + i18n + 测试
  - 涉及文件：`src/cli/plugin.ts`（命令族接线）、`src/cli/slash/plugin.ts`（新增 /plugin）、`src/cli/index.ts`（注册）、`src/i18n/zh.ts` / `en.ts`（plugin.* 键组）、`tests/plugin/*.test.ts` + `tests/cli/plugin.test.ts`
  - ✅ 2026-08-12 完成：`concertoai plugin install/search/list/remove/browse/recommend/popular` 全部可用；`/plugin` chat 内可用（list/install/remove）；zh/en `plugin.*` 键组同构（collectKeys + CJK 断言通过）；makePermissionConfirm TTY 交互 + --yes 自动通过，非 TTY 拒绝 fail-closed；集成测试覆盖 install 全链路（下载→sha256→权限→确认→落盘）；M4 新增 83 用例（permissions 20 + loader 12 + installer 23 + runtime 6 + cli 22），verify 108 文件 / 1277 用例全绿

---

## V4.0-M5：多 Agent 能并行了——team --parallel（P2，约 3h）✅ 已完成

> 用户故事：我让 ConcertoAI「同时修复登录模块的 bug 和重构用户模块的类型定义」。以前它得一个接一个做。现在它并行处理——两个 Agent 同时工作，互不干扰。做完后自动汇总结果给我看。如果有两个 Agent 改了同一个文件，它会提示冲突让我决定。
> 复用：scheduler 拓扑分层 + detectFileConflicts + SnapshotManager 事务回滚 + runTeamLoop 小闭环（禁止另起炉灶）。
> 提交：本次 · verify 109 文件 / 1299 用例全绿（M5 新增 22 用例 ≥ 10 验收门）

- [x] **T5.1** 自然触发并行
  - 涉及文件：`src/orchestrator/parallel.ts`（新增 detectParallelIntent / buildParallelGroups / isParallelizable）、`src/cli/team.ts`（并行分支）、`src/cli/index.ts`（--parallel 选项）
  - ✅ 2026-08-13 完成：自然语言并行意图识别（同时/并行/分别/各自/并发/多线程强关键词 → 自动进入并行分支）；显式 `--parallel` 开关；拆解任务按依赖分层（复用 topologicalSort，wave 分层同 scheduler 语义）；纯串行链 → 降级串行 + 提示「无法拆解为可并行任务，已按顺序执行」

- [x] **T5.2** 结果自动汇总 + 文件冲突提示
  - 涉及文件：`src/orchestrator/parallel.ts`（detectGroupConflicts / buildParallelSummary / runParallelTeams）
  - ✅ 2026-08-13 完成：并行执行后自动汇总「✅ N 个任务全部完成」；组内文件冲突检测（复用 detectFileConflicts）+ 冲突组整组串行化（安全写盘，避免并行写同一文件竞态）+ 汇总报告提示「⚠️ A 和 B 都修改了 src/utils.ts，请检查保留哪个版本」；conflictMode='abort' 可选（报告冲突不执行）

- [x] **T5.3** 审批节点 + 上下文隔离 + i18n + 测试
  - 涉及文件：`src/cli/team.ts`（每任务独立快照 begin/rollback/commit + onProgress taskId）、`src/i18n/zh.ts` / `en.ts`（team.parallel 键组）、`tests/cli/team-parallel.test.ts`（新增 22 用例）
  - ✅ 2026-08-13 完成：审批 fail-closed（拆解确认在并行分支前，拒绝不执行任何 Agent）；每任务独立 AgentContext/taskId（artifacts 隔离，测试断言峰值并发=2）；每任务独立 SnapshotManager 事务（成功 commit / 失败 onRollback 回滚）；zh/en `team.parallel` 键组同构（collectKeys + CJK 断言通过）；M5 新增 22 用例（意图识别 2 + 分层 5 + 冲突 3 + 并行执行 6 + 集成 5 + 文案 1），verify 109 文件 / 1299 用例全绿

---

## V4.0-M6：IDE 能诊断——LSP 三来源诊断（P2，约 2.5h）✅ 已完成

> 用户故事：我在 VS Code 里打开项目，保存一个 .ts 文件，Problems 面板立刻出现 Biome 的警告、tsc 的类型错误，还有 ConcertoAI 的「未使用 import / 显式 any / console.log」建议。点一下「🔧 用 ConcertoAI 修复」，文件自动修好，诊断消失。
> 复用：self-heal classifier.parseLintErrors（平台样本已覆盖）+ biomeFixEdits（临时副本，不直接改用户文件）+ snapshot 无关（本版只产出 diff，不落盘）。
> 提交：本次 · verify 112 文件 / 1334 用例全绿（M6 新增 35 用例 ≥ 8 验收门）

- [x] **T6.1** 保存即诊断
  - 涉及文件：`src/lsp/server.ts`（新增 LspServer 主循环）、`src/lsp/protocol.ts`（新增 LSP 3.17 最小协议子集）、`src/lsp/diagnostics.ts`（新增三来源诊断聚合）、`src/lsp/framing.ts`（新增 Content-Length 帧编解码）、`src/lsp/index.ts`（barrel）
  - ✅ 2026-08-13 完成：`concertoai lsp --stdio` 启动 LSP 服务器（initialize 能力声明 textDocumentSync:1 + codeActionProvider + serverInfo）；didOpen/didChange/didSave → 三来源诊断推送（biome lint → Warning / tsc type → Error / self-heal 静态规则 → Information）→ publishDiagnostics；跨平台 stdio（CRLF/LF 帧变体 + Windows 盘符 URI 转换，平台样本双覆盖）；同 uri 诊断任务合并（进行中标记 pending，避免高频 didChange 排队子进程）；异步诊断不阻塞帧主循环

- [x] **T6.2** 一键修复入口
  - 涉及文件：`src/lsp/server.ts`（textDocument/codeAction 处理）、`src/lsp/diagnostics.ts`（biomeFixEdits 临时副本 diff + selfHealCodeActions 行删除）
  - ✅ 2026-08-13 完成：lint 诊断 → CodeAction「🔧 用 ConcertoAI 修复」（biome check --write 临时副本 → 整文件替换 edit，服务端不直接改用户文件）；self-heal R1/R3 →「移除未使用的 import」/「移除 console.log 调试语句」行删除 edit；R2（显式 any）不可自动修复不提供 CodeAction；客户端应用 edit 后 didChange 触发重新诊断 → 已修复诊断消失（闭环测试覆盖）

- [x] **T6.3** CLI + 跨平台 stdio + i18n + 测试
  - 涉及文件：`src/cli/lsp.ts`（新增 lsp 命令接线）、`src/cli/index.ts`（注册 lsp 命令 + --stdio 必需校验）、`src/i18n/zh.ts` / `en.ts`（cli.lsp 键组）、`tests/lsp/*.test.ts`（新增 framing 7 + diagnostics 20 + server 8 = 35 用例）
  - ✅ 2026-08-13 完成：`concertoai lsp --stdio` 命令可用（缺 --stdio 报错 exit 1）；zh/en `cli.lsp` 键组同构（collectKeys + CJK 断言通过）；M6 新增 35 用例（协议/帧 7 + 诊断纯函数 20 + 服务器集成 8），verify 112 文件 / 1334 用例全绿

---

## V4.0-M7：TypeScript 7 评估（P2，约 1.5h）✅ 已完成

> 用户故事：TS7（原生编译器）发布在即，要不要迁？——先调研，再决策，不盲迁。
> 提交：本次 · 无代码变更（纯调研 + 决策落盘，verify 112 文件 / 1334 用例保持全绿）

- [x] **T7.1** TS7 调研 → go/no-go 决策门
  - 涉及文件：`docs/10-技术评估/ts7-evaluation.md`（新增 — 调研报告）
  - ✅ 2026-08-14 完成：调研覆盖四维度——① 原生 type stripping（Node 22.6+/23.6+/24；本项目发布物是编译后 JS 不受影响）② erasableSyntaxOnly（实证扫描：**1 enum `LspSeverity` + 11 参数属性 = 12 处不可擦除语法**）③ 工具链兼容（tsup/vitest 走 esbuild 不依赖 tsc 产物；biome 自研 parser；TS7 适配声明缺失）④ Node 运行时要求（本项目运行时不需要 type stripping）。**决策门：NO-GO**——收益趋近 0（build 71ms / typecheck 秒级，构建不依赖 tsc 产物）+ 12 处改造成本 + 生态风险未验证

- [x] **T7.2** 决策落盘
  - 涉及文件：`docs/06-会议与决策记录/DECISIONS.md`（修改 — ADR-037）、`docs/02-架构设计/ARCHITECTURE.md`（修改 — 决策表 D60）
  - ✅ 2026-08-14 完成：ADR-037「TS7 评估 NO-GO——锁定 TS 5.9，v4.1 再评估」落盘（上下文/选项/结论/理由四段式）；ARCHITECTURE 决策表 D60 同步（含渐进准备约束：新代码避免 enum/参数属性/namespace，`LspSeverity` 记入 v4.1 迁移清单）；v4.1 再评估三触发条件写入调研报告 §5（TS7 正式版+工具链适配 / 性能瓶颈 / Node ≥22.6 用户占比）

---

## V4.0-M8：回归与发布（P0，约 2.5h）✅ 已完成

> 用户故事：v4.0 从「能做什么」到「正式交付」——回归、文档、测试报告、发布。
> 提交：本次 · verify 112 文件 / 1334 用例全绿（≥1120/≥95 门）· v4.0.0 已发布 npm + tag

- [x] **T8.1** 全量回归
  - 涉及文件：无（验证动作）
  - ✅ 2026-08-14 完成：`npm run verify` 全绿（build 94ms / lint / typecheck / test 112 文件 / 1334 用例，≥1120/≥95 门）；`npm audit --omit=dev` 0 漏洞；CI 三平台矩阵（ubuntu/windows/macos + node 22）配置核对；v3.4 遗留收尾（I4 + FILE_REF_RE）M1 T1.6 已覆盖

- [x] **T8.2** 文档同步
  - 涉及文件：`CHANGELOG.md`（[4.0.0] 条目：Breaking 7 项落地 + Added M1~M7 汇总 + 无 [Unreleased] 残留）、`docs/02-架构设计/ARCHITECTURE.md`（版本头 v4.0 + §1 v4.0 已完成 + 决策表 D60）、`docs/05-用户与开发指南/`（user-guide v4.0 命令 + 新增 migration-guide-v4.md / plugin-dev-guide.md / workflow-syntax.md）、`README.md`（状态行 v4.0 已发布 + 功能摘要）、`AGENTS.md`（版本头 v4.0.0 + 当前开发阶段 v4.0 已完成 + v4.1 规划）、`TASKS.md`（看板）
  - ✅ 2026-08-14 完成：CHANGELOG Breaking Changes 7 项（≥6 门）全部落地确认 + Added M1~M7 汇总 + [Unreleased] 清零；迁移指南（含升级/回滚/一键降级）齐备；插件开发指南（plugin.json/六类权限/ESM 入口/内置示例）齐备；工作流语法参考（YAML 字段/命令族/执行语义/模板）齐备；用户手册补 v4.0 命令参考；ARCHITECTURE 全景图/目录树/决策表三处同步；README/AGENTS 版本号联动

- [x] **T8.2a** 性能基准对比
  - 涉及文件：`docs/07.8-手工测试报告-v4.0.md`（性能对比区块）
  - ✅ 2026-08-14 完成：冷启动 `--version` v3.2 基线 164ms vs v4.0 139ms（未退化，启动期缓存 ADR-029 生效）；dist 体积 1342KB → 2091KB（+56% 功能面扩展但冷启动未随体积退化）；build 耗时 ~71ms（v3.1）→ 94ms（同量级 esbuild 链路）；首响应由流式渲染主导；数据写入 07.8 二、性能基准对比

- [x] **T8.3** 手工测试报告 07.8 + 自我审查报告
  - 涉及文件：`docs/07.8-手工测试报告-v4.0.md`（新增）、`docs/08-审查记录/REVIEW-v4.0-self-review-2026-08-14.md`（新增）
  - ✅ 2026-08-14 完成：07.8 报告含测试日期/环境/通过失败项/已知问题（参考 07.7 格式）；用户验收场景全部通过（M1~M7 各里程碑 61 用例 + 性能 3 + 回归 8 = 72 项，0 失败）；自我审查独立完成（重点：插件权限模型完备性 / Provider 切换行为差异 / 工作流事务回滚边界 / 市场 schema 向后兼容 / 破坏性变更清单完整性——5 重点全部通过，0 阻断）

- [x] **T8.4** 发布动作
  - 涉及文件：`package.json` / `package-lock.json` / `src/version.ts` / `tests/smoke.test.ts` / `README.md`（版本号联动 4.0.0，AGENTS.md 自查第 8 条）
  - ✅ 2026-08-14 完成：`npm whoami` 验证令牌；`npm version 4.0.0` 后版本号多文件联动一致（package.json + package-lock 顶部 2 处 + src/version.ts + tests/smoke.test.ts + README + AGENTS + self-heal 段标记 `@concertoai/cli@4.0.0`）；`npm run verify` 全绿（prepublishOnly 自动 verify）；`npm publish` 成功（latest=4.0.0）；`git tag v4.0.0` 已打并推送；全项目 `3.\d+.\d+` 搜索排除遗漏

---

*任务完成后请及时更新状态。*