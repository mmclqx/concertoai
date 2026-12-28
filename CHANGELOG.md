# 变更日志（Changelog）

## 维护约定

- 每个未发布变更先追加到 `## [Unreleased]`，发布时移动到对应版本小节；
- 条目按类型分组：`Added`（新增）/ `Changed`（变更）/ `Fixed`（修复）/ `Removed`（移除）；
- 版本号由 `npm version <patch|minor|major>` 管理（自动 bump + 同步 `src/index.ts` 的 VERSION + git tag）。

## [Unreleased]

### Changed

- **plain 审批卡的大 diff 折叠显示（`[v]` 展开）—— 可读性修改（v5.9 M2 T2.2，闸门 B1 / C1；改码 `7b65749`）**：
  审批框刚弹出的初始帧（`pendingInsight === null`）与 `plain` 模式 / 非 TTY / CI 等走 plain 渲染的路径，
  此前把整段 detail 塞进**一行**（text 内嵌 N 个换行）⇒ Ink 把它折成 850 行，把「批准 (y / Enter)」
  那一行顶出屏幕。现在：detail **≤ 12 行（`COLLAPSED_DIFF_LINES`）仍逐字节不变**（只有这一档承诺原貌）；
  超过则显示前 12 行 + 一行「… 还有 N 行未显示，按 v 查看完整 diff」，且 **plain 卡也认 `[v]`**
  （展开前 500 行 `MAX_FULL_DIFF_LINES`，超出再一行「diff 已截断（共 N 行，仅显示前 500 行）」）
  —— 这是「按 v 查看完整 diff」这句提示语第一次在 plain 卡上为真。
  **可读性修改：不改变审批语义，也不是 #11（审批框按键无响应）的修复**；rich 折叠卡不受影响（读数 17 行不变）。
  护栏：`tests/ui/approval-text.test.ts` 台阶自证（阈值−1 / 阈值 / 阈值+1 / 60 / 850）+ 否定面 +
  `fullDiff` 展开（60 / 600 / 2000）+ shell/model 同规则 + 双语（en 的 fold 行零 CJK）。

## [5.7.0] — 2026-12-26

> **本版 = v5.8「收口」轮**：用户可见行为变更 = **Ctrl+C 语义分三层**（M1）+ **风险规则文案 45 条迁入 i18n 词典**
> （M3；`LUMEN_LOCALE=en` 下审批卡不再半中半英）。`src/` 改动仅限 `src/cli/chat.tsx` /
> `src/ui/{App,PromptInput,SessionPicker}.tsx` / `src/model/client.ts`（M1）、`src/i18n/{zh,en}.ts` +
> `src/core/{risk-rules,approval-insight}.ts`（M3）、`src/version.ts`（`VERSION`）。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）**210 文件 / 3129 用例**同数全绿。
> 依赖审计：`npm audit` **0 漏洞**（本轮把 `ink` 的传递依赖 `es-toolkit` 经 `overrides` 收敛到 ≥1.53.1，
> 修 1 条 high：GHSA-mc5p-3gj7-h877）。

### Changed

- **Ctrl+C 的语义分三层（v5.8 M1，闸门 A 全选 A；改码 `58bf613` + 护栏与否定面 `76fc6b1`）**：
  - **审批框里按 Ctrl+C ⇒ 拒绝该操作（fail-closed），不再退出整个会话**。此前真机是「直接退出整个会话」：Ink 默认 `exitOnCtrlC: true` 会在 `emit('input')` **之前**把 `\x03` 截走 ⇒ `App.tsx` 的审批分支在真机上全是死代码；
  - **流式中按 Ctrl+C ⇒ 中断生成并保留已生成内容**（此前真机 = 直接退出、未走 abort）。连带修 `DeepSeekClient`：abort 监听原先在**拿到响应头**时就被摘除 ⇒ 流式半途按 Ctrl+C 打断不了 `reader.read()`（真 PTY 场景 B 实测过「按了 10s 屏上仍是思索中」）；
  - **空闲时按 Ctrl+C ⇒ 写交接单后退出，退出码 130**（此前是 0）；
  - **会话选择器（`chat -r` / `chat --resume`）里按 Ctrl+C ⇒ 取消**（与 Esc 同义）；取消路径不再甩 Node 堆栈（此前 = 未捕获拒绝 + 退出码 1），改为一行可读 + 退出码 0；
  - **`Esc` 空闲退出未动**（仍退出码 0，裁决只点了 Ctrl+C）。
  - 开发侧护栏：`tests/scripts/chat-ctrl-c-wiring.test.ts`（源码护栏 W1–W4，钉住「生产两处 `render()` 真的传了 `exitOnCtrlC: false`」——`ink-testing-library` 硬编码 `exitOnCtrlC: false` 与生产默认相反，单测绿不能当生产可达）+ `tests/ui/{app,prompt-input,session-picker}.test.tsx` 的否定面 + `tests/model/client.test.ts` 的「挂住的流」用例。真 PTY 三场景读数见 `docs/execution-log-20261219-0140.md` §二十二。

- **审批卡的风险规则文案跟随 locale（v5.8 M3，闸门 B = B1）**：`nature` / `why` / `suggestion` **45 条**
  （15 条规则 × 3 字段）从 `src/core/risk-rules.ts` 迁进 `src/i18n/{zh,en}.ts` 的 `riskRules` 组；
  消费处改按 `rule.id` 取（`riskRuleText(ruleId)`）⇒ `LUMEN_LOCALE=en` 下审批卡的「改动性质 / 风险点 /
  建议重点关注」不再半中半英（`zh` 侧逐字照抄原文）。**`category` 按 B1 裁决留在规则表**（中文稳定值，
  进 `reflections.jsonl` 的 `categories` ⇒ 盘上契约不变）。护栏：`tests/core/risk-rules-i18n.test.ts`
  （8 条：真链路双语护栏 + 字典契约 + B1 钉住）+ 3 个既有测试文件同源化（fixture 读词典，不抄产品词）。

- **依赖：`es-toolkit` 经 `overrides` 收敛到 ≥1.53.1（运行时依赖链 `dependencies` → `ink@7.1.1` → `es-toolkit`）**：
  修 `npm audit` 1 条 high（`es-toolkit` <1.53.1 的 `compat.template` 可把攻击者可控选项编译成可执行源码，
  GHSA-mc5p-3gj7-h877）；`ink@7.1.1` 声明的范围是 `^1.45.1` ⇒ 1.53.1+ 仍在范围内（实测解析到 **1.54.0 overridden**）。

## [5.6.3] — 2026-12-19

> **本版无用户可见行为改动**：`src/` 只改 `src/version.ts` 的 `VERSION` 常量；可执行内容全在
> **开发侧 / CI 侧**（`.github/workflows/macos-rerun.yml` + `scripts/macos-rerun.mjs` +
> `scripts/lib/macos-rerun.mjs` + 38 条用例）——这些**不进 npm 包**（`package.json` 的 `files` 只有
> `dist` / `LICENSES` / `THIRD_PARTY_NOTICES.md`）。三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` /
> `LUMEN_LOCALE=en`）**207 文件 / 3084 用例**同数全绿（**2026-12-19 三跑实测**）。

### Changed

- **CI：macOS job 因 GitHub runner 容量 `cancelled` 时自动补跑（最多 2 次）**
  （`.github/workflows/macos-rerun.yml` + `scripts/lib/macos-rerun.mjs` + `scripts/macos-rerun.mjs`）：
  真因是 hosted macOS arm64 资源池（annotation `The job was not acquired by Runner of type hosted …`
  + `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`）——
  最近 15 个 run 里 macOS job **success 7 / cancelled 8 / failure 0**，拿到 runner 就一次通过。
  新 workflow 由 `workflow_run`（`workflows: ["CI"]` / `types: [completed]`）触发，**只对「`cancelled` 且
  `runner_name` 为空且 `steps` 为空」的 `verify` job** 调 `POST …/rerun-failed-jobs`，`--watch` 等新
  attempt 出结论再判，**上限 2 次**（按 `run_attempt` 节流：attempt 1/2 允许、3 起停）；**真红
  （`failure` / `timed_out` / `startup_failure`）永不重跑**。**不改 macOS 覆盖、不用 `continue-on-error`**。
  需要 repo secret `MACOS_RERUN_PAT`（fine-grained：Actions=Read and write + Metadata=Read）——
  `workflow_run` 触发的 workflow 的 `GITHUB_TOKEN` 没有 `actions: write`；缺失/过期则本 job 红（fail-closed）。
  设置步骤见 `docs/16-CI容量补跑-macOS.md`。

## [5.6.2] — 2026-12-18

> **本版无用户可见行为改动**：`src/` 只改 `src/ui/ObservabilityPanel.tsx` 的**头注释**（3 行，删掉过期读数
> 「性能基准（§6.1）：50 个节点渲染 < 100ms」，改成与现行判据一致的口径）+ `src/version.ts` 的 `VERSION` 常量；
> 另含 5.6.1 之后同轮的渲染判据测试改动（`tests/ui/observability-panel.test.tsx`，不进包）。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）
> **206 文件 / 3046 用例**同数全绿（**2026-12-18 三跑实测**）。

### Changed

- **`src/ui/ObservabilityPanel.tsx` 头注释对齐现行渲染判据（改注释、不改行为）**：
  原注释写「性能基准（§6.1）：50 个节点渲染 < 100ms（ink-testing-library 渲染测试断言）」——该**绝对毫秒**判据
  已在 5.6.1 之后的两轮修里下线（先 100 → 250ms、再改成相对比值 `T50 < T5 × 8`，见
  `tests/ui/observability-panel.test.tsx`），注释成了两头都不对的过期读数。现改为：「渲染健壮性冒烟（§6.1，
  不是 benchmark）：判据是相对比值 T50 < T5 × 8（5 节点 vs 50 节点交错 3 轮取最小）+ 5000ms 灾难上限，
  不设绝对毫秒门槛；见 `tests/ui/observability-panel.test.tsx`」。（`src/observable/audit.ts:9` 的
  「性能基准（§6.1）单条 < 10ms」是另一个模块、仍与测试一致，不在本版改动内。）

- **渲染健壮性冒烟判据改为相对比值（开发侧测试，5.6.1 之后已推、随本版打包口径一并记）**：
  `tests/ui/observability-panel.test.tsx` 的 50 节点渲染判据从绝对毫秒（原 `< 100ms`，候选 #3 放宽到 250ms）
  改成 **`T50 < T5 × RENDER_SCALE_BUDGET`（8）**：5 节点与 50 节点**交错**各量 3 次取最小，另留
  `RENDER_DISASTER_MS`（5000）灾难上限，`minSmall > 0` 防 NaN / Infinity；新增「判据阶梯自证」用例
  （1.98 倍过 / 17 倍慢仍过 / 7.99 倍过 / 恰好 8 倍红 / 25 倍红）。原因：CI windows-latest 上绝对毫秒两次贴线
  （115.39 / 128.72 / 135.93 / 140.23ms 对 100ms；252.118ms 对 250ms），**机器整体慢 ⇒ 分子分母一起慢 ⇒ 比值不变**。

## [5.6.1] — 2026-12-17

> **本版无用户可见产品改动**（`src/` 除 `version.ts` 的 `VERSION` 常量外零改动；
> `package.json` 的 `files` 只有 `dist` / `LICENSES` / `THIRD_PARTY_NOTICES.md` ⇒ 本版新增的 `scripts/` 扫描器
> **不进 npm 包**）。内容为**开发侧判定工具整备 + 依赖审计修复**；tarball 相对 5.6.0 逐文件 sha256 比对：
> 183 文件同数、6 个 `dist/` chunk 因 `VERSION` 入包而改名（chunk 内只差 `VERSION` 那一行），另差
> `package.json`（`version` + `overrides.vite`）与 README 状态行——**无代码行为改动**。
> 发版号按 plan §2.6 兜底口径取 **5.6.1**（C-3 只分拣、无产品改动 ⇒ 不升 minor）。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）
> **206 文件 / 3044 用例**同数全绿（**2026-12-17 三跑实测**）。

### Changed

- **传递依赖 `vite` 收敛到 ≥8.3.7（`overrides`，devDependency，不进包）**：`npm audit` 报 1 条 critical
  （`vite` 8.3.0–8.3.6：网络可访问的开发服务器可致远程代码执行，GHSA-p4f5-76q4-ffq7），
  路径为 `vitest@4.1.12 → vite@8.3.6`（开发依赖，**不随 `npm i -g` 装到用户机器**；但重装依赖的开发机上会踩到）。
  `package.json` 的 `overrides.vite`：`^8.2.4` → `^8.3.7` ⇒ `npm install` ⇒ 实际解析到 **`vite@8.4.4`**
  （`^` 允许 minor；连带 devDependency `rolldown` 1.2.16 → 1.5.1、`@rolldown/*` / `@oxc-project/types` /
  `postcss` 等 22 个 lock 条目随之更新，全部 `dev: true`）；`npm audit` 复跑 ⇒ **0 漏洞**（169 包）。

- **开发侧判定工具（不面向终端用户，不进 npm 包）**：
  - **i18n 覆盖扫描器入库**（`ebea7aa` / `229c452` / `130d32e` / `d3dbee4`，v5.7 M2 + M3 T3.1）：
    `scripts/lib/i18n-scan.mjs`（口径唯一实现：单遍词法 / 注释排除 / 转义解码 / `\p{Script=Han}` 判据 /
    严格-宽松两口径 / 18 条自证探针）+ `scripts/lib/i18n-scan.d.mts` + `scripts/scan-i18n-coverage.mjs`
    （只读入口：`--scope=src|tests` / `--json` / `--classify` / 退出码 0/2/3）+ `tests/scripts/i18n-scan.test.ts`
    （63 条，含否定面 / 阶梯 / 变异探针表）。`docs/15` 的 (a) 类复尺（`a=695 → 643`）与批次表由它产出。
  - **C-4 第一批测试断言迁移**（`53e73c3`，v5.7 M3 T3.2）：`tests/cli/doctor-metrics.test.ts`（9 → 12 条）与
    `tests/ui/approval-modal.test.tsx`（13 → 16 条）**只改断言、不动 `src/`**——期望值换 `t()` / `fmt()` 拼整行，
    文件末尾新增「双语护栏」各 3 条（en 正向真跑 `runDoctorCommand` / 真渲染 `<ApprovalModal>` + zh 否定面 +
    字典契约）；变异探针 M1/M1b/M2a/M2b/M5a/M5b 各自精确红。
  - **文档**：新建 `docs/15-本地化覆盖分拣.md`（四桶分拣 + 抽样 + Top20 + 批次表）；`docs/03-开发计划与任务/`
    新增 v5.7 计划与任务书；迭代日志 C-1 三处指针 + §十 补记（原文不动）。

## [5.6.0] — 2026-12-15

> 自 5.4.0（2026-11-16）以来：**没有新增用户可见功能**，全部是「把已经说出去的话说准确」的修复
> （i18n 残渣 / 崩溃 / 单位与括号重复）+ 开发侧判定工具与测试稳定性的整备。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）
> **205 文件 / 2975 用例**同数全绿（**2026-12-15 三跑实测**，不是引用旧读数）。

### Fixed

- **非 DeepSeek provider（ollama / openai / 自定义端点）传 `auto` 时给出可读报错，不再把字面量 `auto` 当模型 id
  发出去**（`44836d7`，2026-12-14，v5.6 候选 5）：
  `auto` 是 DeepSeek 专属预设；`resolveRuntimeProvider` 只在 deepseek 分支展开它（K14「非 deepseek 不做模型表
  校验」），于是 ollama / openai 下 `auto` **原样透传**——字面量 `auto` 被当成模型 id 发给服务端（400），
  屏上只看到「成本不可用」（那是 ②b 的兜底，不指向真因）。同族第二处：chat 启动链的 `maybeSwitchModel`
  不看 provider 就把 `auto` 展成 deepseek 起始档（`chat --provider ollama -m auto` 反而会把
  `deepseek-v4-flash` 发给 ollama）。现在：
  - 启动期报错说清三问（错在哪 = `auto` 仅在 DeepSeek 下有含义 + 当前 provider；正解 = 该 provider 的默认
    模型；下一步 = `concertoai --provider <p> chat -m <默认模型>` 或 `concertoai provider switch deepseek`），
    `exit 1`；**不静默改成默认模型**（静默替换违反付费透明前提）；
  - **合法模型名照旧不拦**（`llama3` / `gpt-4o-mini` 原样透传，K14 原意保住）；
  - 新 i18n 键 `modelCmd.autoNotSupportedByProvider`（zh/en 同构，`modelCmd` 键数 28 → 29）；
  - 读数：变异探针 M1/M2/M3 各自精确红（6 / 2 / 1 条）、还原 sha 一致；真 TTY（node-pty）base 23/23、
    m3（去掉 index.ts 传 provider 并重建 dist）⇒ 屏上是「auto 预设：使用 DeepSeek V4 Flash」而没有那句报错。

- **`concertoai chat --model auto` 不再把整个界面打挂**（`0e770b2` / `fce6217` / `0de1f83` / `716b72a`，2026-11-22）：
  `auto` 是 DeepSeek 专属预设（固定起始档 flash），而「`auto` → 具体模型 id」的唯一展开点 `resolveModel` 只被
  `provider-runtime` / `self-heal` / `team` 调用，**chat 启动链路压根没调** ⇒ 一个没展开的 `auto` 被送进计价
  `priceFor('auto')` 抛错；而抛错的位置是 Ink 组件体（`App.tsx` 里算成本那一行，无 try/catch）⇒ **React render
  阶段抛错 = 整棵组件树卸载**，屏上只剩 `ERROR` + React 栈、状态条从未出现。
  - **这个崩溃对退出码是隐形的**：Ink 内部接住并打印，错误没逃出 `render()`，`exitCode` 仍是 **0**。实测读数：
    改动前真 PTY 探针 `m6b`（回到旧写法）9/9 —— 状态条消失 + 有 `ERROR` + `exitCode=0`。
  - 修法四层，每层单独一格：**层 1** `auto` 展开上移到 `resolveRuntimeProvider`（唯一解析点，删掉动词入口的
    重复实现并留墓碑）；**层 2** 高峰切换的决策**之前**就展开（提示文案不再说「保持主模型 auto」）；
    **②a** 计价侧新增 `AutoNotExpandedError`（`code='AUTO_NOT_EXPANDED'`）——「入口漏调」与「用户写错模型名」
    责任方相反，**不能共用一句「未知模型」**；**②b** 成本计算包边界：算不出来就在状态条写
    「成本不可用（模型 {model} 未能计价）」，**不许退回 `¥0.0000`**（`¥0.0000` 看起来正常，但是假话）。
  - 真 TTY 三层读数：`base` 16/16（`模型: deepseek-v4-flash` + 有金额 + 无 ERROR）/ `m6a` 14/14（两层展开都撤 ⇒
    界面活着 + 「成本不可用」）/ `m6b` 9/9（再撤 ②b ⇒ 与改前真机同形）。**已证不是本轮引入**：
    `git worktree add HEAD 961a327` 单独构建 + 同一份 PTY 探针 ⇒ 崩溃点一模一样。

- **`LUMEN_LOCALE=en` 下 `/model` 不再半英半中**（`a449e94` / `81b9375`，2026-11-17）：此前只把档位词
  （`tierLabel`）迁进了 i18n，**包着它的整条模板仍是硬编码中文**，于是英文用户看到
  `当前时段：off-peak hours（输入 ¥1/百万…` 这种一行里两种语言的句子。现在 `modelCmd` **28 键 × 双语**、
  三处入口全部走 `t()` / `fmt()`；读数：en 下逐个入口的 CJK 字符 **359 → 0**，真 TTY **24/24**（en 的四块
  文案 CJK 全 0，同时 zh 侧全 > 0 —— 否则「空字符串」也满足「无 CJK」）。
  - 同轮把断言从「抄一份期望文案」改成**与产品同源**（数字写死、单位从模板取），并补 G1–G4b 五条护栏。

- **状态条金额不再重复单位；英文界面不再用全角括号；消息标签跟随语言**（`3ee9125` / `1401a2f` / `5b0a60f`，2026-11-24）：
  真机 en 屏上读到的是 `Cost: ¥0.0000¥（off-peak hours）`——**一个 `¥` 在模板里、一个在 `status.yuan` 里**
  （zh=`'元'` ⇒「¥0.0000元」、en=`'¥'` ⇒「¥0.0000¥」），不是渲染重复。
  - 单位策略取甲方案：`¥` 收进模板 `costValue: '¥{cost}'`，**删掉 `status.yuan` 键**；
  - 括号形态交给 `status.paren`（zh `（{inner}）` / en ` ({inner})`，英文侧带前置空格），`StatusBar.tsx` 的
    三处全角括号（真实 / 档位 / 缓存命中）清零，组件代码行一个全角括号不剩；
  - 消息角色标签进词典：`ui.roleUser` / `roleAssistant` / `roleTool`（en：`You` / `Assistant` / `Tool`），
    流式消息与兜底分支都改走 `t()`。

### Changed

- **传递依赖 `ws` 收敛到 ≥8.23.2（`overrides`）**：`npm audit` 报 1 条 high
  （`ws` 8.0.0–8.22.2：无界自动 pong 响应导致内存耗尽 DoS，GHSA-37g9-w4hg-h9qr），
  路径为 `ink@7.1.1 → ws@8.21.3`（**运行时依赖**，会随 `npm i -g` 装到用户机器）。
  按 5.4.0 发版时的同一做法（传递依赖经 `overrides` 收敛）加 `"ws": "^8.23.2"`；
  `npm ls ws` ⇒ `ws@8.23.2 overridden`；`npm audit` ⇒ **0 漏洞**（2026-12-15 复跑实测）。

- **开发侧判定工具（不面向终端用户）**：
  - **`instruction-state` 证据日志 header 现在记录判据耗时 `# durationMs: <毫秒>`**（`4047b44`，2026-12-15，v5.6 候选 9）：
    原先 `verify-guard` 通过时证据只有一行 `C9a OK N 文件 / N 用例`，事后看不出 verify 跑了多久。
    `runCriterion` 记 `startedAt` / `durationMs` 并回传（只测子进程那段），`writeEvidenceLog` 在 `# at:` 后写一行
    `# durationMs: <毫秒>`；**JSON 证据条目不写 `durationMs`**（不进 digest / pass 判定）；`verify-guard.mjs` 一行不改、
    不碰时钟（通过行仍无耗时后缀）。用例 +6（T1–T6），变异探针 M1/M2/M3 精确红 4/2/2、还原 sha 一致。
  - **`instruction-state` 的 `expectContains` 现在比对前先剥 ANSI（与摘要同源）**（`85421d2`，2026-12-15，v5.6 候选 13）：
    `runCriterion` 的 `missing` 原先拿 `output.includes(s)` 比对**含 ANSI 的原始输出**，而 `digestOf` 早就
    `stripAnsi` ⇒ 同一份 vitest 带色输出「摘要里没有颜色码、判据却不命中」（候选 12 的 C1/C2
    `expectContains` 写的是可见文本 `"Test Files  1 passed"`，`dedup` 报 `verdict=not-done` 而用例实跑 7/7）。
    现在：`plainOutput = stripAnsi(output)` 后再比对（同一份 `lib/signal-lines.mjs` 实现，不新造正则）；
    `run.output` 仍是**原始带色文本**（证据全文原样落盘）；期望值按**屏幕可见文本**写；
    三入口（`check` / `--step --status done` / `--set-status done` / `dedup`）都走 `runCriterion`，改一处同时生效。
    用例 +5（T1 带色命中 / T2 缺期望仍 exit 20 / T3 带色 OK 但 exit(1) 仍 exit 20 / T4 终态同源 /
    T5 **证据全文保留原始带色**）；变异探针 M1/M2/M3 精确红 3/2/**1（恰好 T5）**，还原 sha 一致；
    三环境 verify **205 文件 / 2969 用例**同数全绿。
  - **`instruction-state write` 覆盖旧记录时一律先归档再覆盖（不论 `status`）**（`3ab67e5`，2026-12-15，v5.6 候选 12）：
    此前 `cmdWrite` 只在旧记录 `status === 'in_progress'` 时才 `appendHistory` ⇒ 覆盖一条 `done`
    记录时上一份记录（含 `doneProof` / `evidence`）**无声消失**、`concertoai-instruction-history.jsonl`
    查不到（实测：候选 11 的 done 记录被候选 5 的 `write` 覆盖后 history 里没有这一笔）。现在：
    - 不论旧 `status` 都先归档再覆盖；`done` / `blocked` / `abandoned` **不提问、不 exit**
      （`done` 不是冲突，也不是被放弃的）；`kind` **复用 `instruction-archived`**（靠 `status` 区分）；
    - `status` 取**旧记录真实值**（不沿用 in_progress 分支写死的 `'abandoned'`）；
    - `done` 记录附 `doneProof` **摘要**（`at` / `head` / `reason` / `tiers`，不含逐条 criteria——
      逐条证据另有 `.git/concertoai-instruction-evidence/*.log`）；`blocked` 附 `blockedReason`；
    - `in_progress` 分支**原样不动**（仍须 `--on-conflict abandon`、仍报三选一、仍 exit 1）；
    - 新用例 `tests/scripts/instruction-state-write-archive.test.ts` **7 条**（含否定面「首次 write
      不写空壳」+ in_progress 不回归）；变异探针 M1/M2/M3 各自精确红（5 / 3 / 7）、还原 sha 一致；
      三环境 verify **205 文件 / 2964 用例**同数全绿。
  - `instruction-state` 的判据现在可以标 `superseded`（须 `--approved-by user`），且「哪条判据有效」收敛为
    **唯一来源**（`bead2fd` / `c674111`）——改前 `check` 会跳过作废判据、`update --step --status done` 却照样执行，
    于是「写对了却永远推不动」；现在 `check` / `dedup` / 步进三个入口同取一处，全被作废时给 `SKIP` 与 `exit 21`。
  - 新增 `scripts/verify-guard.mjs`（`a8e1a11`）+ `scripts/lib/signal-lines.mjs`：verify 类判据失败时打
    「信号行 ≤8 条 + 尾部 40 行 + 总行数」，通过只打一行；`instruction-state` 的证据摘要同步带信号行（仍 ≤300 字、
    剥 ANSI），屏上给「证据全文：<logPath>」（`a5496cc`）。**新判据上线第一天就抓到真红**：信号行直指
    `× Formatter would have printed the following content`，而改前这种红只会说「退出码=1」。
  - `--followup --kind criteria` 可声明 `--must-be-tracked <path[,..]>`（`85288a4`）：**只补写入口，判定侧一行没加**
    （`runCriterion` / `digestOf` / `doneProof` 早就会按它判「脚本已入库」）；不传则状态文件字节与引入前一致。

- **测试稳定性：spawn 真实进程的用例在满载下会随机「超时」红，产品一行代码都没错**（`c020a11` / `362fc83` /
  `3be4309` / `150bbe2` / `6189ccd`）：宽口径扫描（`spawn` / `spawnSync` / `execFileSync` / `execSync` / `execFile`）
  **逐个核对**后决定加不加，**「见到 spawn 就加」是明确禁止的口径**——`endpoint-unreachable` 单条跑 20794ms 看着
  最危险，但它本来就带 120s 逐条超时；`suggestion` 唯一的慢用例本就有 `{ timeout: 200_000 }`。
  加的那些按满载实测占用率给值（如 `auto-low-option` 最慢 4954ms / 99% ⇒ 30s，`preflight` 2659ms / 53%），
  统一写成 `const SPAWN_TIMEOUT_MS = …; vi.setConfig({ testTimeout: SPAWN_TIMEOUT_MS })` + 注释写明读数，
  **不改任何断言强度**；验收用并发探针（2 个 / 3 个全量同跑）而不是「跑一次绿了就算」。
  - **读数（带日期，别当成常量）**：收尾那轮（2026-12-02，提交 `6189ccd`）盘上是 **19 个** spawn 类测试文件，
    **10 个抬阈值 / 9 个不加**；**2026-12-06 复核是 20 个 / 11 个加 / 9 个不加**——多出来的那一个是候选 7 当轮
    新增的 `tests/scripts/verify-guard.test.ts`（它自己 spawn `verify-guard.mjs`，带了 30s）。
    这一格本来写的是「19 / 10」，是照抄上一轮的读数；**自检脚本一跑就露了**，故按两次读数分别记。


- **新增文档死链闸门（开发侧，第一个覆盖 `*.md` 的自动化检查）**（v5.6 候选 11，2026-12-07）：
  起因是修文档时踩到「链接指向未入库的文件」，顺手全仓扫了一遍：**366 个 `.md` / 330 条本地链接 / 死链 177 条**，
  而**没有任何东西会红**——`npm run verify` 全绿、`biome` 不覆盖 `*.md`（`files.includes` 只有 `src/**` 与
  `tests/**`）、`release-consistency` 只核版本号。危害不是「少了个链接」：**读者点进去 404，而作者以为
  「我给过出处了」——它把「有出处」变成了假话**。
  - **修复本身只有一处**：`docs/03-开发计划与任务/TASKS.md` 里一条 `](../../09-踩坑记录/…)` 比正确路径多退了一级，
    而它指向的文件**真的存在**——链接文本读起来完全正常，只有按文件位置解析才露（同族：
    `2026-11-07-search_content 传单文件路径静默零命中`）。
  - **范围是「活文档」**（19 个：根目录 6 个 + 手册整目录 5 个 + 当前口径 8 个），**历史文档不判红**：
    177 条里 **176 条在历史文档**（`07-测试报告` 86 / `08-审查记录` 55 / `archive` 35），多为「按当时目录结构写的」，
    修它等于改历史（与「不重建原件」的纪律相冲）；**只有 1 条在活看板，就是上面修掉的那条**。
    故修完后 `--scope=all` 的读数应为 **176**（= 177 − 修的 1 条），活文档为 **0**。
    `--scope=all` 保留为**诊断**（让这个读数可复现），不进 `verify`。
  - **判据 5 条 + 11 条用例**：D1 清单不许缩水且列出的文件都得读得到 / D2 活文档 `dead === 0` /
    D3 `local ≥ 60`（正则坏掉会让 `local=0 ⇒ dead=0` 假绿）/ D4 否定面 fixture（外链、`#anchor`、`:行号`、
    代码块内、尖括号都不许误判）/ D5 空清单或清单文件读不到 ⇒ **fail-closed 判 invalid，不许当「0 死链」**。
  - **变异探针 M1–M5 全跑、还原 sha 一致**，其中三条读数本身在证明判据的必要性：`exists` 恒 true ⇒ 只红 D4、
    **D2 变绿**；正则永不匹配 ⇒ 红 D3+D4、**D2 仍绿**；`stripFences` 变恒等 ⇒ 红 D4+单测、**D2 仍绿**
    （真实数据里没有链接藏在代码块里 ⇒ **不许拿「这条绿」当「stripFences 可删」**）。
  - **D4 上线第一天就抓到实现里的真缺陷**：`isExternalTarget` 原在 `normalizeTarget` **之前**判，而外链正则允许
    scheme 带 `.` ⇒ `src/x.ts:22-40` 被当成 `scheme:` 静默跳过，剥行号那段成了死代码。改成「先 normalize 再判外链」。
  - **已知边界（不假装覆盖）**：纯文本路径引用不判（活文档 915 处，81 处指向已改名文件，多是历史陈述）、
    anchor 是否存在不判、新增活文档忘了加清单抓不到、`*.md` 的**格式**仍无人管。

- **新增 README 版本一致性机械护栏**（`961a327`）：`README.md` 状态行里的产品版本必须与 `package.json` /
  `src/version.ts` 同源。`npm version` 的钩子（`scripts/sync-version.mjs`）只同步前两处，README 是 Markdown、
  钩子根本不知道它存在——v5.4.0 发版时就漏改过一次，当时唯一的保真机制是「人记得」。护栏刻意**不许**把
  zod / vitest 的版本号当成产品版本（那几处同时出现在同一行里，是真会误读的形态）。


## [5.4.0] — 2026-11-16

> 这一版四件事：① 把 5.3.0 发版后发现的「文档与事实相反」修掉并配护栏（只动文档与护栏）；
> ② `handoff prune` 的判定从「只看会话 id 形状」升级为「交叉核验会话文件」——
> 这是**会让可清理数量变化的**改动，故单独成节；③ `handoff` 的测试断言改为与产品文案同源
> （只动测试，不动产品行为）；④ 逐条清单的「理由」也本地化，并完成「中文字面量断言」的分类盘点。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）
> **192 文件 / 2843 用例**同数全绿。

### Changed

- **`concertoai handoff prune` 现在会核验会话文件是否真的还在，可清理数量因此会变多**：此前只认会话 id 的**形状**，凡是「形状合法」的交接单一律当证据保留。于是「会话文件早已被清掉、项目目录也不在了」的目录永远清不掉——本机实测 **146 个目录里 145 个**都是这种形态（项目全是 `Temp\concertoai-v51-*`，临时目录已回收），`prune` 却报「可清理 0 个」。
  - 现在问同一个事实源（`sessionFileState()`，与测试守卫共用）：**核验得到** ⇒ `保留·证据`（任何情况下不删）；**读不到** ⇒ `保留·未核验`（新增标签，取向保守）；**查无** ⇒ 不构成证据，再按项目路径判断。
  - **「读不到」与「查无」必须分开**：前者是权限 / 路径被占 / IO 错，程序什么都不知道；后者是「查得到、确实没有」。压成一个 `false` 就等于把 IO 错当成「已确认不存在」，而删除不可逆。实现上不能用 `existsSync`——实测它把错误吞成 `false`，故改为逐步看错误码（`statSync` / `readdirSync`）。
  - **汇总行分开计数**：`会话已核验 N ｜ 会话未核验 K ｜ 项目仍在 M ｜ 可清理 J`。只给一个「可清理 J 个」的话，用户分不清那 J 个是「会话文件查无」还是「项目路径不存在」。
  - **`--yes` 之前先念一遍账**：`将删 J 个（其中 X 个是会话文件查无）；保留…`。`--yes` 是**跳过审批，不是跳过摘要**。
  - **风险如实说**：如果你手动清过 `~/.concertoai/sessions/`，那些真交接单在程序眼里就变成「会话文件查无」了。兜底是 `prune` 默认 dry-run——不加 `--yes` 一个都不删。

- **handoff 文案断言改与产品同源（只动测试，无用户可见行为变化）**：`handoff-prune.test.ts` / `handoff-prune-summary.test.ts` 里的文案断言原先把**中文字面量**抄进用例（`'可清理'` / `'保留·证据'` / `'将删'`……），而 `t()` 默认语言是 `zh`、只有 CLI 启动时才 `setLocale()`。这不只是「不够优雅」：它意味着**「英文文案这件事从来没被验证过」**，且任何人（或未来的用例）在同一 worker 里切一次语言忘了复位，这批断言就会红，而红的原因是**测试写法**而不是产品缺陷——最容易的误判是「把文案改坏去迁就测试」。
  - 期望值现在由 `t().handoff.*` 模板 + `fmt()` 拼成**整行**再比较，两文件里「中文字面量作断言值」的处数 **26 → 0**。整行比较比原来的关键词比对更严，但**不是从「零覆盖」变「全覆盖」**（这条实测过，不写成想象）：把摘要里两个计数**对调**（填错字段）时，新断言 **3 条红**，用改动前的旧断言跑同一份改动是 **1 条红**（只有那条「阶梯自证」抓到）——旧写法漏的是「其余几条根本没看出数字错位」。
  - 新增 `tests/cli/handoff-i18n.test.ts`（3 条）：`setLocale('en')` 正向（切语言后整行变英文模板、中文模板**不再出现**）、两语言下 `handoff` 字典**键非空**、**双语不同且 `{占位符}` 集合一致**；`afterEach` 无条件复位 `setLocale('zh')`。
  - **占位符一致那一条是实测补上来的**：第一版只比「文案是否不同」，然后跑变异探针把 `en.handoff.summary` 里的 `{keepUnverified}` 删掉——**全绿**。原因是 `prune-summary` 用例默认跑在 zh 下，结构断言读的也是 zh 模板，于是「英文模板少了一档」在整套测试里没有任何一条会红，而后果正是要避免的那个：英文用户看不到「有几个是读不到会话目录」，却照样能敲 `--yes` 删东西。
  - **反向读数**：把 `zh.ts` 的「可清理」统一改成「可回收」（产品侧自洽）⇒ 新断言 33/33 全绿，而用同一份改动去跑改动前的旧用例 ⇒ 4 条红。旧写法会把「文案改好了」判成回归。
  - **如实记录的边界**：① `classifyHandoffDir()` 返回的 `detail` 仍是 `src` 里硬编码的中文，en 用户看逐条清单会中英混排——本轮**登记不改**（**已于 v5.4 候选 B 修掉**，见下方 Fixed 节）；② 本轮只治 handoff 这两个文件：全项目扫一遍，「中文字面量作断言值」还有 **1122 处 / 130 个文件**。**注意同功能的 `tests/cli/handoff.test.ts` 那 28 处不算在这 1122 里**（原先我把它们算进去了，是错判，已纠正）：它们断言的是**磁盘格式契约**——`## ① 做到哪一步` 四栏标题、`> 会话: sess-9` 这类头部行——而 `src/cli/handoff.ts` 里 `t()` 出现 **0 次**、读侧 `headerValue(text, '项目')` 也是硬编码中文键。把这些断言改成 `t()` 是**错的**：写侧一旦本地化、读侧还认中文键，`> 项目:` 立刻读不到（v5.3 N4 那类 round-trip 失明）。故它们是**格式契约**，不属于本类；「1122 处」是**混了 (a) UI 文案 / (b) 磁盘格式 / (c) fixture 三种异质断言**的一个毛数，要不要推平要先分类另议。

### Fixed

- **英文用户跑 `handoff list` 不再看到中英混排的判定理由**：逐条清单里每条目录后面的 `← 理由`（`classifyHandoffDir()` 返回的 `detail`）此前是 `src` 里**硬编码的中文**，于是 `LUMEN_LOCALE=en` 时屏幕上会出现「`removable` ← 项目已不存在 C:\x」这种半英半中的行。现在 `detail` 的每一句都走 `t().handoff.*`，中英各一套：
  - 真机端到端读数（一次性临时 home，真实数据零接触）：
    - zh：`可清理 gone-aaaaaaaaaaaa ← 项目已不存在 C:\tmp\gone-proj；会话 20261115-120000-001 的文件已不存在`
    - en：`removable gone-aaaaaaaaaaaa ← project no longer exists: C:\tmp\gone-proj; the file for session 20261115-120000-001 no longer exists`
  - **连「两条理由怎么拼」也是语言事实**：中文用全角分号 `；`、英文用 `; `，故单列一个 `detailJoin` 模板，而不是在代码里拼字符串。
  - 判定逻辑与文案分离：每个分支只「选一个键 + 给参数」，`detail` 不再含任何字面量；`verdict`（判定结论）与 `detail`（呈现文本）该分的分开了。
  - 用例：`handoff-prune.test.ts` 里原本「因为 detail 硬编码中文、只能断标签」的三处，改为**整行相等**（`${label.padEnd(12)} ${name}  ← ${detail}`）；`handoff-i18n.test.ts` 新增一条**端到端**用例（跑命令、读屏幕、断言 en 输出整块无 CJK）。
  - 变异探针各自精确红：把 `en` 的 `detailProjectGone` 抄成中文 ⇒ 3 条红（i18n 双语 / 端到端 / `en` 字典非中文）；把 `detail` 的占位符名写错（`project` → `proj`）⇒ 1 条红（整行比较抓到未替换的 `{project}`）。
  - **判据自己也被探针修过一次（如实记）**：最初的 B1 判据只扫「包含 `detail:` 的那一行」，把中文值挪到下一行就绕过——实测该形态下 B1 判 PASS 而函数体里明明有一行裸中文、用例也全绿。故追加 B1b：扫 `classifyHandoffDir` 函数体内**含 CJK 的非注释行**，双向自证（干净代码 exit 0 / 多行形态 exit 1 并定位到违规行）。同族教训：**只钉形状不钉值，护栏会在换个写法后失效**。
  - **如实记录的边界**：`padEnd(12)` 是按**字符数**对齐，而中文是双宽字符 ⇒ zh 那列的起点比 en 右移 3 格（观感问题，`v5.3 B4` 引入，非本次改动；修它要改用 `displayWidth`，不在本轮范围）。

- **「1122 处中文字面量断言」完成分类盘点：它不是一件事，是五类**（只改文档与注释，**未改任何断言**）：详见 [`docs/14-测试断言分类盘点.md`](docs/14-测试断言分类盘点.md) 与踩坑记录 [`2026-11-16-把磁盘格式契约当成文案断言.md`](docs/09-踩坑记录/2026-11-16-把磁盘格式契约当成文案断言.md)。分类结果：
  - **(a) 621 处**：UI 文案，被测模块**已走 i18n** ⇒ 该改成与产品同源，但要**分批**（部分是 `'1 个'` 这类计数片段，字典里无对应键）。
  - **(b) 22 处**：**磁盘格式契约**（`## ① 做到哪一步`、`> 会话: sess-9`、`init` 生成的 `AGENTS.md` 小节名、`SKILL.md` 小节名）⇒ **绝不许改成 `t()`**。实测依据：读侧 `headerValue(text, '项目')` 按中文键匹配，英文头部返回 `undefined` ⇒ 改了会让 `prune` 把真交接单判成可清理。已给 7 个文件 14 处加注释护栏（**不是穷举**，跨行形态未覆盖）。
  - **(c1) 25–206 处（区间）**：UI 文案但源模块**未走 i18n** ⇒ 欠账在**产品侧**。src 侧实测：含中文用户可见字符串的模块 **104 个 / 1079 处**，其中未引 i18n 的 **80 个 / 846 处**。先改测试只会让测试说谎。
  - **(c2) 222–455 处**：fixture / 模型 mock 回复 / 文件内容样本 ⇒ 不该动。
  - **(c3) 2–54 处**：`scripts/*.mjs` 的开发脚本输出 ⇒ 不该动（非终端用户界面）。
  - **口径必须写明**：同一仓库换把尺子读数从 **1122 变 1125**（4 个谓词/含注释 vs 5 个谓词/排除注释）——差 3 处不是代码变了，是尺子变了。**(c1)/(c3) 只给区间不给精确数**：严格口径（字面量与 src 精确相等）会少算（模板 vs 填充后整句永不相等），宽松口径（`includes`）会多算（短串 `失败` 命中一切）。
  - **分类器自己错判两次，都靠抽样抓到**：① 解析 import 时漏 `.tsx` ⇒ `ui/App` 被判「不走 i18n」，`tests/ui/app.test.tsx` 的 50 处全被划进 fixture（修完 (a) 552→621）；② 文件名规则过宽 ⇒ 把 UI 文案「`tsconfig.json` 需要格式化」判成磁盘格式。教训：**机械分类输出的是待核对样本，不是结论**。

- **`AGENTS.md` 的「已知边界 B4」原先写着与事实相反的话，现已改为「已关闭」**：B4 的原文是「`handoffs/` 根目录的**一次性目录增长不受守卫约束**」，并推荐了修法「给 `src/store/paths.ts` 加 `__setHomeForTest()`（函数签名级开关）」。**两半都不成立了**——5.3.0 的 B4 已经把目录增长治好（套件级默认隔离 + 守卫判红，实测跑完全量增量 **0**）；而那个推荐的修法在落地时被**实测推翻**：签名级 override 会打断 4 个文件的绝对值断言（它们两侧都读 `os.homedir()`，一起变临时才相等）、让 `vi.spyOn(os, 'homedir')` 那套要重做，且**覆盖不到**「以后有人直接调 `os.homedir()`」的新写盘点；env 隔离实测 0 处既有断言要改。
  - 危害不在「信息旧」，而在**把人指向废弃路**：照文档做的人不会去查证，因为文档看起来就是权威。判据一句话：**文档更新成了错的，比文档过期更严重**。
  - `__setHomeForTest` 字样**保留**但标「已被实测否决」——不删词：将来有人凭记忆再提，得能搜到否决记录。
  - 新增**文档事实护栏**（`tests/cli/test-isolation.test.ts` 一条）：B4 行必须含「已关闭」、必须指向 `tests/setup.ts`、**不得**再出现旧说法。刻意只钉这两个事实、不钉措辞与字数（措辞会随下一轮解释而改，钉太死会让护栏在「改得更好」时反而红）。
  - 变异探针三条**各自精确红**：旧说法回填 ⇒ 红在 `not.toContain('不受守卫约束')`；结论回退成「继续观察」⇒ 红在 `toContain('已关闭')`；入口换成别的文档 ⇒ 红在 `toContain('tests/setup.ts')`。还原后文件 sha 与原件一致（CRLF 513 行、裸 LF 0）。

- **`user-guide` 补上 `concertoai handoff list / prune` 的说明（5.3.0 发版的文档漏项）**：5.3.0 交付了清理命令，但用户手册里那一栏还写着「不想留着就直接删掉那个目录」。现补三条要点——`list` 只读、`prune` **默认 dry-run**、只有 `--yes` 才真删（少写 `--yes` 只会少删不会多删）；判据是**证据优先**（带真实会话 id 的交接单不会被列进可清理，哪怕项目目录已不在）；并如实写明这条判据**偏保守**：只认会话 id 的**形状**、不核对会话文件是否还在，所以可清理数量可能少于直觉——宁可少删，不误删证据。

## [5.3.0] — 2026-11-15

> 这一版围绕**交接单**（退出时那份「做到哪一步 / 为什么退出」的记录）做了四件事：
> 让它真的写对退出原因（Ctrl+C 曾是死代码）、`npm test` 不再擦掉它、`doctor` 不再改写配置、
> 并给历史遗留的交接单目录一个**默认只看不动**的清理入口。
> 三环境 verify（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）
> **189 文件 / 2816 用例**同数全绿，且三次全量跑完本机真实 `~/.concertoai/handoffs`
> **目录增量均为 0**。

### Fixed

- **`npm test` 不再往你真实 home 的 `~/.concertoai/handoffs` 里塞目录**（v5.3 B4）：A 轮修好了「本项目那份交接单被覆盖」，但那是**内容**判据；**目录增长**它天生看不见。实测根因是每个 UI 用例各自 `mkdtemp` 一个 cwd 再渲染真 `App`，`handoffPath(cwd)` 落在全局根下 —— 每个用例都写对了自己那份，写的是同一个根，于是每跑一次全量 **+43 个目录**（本机累计 1162+）。
  - 修法：`tests/setup.ts` 增加**套件级默认隔离**，把 `HOME` 与 `USERPROFILE` **两侧都**钉到一次性临时目录（只钉当前平台那侧 = 换平台静默失效）。
  - **三层 canary 自证（探针通电）**：① `os.homedir()` 就是临时目录；② `handoffPath(cwd)` 落在其内（走真实代码路径，不拿常量自证）；③ 模块加载期常量 `DEFAULT_CONFIG_PATH` 落在其内 —— 这是**唯一**能钉住「env 早于 `config.ts` 被 import」的判据。
  - 守卫从「守一个文件」扩到「守根目录」：本轮**新增目录必须能归因**才放行，否则判红。归因是**交叉核验**而非只看形状 —— 实测测试自己就能造出形状合法的会话 id（`20261115-120449-301`），只查形状会把它们免罪（假阴性）；必须该 id 在真实 `~/.concertoai/sessions/` 下真有 `.jsonl`。
  - 五个变异探针各自精确红：拆隔离 / 只钉一侧 / 归因退回只看形状 / `classifyAddedDirs` 恒放行 / env 晚于 config 加载（这条定向复跑确认红的是**第三条** canary，报错原文点名 `DEFAULT_CONFIG_PATH`）。

- **按 Ctrl+C 退出时，交接单的「④ 为什么退出」现在真的写「用户中断」**（v5.3 C）：此前那种退出留下的交接单写着「正常收尾」——用户按的是 Ctrl+C，文件却说任务跑完了。原因不在写盘，在**信号压根没送到**：Ink 7 在把按键交给 `useInput` **之前**就把 Ctrl+C 拦下并直接卸载界面（`ink/build/components/App.js:151` `handleExit(); return;`），而终端处于 raw mode 时那个 `\x03` 只是一个字节、不是 SIGINT，所以「按键」和「信号」两条路都不通，`App.tsx` 里那两处「退出前写交接单」的调用是真机上的死代码。
  - 修法：在 `process.on('exit')` 上装一次兜底（`chat.tsx` 启动时装配）——它是 Ink 自然卸载、`process.exit`、崩溃退出三条路径下**唯一必然发生**的事件，且允许同步写盘。
  - 三条「不写」条件：没有 UI 会话快照（`doctor` 这类非交互命令）不写；快照里一条消息都没有（打开就退）不写；**本次退出已被更精确的出口写过则不覆盖**——否则崩溃写下的「异常退出：<原因>」会被退出钩子盖成「用户中断」，真话被假话覆盖。
  - 证据：真 PTY 端到端探针 **12/12**（修复前 10/12，两条红都在 ④ 栏）；把入口那行兜底删掉重建 ⇒ 同一份探针**自己判红**（10/12），还原后 12/12——证明这不是空转。单测侧 4 个变异探针（恒空 / 去掉空会话判断 / 去掉无快照判断 / 入口不装配）各自精确红。三环境 verify 187 文件 / 2781 用例同数全绿。
  - 教训已写进 `AGENTS.md` 第 35 条：**源码护栏只能证明「代码长什么样」，证明不了「它执行得到」**——当时的护栏断言「每个 `exit()` 前面都有这行」，形状完全正确。详见 `docs/09-踩坑记录/2026-11-15-源码护栏钉住了死代码.md`。

- **`npm test` 不再改写你本机真实的交接单 / 复盘 / 提示冷却等文件**（v5.3 A）：v5.3 的交接单落点在 `~/.concertoai/handoffs/`，而 `tests/ui/tool-step.test.tsx` 渲染真 `App` 时把 `cwd` 指向仓库根、又没钉家目录 ⇒ **每跑一次测试就把你那份 `handoff.md` 覆盖成「正常收尾 / 会话: 无 / 结论：完成了」**（实测 5799 B → 460 B）。这与前三次「测试写到真实 home」（复盘记录 / 提示冷却 / 本地指标）同一个坑，第四次。
  - 危害不是脏文件，是**证据被擦**：你问「刚才为什么退出」时，唯一那份记录已经是假的。本次实测就是这么发生的——一次撞 50 轮上限的会话在 16:05 写了正确交接单，16:23 被测试覆盖。
  - 修法三层：① 相关用例把 `cwd` 与 `USERPROFILE`/`HOME` 都钉到临时目录；② 新增**套件级守卫** `tests/handoff-home-guard.global.ts`（vitest `globalSetup`，套件前快照、套件后比对）；③ 静态护栏禁止「挂载真 `App` 却把 `cwd` 指向 `process.cwd()`」。
  - **判据能归因，不制造假红**：交接单被改写有两种成因——测试写的（必须红）与**你自己开着 chat 让 App 每轮刷新快照**（正常用法）。守卫靠 `> 会话:` 里的真实会话 id 区分，后者只打印一行读数、不判红。归因判据两个方向都有用例（含「sha 相同 ⇒ 无变化」的负例面），并配 3 个变异探针验证有牙。

### Added

- **`concertoai handoff list / prune`：清理历史遗留的交接单目录**（v5.3 B4）：交接单落点是「一个项目路径一个目录」，长期跑测试会攒出上千个。这个命令让你**自己看清、自己决定删**——与「指标默认关闭」「零上传」同一条取向：不替用户删数据。
  - `list` 只读；`prune` **默认 dry-run**（只列清单与判据，一个目录都不动），必须加 `--yes` 才真删。少写 `--yes` 只会少删、不会多删（fail-closed）。
  - **两条判据缺一不删**：① 交接单里 `> 项目:` 指向的路径当前已不存在；② 没有真实会话 id。判据顺序上**证据优先**——带真实会话 id 的交接单即使项目目录已被删也保留（那是「那次为什么退出」的唯一记录，真话不该因为不方便就变成垃圾）。
  - 每条都打印**判定依据**而不只给数字（`保留·证据 / 保留·项目在 / 可清理 ← 原因`），用户能自己核对为什么这条能删。
  - 解析边界按**文档结构**（第一个 `## ` 之前的头部区）而非行形态——按行形态写会因首行 `# 标题` 直接读不到 `> 项目:`（v5.3 N4 踩过）。
  - 零网络：只读本地目录，`--yes` 时 `rm`。

- **退出时写交接单 `handoff.md`**（v5.3 N4）：上次做到一半退出，下次进来不用再翻对话历史——启动时会打印一行「上次交接：<退出原因>（N 小时前）」并把交接单注进上下文。四栏固定：**① 做到哪一步**（最后一次成功改的文件 + 最后一条结论首行）/ **② 验收**（每条跑过的命令一行 ✅/❌/⏳，「没返回结果」绝不写成成功；超 20 条会明说「另有 N 条未列出」，且**过失败的命令不会被上限截掉**）/ **③ 下一步**（有命令没过就把命令原文放进可直接复制的代码块）/ **④ 为什么退出**（正常收尾 / 撞轮数上限（带真实轮数，如 `50/50`）/ 用户中断 / 异常退出，四种说法互不相同）。
  - **落点**：`~/.concertoai/handoffs/<项目名>-<路径哈希>/handoff.md`——**不写进你的项目目录**（与「指标默认关闭」「零上传」同一取向），因此也不会出现在 `git status` 里。代价是它不在你眼皮底下，所以退出时会**打印完整路径**。
  - 四种退场都会写：正常收尾、撞工具轮数上限、Ctrl+C / Esc（真机上靠 `process.on('exit')` 兜底——见下方 Fixed 里那条关于 Ink 会截走 Ctrl+C 的修复）、程序崩溃。
  - 纯闲聊不写（本会话没调用过工具就不留文件）；只按「打开就退」的情况也不写；读到的交接单超过 24 小时或来自另一个项目会明确说「已忽略」而不注入。
  - 交接单**不调模型、不编内容**：取不到数据就写「无记录」。

### Fixed

- **`doctor` 不再改动你的配置**（v5.3 N1）：此前同一个命令、同一台机器，配置变不变取决于「你有没有配 Key」——没配 Key 时 `doctor` 会顺带把 v3 配置迁移成 v4（`config.json` 被改写 + 多出 `config.v3.bak`），配了 Key 时文件一动不动。跑一次「看环境」的命令不该改写用户文件，更不该让结果取决于一个与诊断无关的变量。现在 `doctor` / `doctor --metrics` / `doctor --vscode` **一律只读**：不迁移、不备份、不改写；也不装载节假日日历（诊断不参与计价，不该顺手改全局状态）。**启动期迁移行为一字未改**——非诊断路径（`chat` / `run` / `plan` 等）仍会在启动时自动迁移 v3 配置。
  - 验收判据是**磁盘**而非屏幕或退出码：`config.json` 的 sha256 不变 + 不出现 `config.v3.bak`；并配正例自证（默认路径确实会迁移）与「探针通电」自证（子进程自己打印 `configPath()` 落在隔离 home 内）。
  - 三个变异探针证明用例有牙：去掉 `doctor` action 的只读 ⇒ 4 条磁盘用例红；去掉 `diagnoseMetrics` 的只读 ⇒ **只红 `--metrics` 一条**（证明两处入口相互独立）；只读分支永不生效 ⇒ 7 条红。

## [5.2.0] — 2026-11-13

> 这一版**没有新功能主线**：做的是把「自动化全绿、用户却看不明白」的地方改成人话。
> 起因是 v5.1 自审发现「自动放行只活在屏幕上」——**开关生效与否你看得见，事后却查不到**。
> 六处改动全部配「改坏就红」的变异探针（M1–M8），双环境 **180 文件 / 2708 用例**同数全绿。

### Added

- **`/approvals`**：查看本会话被**自动放行**的工具调用（`--auto-low` 生效的那些）。恢复会话（`chat -r`）后也能查——自动放行的结论现在记在会话记录里，不再只活在屏幕上。零记录时会明确说「没有自动放行记录（所有改动都经过你确认）」；超过 20 条会明确告知「另有 N 次未列出」；配对失败退到「未知工具 [`toolCallId`]」，**绝不留空白明细行**。

### Fixed

- **`doctor` 不再对新用户说假话**：此前「配置文件根本不存在」时会打印「配置仍为 v3 格式（schema v1），启动时将自动迁移」，紧接着又打印「config 一开始就是 v4 格式」——同屏自我打脸，且第一句是事实错误。现在三种状态分开说：无配置文件 / v3 待迁移 / v4。
- **`doctor` 的「v3 待迁移」状态也不再自我打脸**：该分支此前复用了 v4 分支的「无需备份（…config 一开始就是 v4 格式）」，与上一句「配置仍为 v3 格式」直接矛盾。现在改成如实说「迁移前会自动把原配置备份到 `<path>.v3.bak`」（依据是 `migrateV3ToV4` 迁移前确实会先复制备份，备份失败即不迁移）。
- **`chat -r` 敲错会话 id 不再甩 Node 堆栈**：此前 `concertoai chat -r 20200101-000000-000`（id 记错）会打印一段 `ENOENT … at async SessionStore.read` 的调用链——退出码是对的，但屏幕上没有一个字说人话。现在三种失败分开说：id 不合法（告诉你能用哪些字符）/ 没有这个会话（顺带列出最近 5 个真实 id，多半就在里面）/ 读取失败（说原因，不谎称「不存在」），并给出下一步 `concertoai chat -l`。
- **`--help` 里的 `--auto-low` 说明改了两处**：① 去掉维护者术语「不扫影响面」，改成「判定很快，不额外扫描影响范围」；② 补上「本开关刻意不持久化，想长期免审批 shell 用 `config.allowlist`」——以前一个字都没提，用户第二天还得重敲，还以为是开关坏了。


## [5.1.0] — 2026-11-12

### Added — v5.1：`chat --auto-low` 低风险编辑自动放行 + 工具调用显示「第 N 步」（2026-11-10）

> 这一版解的是**审批疲劳**：改一个 i18n 文案也要按 `y`，久了就会闭眼按——而危险的那一次跟前 20 次长得一样。放行范围刻意做窄：**只放「未命中已知风险规则」的编辑，shell 永不纳入**。

- **`--auto-low`（默认关，`chat` 与无子命令两条入口都认）**：仅在「分析未降级（`degraded === false`）且风险等级 = `low`」的 **edit** 上不弹审批框，并打一行留痕（含文件名 + 累计次数）。`shell` / `high` / `medium` / 分析降级（非 TTY、CI、`config.approvalInsight=plain`、超大 diff）**一律仍问**。
- **文案纪律**：帮助与留痕只说「未命中已知风险规则」，**不出现「安全」二字**——零命中是否定证据，不是安全结论（有用例与源码护栏钉住）。
- **会话级记录**：`--auto-low` 的开关状态记进 `.git/` 下的 instruction-state（`update --set-flag autoLow=on|off`，白名单 + **只写不读** + 不进 config），下次说「继续」时 `instruction-state show` 能看到上次开没开。
- **「第 N 步」**：chat 内每次工具调用显示步序（**同一条输入内**跨模型往返累计、并行组按数组顺序编号、**不显示总数**；换一条输入即从第 1 步重新开始）；`/skill`、`/self-heal` 等 slash 入口重置步号，避免「第 3 步 · 执行工具: self-heal」这类假步号。
- **测试**：判定层 25 + 集成 10 + 双入口参数 6 + 步序契约 7 + 步序 UI 16 + 会话标志 10 + 降级说明行 16；全量 **177 文件 / 2665 用例**。骨架护栏：`scripts/check-auto-low-guard.mjs`（degraded 判断必须存在且在放行之前）。

### Fixed — v5.1 发布门 12：四种静默降级终于说话（2026-11-12）

> 事故形态：**不报错，但用户得不到一个字解释**。敲 `chat --auto-low`、遇到分析降级时审批框照旧弹，界面上没有任何「本次分析已降级 ⇒ 仍按常规确认」的字样 ⇒ 用户分不清「开关又坏了」和「开关生效但不适用」，只能怀疑自己敲错。v5.1 主卖点是「少按一次 y」，这一条不修，装上新版的第一感受可能依然是「这开关没用」。

- **四种静默降级**（`PLAIN_DEGRADE_REASONS` = `config-off` / `error` / `non-tty` / `ci`）**各给独立说明行**，一律以「仍按常规逐个确认」收尾（降级只影响**是否自动放行**，不影响**是否会问你**），且不含「安全」二字（未分析 ≠ 安全）。
- **`huge-diff` 不动**：它早已在 rich 卡上如实告知「共 N 行改动，风险分析已跳过」。
- **`'timeout'` 不写文案**：`DegradeReason` 类型里的死成员，生产路径从不产出（超时落在 `impact.status` 上），给它写文案等于写一句永远不会显示的话。
- **判定与文案同源**：`PLAIN_DEGRADE_NOTICE_KEYS` 一张表，`PLAIN_DEGRADE_REASONS` 由它的键派生——杜绝「新增一种降级、也走 plain、却没人写文案」再次变成静默。
- **`plain` 卡的「v4.1.1 原貌」承诺边界**：无洞察 / `rich: false` 时**严格三行不变**（我们并不知道有没有降级，多写一个字都是猜）；只有带 `degradeReason` 时才插那一行。
- **测试 16 条**（四条各可区分 / 四条互不相同 / 结论承诺 / 阶梯自证 / 行序与位置 / 三条否定面 / 文案纪律 / zh+en / 同源护栏）+ **5 根单测变异探针** + **1 根真机 PTY 变异探针**（删掉 notice 行重建 dist ⇒ S2 精确红在 ④，其余三条仍绿）。双环境 **177 文件 / 2665 用例**全绿。

### Fixed — v5.1 T3.2：`chat --auto-low` 的开关被父命令吃掉，界面正常但**功能静默不生效**（2026-11-11）

> 事故形态：**不报错、安静地给出「功能没生效」**。用户敲了 `--auto-low`，界面一切正常、审批框照旧弹（等于白敲），而当时 `tests/cli/auto-low-option.test.ts` 只断言「不报 unknown option」——参数被接受与值被传下去是两件事。

- **根因（真机 PTY 抓到的原始形态）**：父命令与子命令注册了同名 flag 时，commander 会把 `chat --auto-low` 里的那个**解析到根命令**，子命令的 `options` 是空对象 ⇒ `chat-action options={} rootOpts={"autoLow":true}`，于是 `runChat autoLow=false`。
- **修法**：新增纯函数 `src/cli/auto-low-flag.ts#resolveAutoLowFlag`，**合并两级取值**（`subcommand === true || root === true`，判据必须是 `=== true`：`'false'` 这类字符串一律落回 `false`，fail-closed）；`src/cli/index.ts` 里两个入口**只经 `autoLowFrom` 一处**取值。
- **测试（三层，全部有牙）**：
  1. 纯函数 5 条（子命令 true / **只有根命令 true（真机形态）** / 两级都没有 / 非布尔真值 / 两级 false）；
  2. **源码护栏 3 条**（正例自证「文件读到、`autoLowFrom` 定义在」+ 两处调用点必须都在 + `not.toContain` 旧写法两种回归）——补的正是「纯函数算得对但没人调用，单测照样全绿」这个缺口；
  3. **PTY 端到端**（`scripts/pty-drive-v51.mjs` S1）：真 TTY 跑 `chat --auto-low` ⇒ 弹框**没出现** + 留痕出现 + 磁盘真的改了，本地 mock SSE 零真钱（探针 `mock 命中次数 > 0` 自证 `baseUrl` 生效）。
- **变异探针**：`autoLowFrom(options)` → `options.autoLow === true` ⇒ 源码护栏 ②③ 红；`autoLowFrom({})` → `program.opts().autoLow === true` ⇒ 同样红；复原后 sha256 逐字节一致。
- **回归**：`npm run verify` **176 文件 / 2649 用例**全绿；`LUMEN_LOCALE=en` 换环境复跑同数全绿；`npm pack --dry-run` 177 文件、无 `tests/`、无 `.tmp-*`。

### Added — 冻结护栏测试落地：`tests/cli/freeze.test.ts`（T20 遗留，26 用例），把「有没有人悄悄加功能」从人工核对变成 `verify` 会红（2026-11-07）

> 事故形态：**判定动作本身不会失败**。`docs/FEATURE_FREEZE.md` §五 写了「机械判定三条」（命令数 / `src/` 一级目录 / 冻结层文件数），但三条都靠**人去看**——没人核对的那天，冻结层多出 5 个文件也不会有任何报警。护栏的价值不在「写下来」，在「有人想扩写时它自己会叫」。

- **三层断言全部代码化**（对 `docs/FEATURE_FREEZE.md` §五 三条判据）：
  1. **冻结层文件清单双向精确相等**：`src/market/` 6 / `src/plugin/` 7 / `src/agents/` 8 / `src/lsp/` 5，逐个文件名比对（不是只数个数——改名不改数量，长度比较对改名完全失明）；与 §三 台账数字交叉校验作为「第二把锁」
  2. **`src/` 一级目录精确集合相等**：23 个，禁前缀匹配（`agent` 单数子代理与 `agents` 复数团队**并存**，用 `startsWith('agent')` 会让「删掉 `agents/`」照样绿）
  3. **注册命令集合精确相等**：真跑 `concertoai --help --all` 解析 `Commands:` 段 26 条（不读源码字面量——源码里写了个没注册的名字或反之都能被抓到）
- **7 条反向自证 + 1 条正例 + 7 个变异探针，全部三态实测**（改坏必红且**红在指定用例** → 改回必绿）：N1 塞假文件 / N2 改名（数量不变）/ N3 删文件 / N4 新一级目录 / N5 命令多一条与少一条 / N6 基线过期 / N8 隐藏目录；M1 只比数量 → N2+N6 红、M2 只查缺失 → N1 红、M3 解析恒 `[]` → 正例探针红、M4 `root` 指错返回空清单 → 抛错用例红、M5 过滤放宽到「全部忽略」→ N8 红（且全文件 17 红）、M6 冻结层归一不过滤隐藏条目 → N8 红、M7 一级目录不过滤隐藏条目 → N8 红
- **换环境实测抓到一次真实假红（本轮最有价值的产出）**：`LUMEN_LOCALE=en npm run verify` 3 红，报「`src/` 新增一级功能目录 `.concertoai-lsp-fix-*` / `.lsp-fix-itest-*`」。根因**不是**护栏逻辑错，而是它把**别的组件正在正常工作的痕迹**当成了冻结违规——LSP 的 lint 修复副本因 `biome.json` `files.includes: ['src/**']` 约束**必须**落在项目 `src/` 下（`src/lsp/diagnostics.ts`），它自己的集成用例同样如此；vitest 并行跑时这些目录短暂存在
- **修法与代价（写在代码注释里，不含糊）**：护栏**不统计以 `.` 开头的条目**（一级目录与冻结层内部两处）；代价是「`src/.` 下的垃圾目录本护栏看不见」，由 `.gitignore` 新增 `src/.concertoai-lsp-fix-*/`、`src/.lsp-fix-itest-*/` 挡住「污染 git status」，垃圾本身靠人工清理。取舍理由：隐藏目录**不是功能模块**，而**假红比假绿更早杀死护栏**——假红会让所有人当天学会「这条红了不用管」，那时护栏等于不存在
- **为什么断言逻辑留在测试文件内、不放进 `src/`**：放进 `src/` 的护栏自己也需要被护栏守护，还得算进包体积与覆盖率，而它唯一的消费者是这个测试文件。`root` 通过**参数**注入即可满足「反向自证不用污染真实 `src/`」（fixture 造在 `os.tmpdir()`，`try/finally` 清理并断言目录已消失）
- **同时修掉 7 处 lint 错误**：6 处 `lint/suspicious/noExportsInTest`（测试文件不许导出——辅助函数本来也不需要导出，注入点是参数不是模块边界）+ 1 处格式
- **回归**：`npm run verify` **167 文件 / 2463 用例**全绿；`LUMEN_LOCALE=en` 换环境复跑同数全绿；`npm pack --dry-run` 确认 `tests/` 不进包（177 文件 / 1.0 MB）
- **文档同步**：`FEATURE_FREEZE.md` §五 从「该测试至今未建立」改为「已由代码守护」+ 新增 §九 代码守护台账；`TASKS.md` 待办行改 ✅

### Fixed — CHANGELOG 的 v4.1.1 条目归档：条目散落在 `[5.0.0]` 小节内被误读成 v5.0 内容，同时校正用例数 1402 → **1404**（2026-11-07）

> 事故形态：**归类错误不报错**。v4.1.0 发布后的热修（循环依赖环崩溃 / Windows stdout 合并 / biome 摘要 / preflight 停止 / preflight P0）与对应测试小节，**缺少 `## [4.1.1]` 标题**，整块落在 `## [5.0.0]` 小节内部——任何读 CHANGELOG 的人都会以为这些 workflow 修复属于 v5.0.0，据此判断升级影响面就会误判。原本的「待 T23.2 处理」自注是**注释，不会失败**，于是一直挂着。

- **新建 `## [4.1.1] — 2026-08-17` 小节**，把 5 条 `Fixed` + `### 测试` 小节归位（正文**一行未改**，只补标题与摘要行）；删掉两条「待归档」自注
- **日期取证**：tag `v4.1.1` → `345b032`（2026-08-17 02:34）；发布 bump `a4dae3d` 02:32；热修代码 `aabde3a` 2026-08-16 00:11 ⇒ 取**发布日 2026-08-17**
- **用例数校正 1402 → 1404**（两条独立路径同值）：① `### 测试` 自己写着「P0 追加 2 用例」，1402 + 2 = 1404；② tag 提交标题即「verify **1404**」，且与 `[5.0.0]` 发布门描述「v4.1.1 为 117 文件 / 1404 用例」一致。原 1402 是热修阶段中间值（相对 4.1.0 的 1390 是 +12，最终是 +14）
- **校验脚本三态自证（临时脚本，跑完即删）**：顺序（`4.1.1` 在 `5.0.0` 与 `4.1.0` 之间）/ 残留（「待归档」等 3 个串清零）/ 归类（`pty-drive-p0` 等 3 个特征串已移出 `5.0.0`）全 PASS；数字断言配**反向自证**（内存中改回 1402 ⇒ 断言必须翻红，实测翻红）——过程中两次假红/空转都被这条探针抓住：① 粗粒度断言（同时含「1402」与「基线校准」）把正确内容判红；② 改坏逻辑本身没匹配到 Markdown 粗体 `**1404**`，导致探针空转、正向 PASS 却毫无证明力
- **顺带发现工具事故（已落踩坑记录）**：`search_content` 的 `path` 传**单个文件**时静默返回 0 命中（`path='CHANGELOG.md'` 搜 `4.1.1` → 0，`path='.'` → 12 处；第二个独立样本 `docs/FEATURE_FREEZE.md` 搜「冻结」同样 0）。差点据此断言「CHANGELOG 里没有 v4.1.1、看板描述过期」

### Fixed — K15 后续①：flash 输出价一手核价订正（4.5/9 → **4/8**），并修掉三处「不会失败的测试」使它不再掩盖真回归（2026-11-05）

> 两层问题：① **价格表第三行从来没被核过**——2026-10-27 那次订正只核了 flash 的「缓存命中」与「输入」两行，输出价按任务书原值 4.5/9 保留下来了（ADR-038 原文写的是「用户未提出订正」，「未提出」被当成了「核对过」）；② 顺手做全量验证时发现 `verify` 在这台机器上**每次随机红 2~4 条**，且**每次红的不是同一批** —— 这意味着「全绿」已经失去意义，真回归会被噪声淹没。

- **价格订正（一手来源）**：程序化抓取官方定价页 <https://api-docs.deepseek.com/zh-cn/quick_start/pricing>，实测 flash 输出价为 **4 元 / 8 元**（空闲/高峰），代码里是 **4.5 / 9**（**偏高 12.5%**，即成本被高估）。pro 三项与缓存/输入价均与代码一致
  - 交叉校验：官方脚注「空闲档价格是高峰档的一半」在 `4/8` 与 `13.5/27` 两组上都成立（两组同时验证，避免「只看一列就以为对上了」）
  - 连带变化（全部按实算重算，不是手改）：flash 示例用量成本 `0.00948 → 0.00888` 元；flash→pro 倍率 `3.67 → 3.92`（显示为 **3.9 倍**）；`doctor` 月成本预估 `5.69 → 5.33`
- **用户手册示例块同步**：`user-guide.md` 的 `/model` 输出块由 `executeModelCommand({ type: 'status' })` **实跑抓取**后替换，并顺带修掉**三处同时过期**的内容（价格还是 2026-10-27 订正前的 1.5/4.5/0.05、上下文写 128,000、倍率写 3.0）
- **修「不会失败的测试」（三类，全部实测复现过假红）**：
  1. `commander-errors.test.ts`：每条用例 spawn 真实 Node+tsx 进程（`runBoth` 起两次），vitest 默认 `testTimeout=5000ms` 在 166 文件并发下不够 ⇒ 显式提到 **30s**（单条最慢实测 12.9s，留一倍余量）。**只放宽等待，不放宽断言**
  2. `lsp/diagnostics.test.ts` 的 `biomeFixEdits` 组：真起 `npx biome` 子进程（单跑 2447ms），同样显式 30s
  3. `observable/audit.test.ts` 性能基准：原断言「5 次平均 < 10ms」在并发抢占下必然抖。改 **best-of-3 取最快单条** —— 真回归（写入路径变慢）时最快那次也会超 ⇒ **仍有牙**；调度抢占时其他轮次正常 ⇒ 不红。**刻意不用 `retry`**：重试会把「偶尔真的坏」也刷成绿
- **为什么这三条必须修而不是「记一笔 flaky」**：实测三次全量的失败子集各不相同（`commander-errors` / `lsp` / `spinner` / `audit` 轮着来），单跑全过 ⇒ 是资源竞争。但**红灯一旦不可信，真回归就没有信号了**。修完后连续两次全量（zh + en）稳定全绿
- **变异自证（改过的性能断言必须证明还咬得住）**：在 `AuditLogger.append` 里插 20ms 忙等 ⇒ 该用例红，诊断信息为「最快单条 **19.883ms** 仍超 10ms（各轮均值：31.38 / 27.87 / 30.31）」；恢复（sha256 `cf043275` 核对）⇒ 5 绿
- **测试连带更新**：`models` / `auto` / `providers` / `slash-model` / `balance` 共 **5** 个文件的断言与注释按新价重算。`tier-label.test.ts` **刻意未动**——它守的是「`models.ts` 不含『高峰价/空闲价』字面量」（D89），本轮我在 `models.ts` 里新增的注释恰好含这两个词，正确处理是**改注释措辞、不动护栏**（护栏若为让被测对象通过而放宽，就等于没有护栏）
- **回归**：`npm run verify` **166 文件 / 2437 用例**全绿；`LUMEN_LOCALE=en` 同数全绿
- **决策**：ADR-038 补充「一手核价订正记录」

### Security — C6：依赖审计由 6 条漏洞归零（`zod` 升级 + 三条传递依赖 `overrides` 锁定 + 版本底线护栏），并纠正「依赖会被打进 dist」这一假陈述（2026-11-05）

> 事故形态有两层：① **运行时直接依赖带 high 漏洞**（`zod 4.4.3`，GHSA-mrhx-c7xc-m3w5，验证超大受限集合时内存耗尽）；② 更麻烦的是**文档在替我们撒谎**——README 与 `THIRD_PARTY_NOTICES` 都写着「tsup 把运行时依赖打包进 `dist/`」，据此推出「漏洞会随包到达用户」。实测这条推断的**前提是假的**：产物里是 `import { z } from "zod"`（external），运行时从用户自己的 `node_modules` 解析。**同一件事，两个相反结论，取决于哪句是真的**——所以本轮先用探针把它测出来，再改文档。

- **升级（直接依赖）**：`zod` `^4.4.3` → **`^4.6.7`**（实装 4.6.7）、`vitest` `^4.1.10` → **`^4.1.12`**（实装 4.1.12）
- **锁定（传递依赖）**：只升 vitest 修不掉剩余 3 条 high —— `vite 8.2.1`（`>=8.2.0 <=8.2.3` 受影响）由 vitest 的 `^6||^7||^8` 范围解析而来，不会自动踩到修复版。改用 `package.json` 的 `overrides`：`vite ^8.2.4` / `nanoid ^3.3.18` / `source-map-js ^1.2.2` ⇒ 实装 `vite 8.3.6` / `nanoid 3.3.20` / `source-map-js 1.2.2`
- **结果**：`npm audit` **found 0 vulnerabilities**（原 4 high + 2 moderate）
- **`npm install` 的两处坑（都是 npm 自身 bug，不是我们的配置错）**：① `npm audit fix` 直接 `Cannot read properties of null (reading 'edgesOut')`；② 显式 `npm install vitest@^4.1.12` 撞同一个 `edgesOut` 崩溃，加 `--legacy-peer-deps` 后成功。**这条路必须写进文档**，否则下一个人会以为是 lockfile 坏了
- **新增护栏 `tests/cli/dependency-audit.test.ts`（6 条）**：把「已知漏洞的最低已修复版本」钉在仓库里（zod 4.6.6 / vitest 4.1.12 / vite 8.2.4 / nanoid 3.3.18 / source-map-js 1.2.2），**声明 / override / 实装三处都查**——`npm audit` 只反映当下 advisories 快照，拦不住有人把 `zod` 写回 `^4.4.3`
- **阶梯自证 + 变异探针（这条用例自己也要被验证）**：`compareVersion('4.4.3','4.6.6') < 0`（否定面）+ `('4.6.6','4.6.6') === 0` + `('4.6.7','4.6.6') > 0` + 位权样本 `^4.10.0 > 4.6.6`（字符串比较会判反）；解析失败**抛错不静默**（`workspace:*` / `latest`）。变异（逐位比较 → 恒 `return 0`）⇒ **1 红 / 5 绿**，而**不是**「底线断言也红」——`>= 0` 在恒 0 下照样成立，所以真正有牙的只有阶梯那一组。这个「1 而非 2」的实测差异已写进用例注释，防止后人误以为有 6 条守着而删掉阶梯
- **文档纠正（两处假陈述）**：`scripts/gen-third-party-notices.mjs` 的说明段 + 生成的 `THIRD_PARTY_NOTICES.md` 改成「`dependencies` 保持 external，只有表内传递依赖被打进 `dist/`」；README 状态行改为「`npm audit` 0 漏洞（2026-11-05 实测）+ 复核请自行运行 `npm audit`」，并补上「产物为 external import」这一实测事实
- **探针通电（防「全绿但没测」）**：临时把 `node_modules/zod` 改名 → `dist/cli/index.js --version` 直接 `ERR_MODULE_NOT_FOUND: Cannot find package 'zod' imported from dist/chunk-*.js`，改回即恢复 `5.0.0`。**没有这一探针，「external」只是我从 import 语句推测出来的**——而本轮结论正建立在它上面
- **回归**：`npm run verify` **166 文件 / 2437 用例**全绿（基线 165 / 2430，+1 文件 +7 用例：`dependency-audit` 6 + `third-party-notices` 1）；`LUMEN_LOCALE=en` 换环境复跑同数全绿
- **决策**：D92

### Fixed — C3：空目录跑 `review` 第一反馈是「未检测到 API Key」，而不是「这里没东西可审」（🟢，2026-11-05 修复）

> 事故形态：**把「没用」和「没配」两个问题混成一句**，且混反了顺序。用户在空目录 / 非 git 目录里敲 `review`，第一眼看到的是三种配置 Key 的长引导；配完 Key 回来一跑，才发现真正的问题是「这个目录不是 git 仓库，没有可审查的改动」。白折腾一轮，且引导本身没错——错的是**说的时机**。

- **根因是顺序，不是文案**：`review` 入口有一句 `needsVerbApiKey(runtime) ? await getApiKey() : runtime.apiKey`，而 `getApiKey()` 在缺 Key 时**打印完整引导并 `process.exit(1)`**——它在「审查范围」判定之前就把进程结束了，于是 `runReviewCommand` 里那套「不是 git 仓库 / 没有改动」的分支**永远轮不到执行**
- **修法：判定顺序收敛到命令内一处**（范围 → Key），入口只负责把运行时递下去。`src/cli/index.ts` 的 review 块不再判 Key（源码护栏：该块代码里出现 `getApiKey` 即红，同时用 `fix` 块作正例对照证明护栏没空转）
- **缺 Key 时仍给完整引导**：`runReviewCommand` 在「真东西可审 + 缺 Key」时打印 `needsApiKey` + `buildMissingApiKeyGuide`（v5.0 T1 三种配置方式），且**只对 `deepseek` 打**——那段引导里的 `DEEPSEEK_API_KEY` / `provider auth deepseek` 对 openai / 自建网关用户是错误指向（K14 同一条纪律）
- **真进程实测（隔离 `HOME` + 显式 `LUMEN_LOCALE=zh`）**：① 空目录 `review` → `❌ 当前目录不是 git 仓库…` + `💡 请显式指定要审查的路径`、exit 1、**stderr 零 Key 引导**；② `review src/cli/review.ts`（有范围、无 Key）→ 范围行 + `❌ 审查需要 API Key…` + stderr 完整三种配置方式、exit 1（不假审查）
- **测试**：`tests/cli/review.test.ts` +4（① 非仓库不 Key、② 无改动不 Key、③ **正例对照**：有东西可审时 Key 提示与完整引导仍在——否则前两条的「不出现」可能只是引导整段丢了、④ 源码护栏）；**`tests/e2e/missing-key.test.ts` +2**（★ 真进程 + 换 cwd 到非 git 空目录：stdout 是「不是 git 仓库」、stderr 零 Key 引导；★ 正例对照：给显式范围后 Key 提示与完整引导照常出现）
- **变异自证**：把缺 Key 判定插回范围判定之前（复刻旧入口顺序）⇒ `review.test.ts` ①②③ **3 红 / 48 绿**，`missing-key.test.ts` **2 红 / 2 绿**、源码护栏 ④ 仍绿（说明变异打在目标分支上、不是把整块打烂）；复原（sha256 `8f95317f…` 逐字节核对）⇒ 51 + 4 全绿
- **回归**：`npm run verify` 全绿 **165 文件 / 2430 用例**；`LUMEN_LOCALE=en` 换环境复跑同数全绿
- **本轮复核中抓到的两处自我问题（已修）**：① 并行体留的变异探针脚本 `.tmp-mutate-c345.mjs off` 会用**旧备份**覆盖当前文件（恢复后 sha 从 `516da078` 变成 `293f8e5b`，丢掉中间改动）——恢复基准必须是「变异前那一刻的哈希副本」，不能是更早的备份；② 新 e2e 第一版漏给 tsx 传脚本路径（`tsx <脚本> [参数]`），于是 tsx 把 `review` 当脚本 → `ERR_MODULE_NOT_FOUND` + exit 1，而 `expect(code).toBe(1)` **照样通过**——弱断言在进程没跑起来时会假绿，真正抓出它的是下一条「stdout 必须含『不是 git 仓库』」
- **决策**：D91

### Fixed — C4：0 问题时审查报告「📊 汇总」只剩两行表头（🟢，2026-11-05 修复）

> 事故形态：**看起来像渲染坏了**。`ReviewerEngine.formatReport` 的汇总表只列「有问题的维度」，于是最理想的结果（9 维全干净）恰好输出成两行表头，用户分不清「没问题是好事」还是「报表没生成出来」。

- **三种态必须分开说**（与 K16「没审到 ≠ 没问题」同一条纪律）：① 有问题 → 照常出表；② 0 问题且**审完了** → `✅ 9 个维度均无问题（无需汇总表）`，不出表头；③ 0 问题但**没审完** → `⚠️ 没有可汇总的问题，但审查未完成（见上）——不代表 9 维都干净`
- **为什么第 3 态不能省**：只写「9 维均无问题」会把 K16 修好的「没看 ≠ 干净」重新改回假绿；第 3 态就是这条修复的反向护栏
- **测试**：`tests/reviewer/engine.test.ts` +3（三态各一条，其中 ① 是「改 0 问题分支不许动正常渲染」的正例兜底）
- **变异自证（本轮亲手复核）**：把 0 问题分支关掉（`=== 0` → `< 0`）⇒ **3 红 / 45 绿**——除新增的 ②③ 两条外，**连既有的「空报告 → 显示无问题」也红了**（这条既有用例断言的正是「0 问题时的渲染」，说明它不是旁观者，而是真的守着这个行为）；复原（sha256 `516da078…` 逐字节核对）⇒ 48 绿
  > 并行体原稿此处写的是「②③ 2 红、① 仍绿」，与实测差一条。**这类数字必须自己跑一遍再落笔**——「别人跑过」不是证据链的一环。
- **决策**：D91

### Fixed — C5：未完成行的 detail 内嵌整段响应体 JSON，截到 160 字仍读不完（🟢，2026-11-05 修复）

> 事故形态：**用户最需要读懂的那一行，恰好最难读**。审查未完成时每行长这样——`认证失败（API Key 无效或已过期）（DeepSeek API 请求失败（HTTP 401）: {"error":{"message":"…","type":"authentication_error","param":null,"code":"invalid_request_error"},"request_id":"…"}）`：括号套三层，而这一行正是决定「下一步查 Key 还是查网络」的依据。

- **修法**：`src/reviewer/dimensions.ts` 新增纯函数 `extractJsonErrorSummary()` —— 认出「JSON 对象 + `message` 是字符串」的错误响应体，只留 `error.message`（或顶层 `message`）+ 唯一有排查价值的短字段 `request_id`；`condense()` 改为**先压 JSON 再按 `CONDENSE_LIMIT`(160) 截断**（顺序不能反：先截断的话预算会被 `type`/`param`/`code` 这些噪音吃光，真正原因反而被切掉）
- **提炼失败一律回落原文**（返回 `undefined`，绝不返回空串）：不认识的形状（数组 / 无 `message` / `message` 非字符串 / 空白 / 截断伪 JSON）宁可给长原文，也不能把原因整段吞掉——「解析失败」比「JSON 长十倍」更糟
- **测试**：`tests/reviewer/engine.test.ts` +6（正例两条：`error.message` + `request_id`、顶层 `message`；**否定面七条**：纯文字 / 半结构化 / 截断伪 JSON / 无 message / 数组 / 空白 message / 数字 message → 一律 `undefined`；「有牙」一条：结构噪音消失 + 原因与 `request_id` 留下 + 长度 <100 字；兜底一条：不可解析输入仍按 160 字截断）
- **变异自证**：把 `condense` 里的 `extractJsonErrorSummary(oneLine)` 换回 `undefined`（= 旧行为）⇒「有牙」那条 **1 红**；复原（sha256 `9af5c675…`）⇒ 48 绿
- **决策**：D91

### Fixed — C1：未知命令/未知选项走 commander 英文报错，且把「命令名不存在」说成「参数太多」（🟡，2026-11-04 修复）

> 事故形态：**新用户最高频的失败路径，是全产品唯一没被 i18n 覆盖的一面，而且归因反了**。同一条命令的 `--help` 是中文，撞错时却全英文——用户会先怀疑「是不是我不懂这个工具」，而不是「命令名敲错了」。

- **现象**（真进程，zh 默认环境）：`concertoai bogus-xyz` → `error: too many arguments. Expected 0 arguments but got 1: bogus-xyz.`；`concertoai --bogus-opt` → `error: unknown option '--bogus-opt'`。三条问题：① 全英文（违背「中文优先」定位）；② **说反了原因**（根命令有默认 action，命令名写错会落进 root 实参，commander 只能报「参数太多」，用户会以为自己少敲了语法）；③ 无下一步（不提示 `--help`、不列可用命令、无「你是不是想输入 x」）
- **事实与措辞分离**（`src/cli/cli-errors.ts` 新增，与 K17 的 `fatal-report.ts` 同构）：`CommanderError.message` 是**事实来源**，只解析不改写；`renderCliError()` 是唯一渲染出口，`configureOutput` / `exitOverride` 只在 `src/cli/index.ts` 挂一次
- **八类 code 逐一映射**（`unknownCommand` / `unknownOption` / `excessArguments` / `missingArgument` / `optionMissingArgument` / `missingMandatoryOptionValue` / `conflictingOption` / `invalidArgument`），`help` / `version` 视为成功路径只透传退出码（`--version` 仍 0、`help({error:true})` 仍 1）
- **归类修正**：**顶层**多余参数按「未知命令」渲染（`退出：没有这个命令：bogus-xyz` + 建议），**子命令**多余参数仍说清期望/实收（`run` 真的参数给多了）——同一个 `excessArguments` code 两种事实分开说
- **建议自己算**（`suggestSimilar()`，Damerau–Levenshtein，不复用 commander 内部实现）：阈值经**真机校准**为「距离 ≤2 且相似度 >0.5」。初版照抄 commander 的 ≤3 时，`bogus-xyz` 被建议成 `balance`、`--bogus-opt` 一次给三个候选——**乱猜比不猜更坏**；收紧后 `docter → doctor` / `chek → check` / `--providr → --provider` 仍命中，而乱敲词老实说「查看用法」
- **不吞事实**：未知 code 或 commander 改了措辞 → 回落原文，**宁可英文，不许空白**；候选**只取顶层选项**——`CommanderError` 不携带「哪个命令报的错」这个事实，给子命令乱建议选项是误导
- **挂载时机坑（实测踩到）**：`configureOutput` / `exitOverride` 必须写在**注册任何子命令之前**——commander 在 `.command()` 时复制父设置快照，写在文件末尾会变成「根级中文、子命令英文」的一半一半（很像「某些 code 没映射」，实则是时机）
- **测试**：`tests/cli/cli-errors.test.ts`（22，纯函数矩阵：形态判断 / flags 收敛 / 建议算法**否定面 + 相似阶梯** / 八类 code 的 zh 文案 / 未知 code 回落 / 退出码透传 / en 零 CJK 且**同用例先自证 zh 有 CJK**）+ `tests/cli/commander-errors.test.ts`（12，真进程 tsx + 隔离 `HOME` + 显式 `LUMEN_LOCALE`：七种错误形态 zh 中文、en 零 CJK、退出码恒 1；`--version` / `--help` / 子命令 help 仍 0）
- **回归**：`npm run verify` 全绿 **165 文件 / 2416 用例**；`LUMEN_LOCALE=en` 换环境复跑同数全绿
- **决策**：D90（CLI 参数错误也是「给用户看的文案」）；踩坑：`docs/09-踩坑记录/2026-11-04-编辑距离漏加一导致建议乱猜.md`

### Fixed — C2：`-V, --version` / `-h, --help` 两行说明混英文（🟡，2026-11-05 修复）

> 事故形态：**中文模板中间夹两句英文**。主 help 与**所有子命令** help 的末尾都是 `-V, --version  output the version number` / `-h, --help  display help for command` —— commander 默认串，不影响可用，但破坏「全中文」一致性，且是用户第一次接触工具时看到的东西。

- **修法**：`.version(VERSION, '-V, --version', t().cli.versionOption)` + `.helpOption('-h, --help', t().cli.helpOption)`；zh/en 词典各 +2 键（zh `输出版本号` / `显示帮助`；en 保留 commander 生态措辞 `output the version number` / `display help for command`）
- **必须在注册子命令之前**：`.version()` / `.helpOption()` 走的是与 C1 同一个 `copyInheritedSettings` 时机，挪到文件末尾 ⇒ 子命令仍是英文。护栏用 **`plugin --help`**（子命令级）断言中文，专门挡这种「主 help 改好了、子命令没跟上」的退化
- **测试**：`tests/cli/help.test.ts` +3（zh 两行来自字典且不残留英文；子命令 help 也中文；en 下保留英文原文——作 zh 否定断言的正例自证，否则「字典没生效、模板兜底」两种状态分不清）
- **实测**（真进程，`LUMEN_LOCALE` 显式钉死）：zh `-V, --version  输出版本号` / `-h, --help  显示帮助`（`plugin --help` 同）；en 保留原文；两语言 `--version` 均 exit 0
- **回归**：`npm run verify` **165 文件 / 2416 用例**全绿；`LUMEN_LOCALE=en npm run verify` 同数全绿

### Fixed — K18：`en` 下价格档位标签仍是中文（🟢，2026-11-03 修复）

> 事故形态：**模板全英文，唯独中间夹一个中文词**。`LUMEN_LOCALE=en` 时 `concertoai balance` 打出 `📊 Current DeepSeek V4 Flash 空闲价: input ¥1/M · cache hit ¥0.02/M · output ¥4.5/M` —— 一眼看去像「漏译一处」，实为**文案住在价格层**：`tierLabel()` 是 `src/model/models.ts` 里写死的中文三元表达式，被 5 个渲染点共用，而它与 locale 毫无关系。

- **单一来源迁移**（D89）：`tierLabel()` 从 `src/model/models.ts` 迁到 `src/i18n/index.ts`，zh/en 词典各新增一段 `tierLabel: { peak, offpeak }`（zh `高峰价` / `空闲价`；en `peak hours` / `off-peak hours`）。`models.ts` 保持**零 i18n 依赖**——它只谈「价格与档位的事实」，不谈「怎么说」；`i18n` 侧用 `import type { PriceTier }` 单向类型引用（编译期擦除），不产生运行时环
- **一处实现、四处受益**：`balance` / `/model` 状态 / `auto` 预设引导 / TUI 状态条统一从 i18n 取档位词，随 locale 一致切换（不新增第二份文案）
- **顺带修**：zh 模板 `📊 当前{model} {tier}` 补空格 → `📊 当前 DeepSeek V4 Flash 空闲价`（en 侧本来就有空格，只有中文侧粘在一起）
- **测试**：新增 `tests/i18n/tier-label.test.ts`（12 条）——zh/en 双语矩阵、en 整行**零 CJK**（**同一用例内先自证 zh 侧确有 CJK**，否则「空字符串」也满足无 CJK）、切 locale 立即生效（不缓存旧值）、`/model` 与 auto 引导同步跟随、源码护栏三条（`models.ts` 不得再出现 `高峰价/空闲价`、不得 `import '../i18n'`、四个调用点不得再从 `model/models` 取 `tierLabel`）+ **三条反向样本**自证护栏有牙；`tests/cli/balance.test.ts` 增 en 用例；**存量 zh 断言一条未改**（`setLocale` 在 `afterEach` 复位，AGENTS 全局状态隔离）
- **回归**：`npm run verify` 全绿 **163 文件 / 2379 用例**（基线 2367，+12）；`LUMEN_LOCALE=en` 换环境复跑同数全绿
- **未纳入（逐条挂账）**：`/model` 整段中文、`src/model/auto.ts` 整段中文、`StatusBar` 拼接串里的 `约` / 全角括号 / `元` —— 本轮只让**档位词**跟随 locale；一次改两个范围会让 verify 红了分不清是谁的锅

### Fixed — K17：端点点不通时被渲染成「程序崩溃 + 堆栈」（🟡，2026-11-02 修复）

> 事故形态：**把「你的配置/网络问题」呈现成「程序崩了」**。配了自定义端点（企业代理 / 自建网关 / Ollama）而端点连不上时，`concertoai run` 的用户看到的是 `[ConcertoAI] 未处理的 Promise 拒绝，详情见 ~/.concertoai/crash.log` + `TypeError: fetch failed` 的 undici 堆栈，**stdout 一个字都没有**，也没有一句说明「连不上哪个端点」——用户会去查软件 bug，而真实原因是自己配的 `baseUrl` / 网络 / 代理。

- **网络层错误归一**（`src/model/client.ts` 新增 `EndpointUnreachableError` + `normalizeFetchError()` / `isNetworkFailure()`）：`fetch` 的失败原因藏在 `cause` 链里（`ECONNREFUSED` / `ENOTFOUND` / `bad port`），现在统一归一成带事实字段（`url` / `baseUrl` / `detail`）的单一类型，`streamChat` 两处（首字节前失败、流中中断）都是这个唯一归一点；判据三层（`cause` 链错误码 / **整条 `cause` 链 message 特征串** / 已是归一类型），**刻意不收裸 `TypeError`**——程序 bug 不该被说成「你端点配错了」
- **重试语义不变**：`isRetryable` 改认归一类型（网络失败仍 `maxRetries = 2` → 共 3 次请求）；归一后还以 `TypeError` 出现的只剩程序 bug，不再对 bug 重试（旧逻辑「见 TypeError 就重试」= 把失败拖慢 3 倍）
- **措辞单点化**（`src/cli/fatal-report.ts` 新增 `describeFatalError()`）：可归因的外部失败（端点不可达 / 连接超时）→「连不上哪个端点 + 底层原因 + 下一步」、**不打堆栈也不提 crash.log**；其余（含 `ApiError`、未知异常）→ 消息 + 堆栈 + crash.log（行为与旧版一致）。模型层只带事实、人话在 CLI 层按 locale 渲染
- **入口一律兜底**（`src/cli/index.ts`）：`run` / `plan` 补包 `safeAction`（此前 7 个打模型的入口只包了 5 个，这两个的异常会以 `unhandledRejection` 落到 crash-handler）；兜底前缀 `errors.commandFailed` 入字典（此前硬编码中文，`LUMEN_LOCALE=en` 用户拿到「命令执行失败: Cannot reach…」中英混排）
- **测试**：`tests/model/client-network-error.test.ts`（12，含 **bad port 形态** 与「程序 bug 的 TypeError 不重试」）、`tests/cli/fatal-report.test.ts`（7）、`tests/e2e/endpoint-unreachable.test.ts`（4，真进程 spawn + 隔离 `HOME`）
- **回归**：`npm run verify` 全绿 **162 文件 / 2367 用例**（基线 2344，+23）；`LUMEN_LOCALE=en` 换环境复跑全绿。真端到端（假 Key + `127.0.0.1:59999` 死端口 + 隔离 `HOME`）`run` / `plan` 退出码 1、stderr 含完整 URL、无 `TypeError` / `at async` / `crash.log` / 「软件缺陷」，`crash.log` 未被创建；en 环境整段无 CJK（并反向自证 zh 下有中文）
- **踩坑**：`docs/09-踩坑记录/2026-11-02-端点不可达被渲染成程序崩溃.md`（归一只认 `cause.code` 漏掉 `bad port`；e2e 的 `shell: true` 重新分词让用例变成测参数解析）；决策 D88

### Fixed — K14：三个花钱动词静默换端点（🟡，2026-10-31 修复）

> 事故形态：**配置被静默忽略，钱花在别处**。用户在 `config.providers.deepseek.baseUrl` 里配了企业代理 / 自建中转 / Ollama 网关后，`chat` / `run` / `plan` 走配置的端点，而 `review` / `commit` / `fix` 仍打 `api.deepseek.com` —— 要么 401，要么按官方价**真花钱**，且 K15 新加的成本回执会据此报出「不是这笔账」的金额（本地 Ollama 真实成本 0，回执写「≈¥0.06」）。

- **端点/模型/Key 单点解析**（`src/cli/provider-runtime.ts` 新增 `resolveVerbRuntime` / `resolveVerbClient` / `buildVerbClient` / `needsVerbApiKey` / `isOfficialDeepSeekEndpoint`）：三个花钱动词不再各自 `new DeepSeekClient({ apiKey })`（那行**不传 `baseUrl`**，缺省就落回官方端点）；解析复用既有 `resolveRuntimeProvider`，**不写第二套优先级**；只有 `deepseek` 走 `resolveModel()` 模型表校验（否则 `gpt-4o-mini` / `llama3` 会被「未知模型」`process.exit(1)` 挡死）
- **入口只解析一次**（`src/cli/index.ts`）：`fix` / `commit` / `review` 先 `resolveVerbRuntime()` 再向下传 `runtime`（`loadConfig` 有副作用，一个命令读两次＝提示打两遍）；`review` 改为**先解析端点、再判 Key**（此前一上来就 `getApiKey()`，`defaultProvider=ollama` 的用户「端点配对了也轮不到验证」）；三动词补透传全局 `--provider`（此前它们压根不看它）
- **成本回执区分端点**（`src/cli/usage-line.ts` + `src/i18n/{zh,en}.ts`）：非官方端点追加「（自定义端点：金额按 DeepSeek 公开价估算，非账单）」——否则 K15 修好的「诚实成本」在自定义端点下立刻退回假话
- **文案纠偏**：网络不可达的「下一步」不再写死「确认代理可达 api.deepseek.com」（会把自定义端点用户引到错误地址），改为「你配置的端点（默认 api.deepseek.com）」
- **护栏**（`tests/cli/verbs-guard.test.ts` 护栏四）：三个动词源码里不许再出现 `new DeepSeekClient`；入口必须恰好三次 `resolveVerbRuntime` 且把 `runtime` 传下去；四动词 `recordVerb` 一个都不许少（同轮改入口时 `recordVerb('review')` 曾被误删且**没有任何测试会红**，已补回）。否定式护栏均配反向样本自证有牙
- **回归**：`npm run verify` 全绿 **159 文件 / 2344 用例**（基线 2310，+34）；`LUMEN_LOCALE=en` 换环境复跑全绿，并自证注入真被读到（`--help` 第 3 行随 locale 切英文）；真端到端（假 Key + `baseUrl=127.0.0.1:9` + 隔离 `HOME`）`review` 输出 `fetch failed`、无 `401` / `request_id`，失败归因显示「你配置的端点」

### Fixed — K15：成本熔断判据失效（🔴 纪律级，2026-10-31 修复）

> 事故形态：**闸门安静地失效，不报错**。手工测试脚本以「跑前余额 − 跑后余额」当花费判据，而 `balance` 接口只有 2 位小数、结算还有延迟 → 场景刚跑完时差额恒为 `¥0`，于是「单场景超 ¥1 立刻停」在真正超支时**一次都没响**（实测 `--only=7` 真花 ≈¥2.11，脚本打印「差 0」）。

- **计量：`usage` 在 `DeepSeekClient` 单点捕获并就地计价**（`src/model/usage-tally.ts` 新增）：`UsageTally` 按**本次请求的模型 + 时刻**复用 `costFor` 计价（不新增价格表、跨高峰/空闲档不串价），覆盖 `loop` / `reviewer/autofix` / `core/commit-message` / `loop/self-heal` **四条花钱链路**（它们共用同一 client 实例，故无需每条链各自透传）；`UsageTotals.measured` 把「花了 0」与「量不到」分开，未知模型 `priced: false` 只当金额下限
- **可见：三个花钱动词各打一行成本回执**（`src/cli/usage-line.ts` 新增，`review` / `commit` / `fix` 共用唯一渲染入口）：`💰 本次消耗：N 次调用 ｜ 输入 A / 输出 B tokens ≈ ¥C`，金额 6 位小数（一次子代理调用 ≈¥0.0002，2 位小数看不见）；拿不到 usage 时输出「本次未能统计消耗，费用未知」——**绝不用 ¥0 冒充「这次没花钱」**
- **闸门有牙：判据改为「CLI 自报成本」，且不可度量即 fail-closed**（`scripts/lib/cost-gate.mjs` 新增 + 两个驱动脚本）：删掉 4+6 处余额差记账，只有「本次消耗」行是权威读数，余额降级为**事后量级对账**；读不到 / 含未计价模型 / 金额 NaN **一律停手**（旧口径把「量不到」当成「没花钱」发了一张免检通行证）。闸门抽成纯函数后，「有没有牙」变成 `npm test` 可复现的 18 条断言（含注入阈值 ¥0.0001 与 ¥999 的正反自证），不花一分钱
- **真 Key 实测（2026-10-31）**：`real-key-t233.mjs` **23 断言全 PASS**——场景 6 本地累加 **¥0.001255** / 余额即时差 **¥0**；场景 7 本地累加 **¥0.118300**（review ¥0.0595 + `--fix` ¥0.0588）/ 余额即时差 **¥0.02**，约 10 分钟后重读追到 **¥0.09**。即：旧口径下这场花了 ¥0.1183 的运行，看起来是「花了 2 分钱甚至 0」。
- **回归**：`npm run verify` 全绿 **2310**（v5.0.0 基线 2254，+56）；`LUMEN_LOCALE=en` 换环境复跑全绿（并自证 `balance` 输出随 locale 切英文，注入确实被读到）
- **未纳入**：`--fix` 的「最多修 N 条」硬上限属 **K13**（事前油门限制），仍挂 `TASKS.md` 待裁决

## [5.0.0] — 2026-10-30

> **定位换挡**：从「能改代码的黑盒引擎」到「**敢让你用来改生产代码的个人超级 CLI**」——v5.0 的每一处改动都在回答同一个问题：怎么让用户**看得见、拦得住、说得出理由**。对外一句话定位、审批前告诉你风险在哪、拒绝后能复盘、审查不完整绝不冒充通过。（哲学换挡说明见 `docs/02-架构设计/ARCHITECTURE.md` §1 与 D68-D85）
>
> **无破坏性变更**：v4.x 的 `config.json` / 会话 JSONL 格式**完全兼容**，升级即用，无需迁移动作。本版本以「增量能力 + 假绿缺陷修复」为主。
>
> **发布门实测**：`npm run verify` 全绿（**155 测试文件 / 2254 用例**，v4.1.1 为 117 文件 / 1404 用例）；`LUMEN_LOCALE=en` 换环境复跑全绿（进程级全局状态隔离）；`bench` 8/8 达标（审批 P95 16.11ms / 预算 150ms）；真实 401 探针、真 Key `doctor`、PTY 审批、`--fix` 端到端均实跑取证（8 场景 124 PASS / 1 FAIL，唯一 FAIL 已在发布前修复为 K10）。
>
> **依赖审计（如实声明，不声称 0 漏洞）**：`npm audit` 实测 **4 high + 2 moderate**，其中运行时直接依赖 `zod` 需 ≥4.6.6、开发依赖 `vitest` 需 >4.1.10；依赖**不打进 tarball**，用户安装时解析到已修复版本，受影响的是本仓库 `node_modules` / lockfile，已记录待升级（`TASKS.md` C6）。

### Fixed — v5.0 K16：审查子代理全失败却报「✅ 未发现明显问题」（🔴 假绿，2026-10-30 修复）

> 本条是本版本**最严重**的修复：断网 / Key 过期 / 余额耗尽 / 代理不通时，`concertoai review` 会把「我没看」说成「我看过，没问题」，并给 **exit 0** —— CI 里直接放行。

- **K16 假绿（假通过）**：任一审查子代理失败，该维度问题列表为空，报告照常输出「未发现明显问题」+ 退出码 0。根因是 `engine.ts` 失败分支的**注释写着「标记为审查未完成」，代码里没有这句实现**（注释被当成了实现证据）。修法：`ReviewReport` 新增 `incomplete[]`（含 `group` / `dimensions` / `reason` / `detail`），`reason` 分 7 类（`unauthorized` / `quota` / `network` / `timeout` / `parse-failed` / `turn-limit` / `error`）——因为用户下一步动作完全取决于原因；`isReviewIncomplete()` / `incompleteCount()` / `reviewedDimensionCount()` 作为**唯一判定入口**（CLI 退出码、TUI 结论、对抗性闭环 `action` 三处共用）；`determineReviewAction` 把「不完整一律 reject」放在 severity 三档**之前**——`approve` 的含义是「我看过了」，没审完还敢 approve 就是把「没看」说成「没问题」
- **K16 修假绿时引入的崩溃（同版本内修掉）**：第一版修复用 `def.name as ReviewAgentGroup` 取维度，而子代理真名是 `review-architecture-style`、`AGENT_DIMENSIONS` 的键是 `architecture-style` → `undefined` → 只要有一条子代理失败就 `TypeError` 崩掉（比假绿更难排查）。修法：`reviewGroupOfAgentName()` 作为唯一映射入口（**取不到返回 `undefined`，绝不猜**）+ `incompleteCount()` 加 `Array.isArray` 守卫（「宁可少算一维，不许整条命令崩」）+ 花 token **之前**先校验映射（编程缺陷在付费前暴露）+ 删掉 `dimensions.ts` 里重复的维度表（防两处漂移）
- **K7 顺带修（「没有 verify 脚本」≠「测试挂了」）**：项目未定义 `verify` 脚本时，旧实现跑 `npm run verify` 得 `Missing script` → 被渲染成「❌ 失败」，读起来像「你的测试挂了」。改为**先读 `package.json`**，没有脚本就压根不跑，标 `no-verify-script`，报告显示「未运行（项目未定义 verify 脚本）」
- **顺带修误分类**：`classifySubagentFailure` 把「子代理达到 5 轮上限」归成 `network`（network 正则里有裸的「代理」二字），`turn-limit` 判定前移 + 正则改为「代理连接 / 代理不可用 / 代理不通」
- **测试（+29，全部锁「失败时是否变红」）**：`engine.test.ts` 27 条（映射正反向 / 维度计数含 `undefined` 防御 / 原因分类 8 类含边界 / `formatTestStatus` 三态 / `hasVerifyScript` 读文件判定 / 三档 severity 均 reject）+ `cli/review.test.ts` 4 条端到端（真 `ReviewerEngine` + 假 spawner：401 全失败 → exit 1 且「0/9 维已审」+「认证失败」、部分失败 → 8/9、全成功反向自证 exit 0、乱码 → `parse-failed`）。**探针通电已自证**：把 `as` 硬转放回则 3 条 e2e 立刻红

### Fixed — v5.0 T23.3 手工测试发现的三个阻塞缺陷（K10 / K1 / K2，2026-10-29 修复）

> 来源：`docs/07.11-手工测试报告-v5.0.md`（8 场景实测，¥0.88 币值成本）。这三条都属于「用户完全按提示操作仍然失败」，用户裁决**发布前必修**。
> 修复后复验：`npm run verify` 全绿（155 文件 / **2225** 用例，+16）；`doctor` 端到端 11 断言全过；`review --fix` 端到端 9 断言全过。

- **K10（`review --fix` 恒失效且原因说反）**：用户**不敲 `-m`** 时 `--fix` 一条也修不动，并把每条问题标成「未配置模型，无法生成修复补丁」——而同一进程刚刚用模型审完 9 个维度。病根是**同一个事实两处各解析一次**：审查阶段用 `options.model ?? resolveModel(undefined)`（有默认值），`--fix` 却拿到原始的 `options.model`（`undefined`）。修法：模型在命令入口**只解析一处**（`const model = options.model ?? resolveModel(undefined)`），审查与 `--fix` 共用；`FixPhaseParams.model` 从可选改为**必填**（忘了传在编译期就红）。另把「缺少客户端」与「缺少模型」两种降级原因**分开说**（`reviewer/autofix.ts`），不再用一句「未配置模型」掩盖真实原因
- **K1（`doctor` 屏幕全绿却 `exit 1`）**：迁移项把「config 现在是 v4 形态（`migrated`）」与「本机存在 `.v3.bak`（`backupExists`）」绑成 `ok = migrated && backupExists`——v4 起才装的用户、手写 v4 配置的用户同样是 v4 形态，却从没发生过迁移，凭什么要有备份？结果新用户第一次跑 `doctor` 就「全绿 + exit 1」，CI 里恒失败且日志毫无线索。修法：`MigrationIntegrity` 新增 **`everMigrated`**（证据 = 迁移写盘时留下的 `_migrated: true`），只有「**真迁过、但备份丢了**」才判失败；该行失败时**同时打 `❌`**（屏幕与退出码一起表态）；新增文案 `migrationBackupLost` / `migrationBackupNotNeeded`（不再用「备份缺失」一概而论）
- **K2（缺 Key 引导让人去验证，`doctor` 却说不认识）**：引导的「方式 ③：写入 `config.json` 的 `providers.deepseek.apiKey`」对 `chat`/`run`/`plan` 真生效，但 `doctor` 只走不带 config 回退的 `resolveApiKeyCached()` → 报「❌ API Key: 未设置」。而引导的下一步恰好是「运行 `concertoai doctor` 验证」。修法：`common.ts` 新增 **`resolveApiKeyWithConfigFallback()`**（CLI > env > active account > config.json 的**唯一链路**），`getApiKey()` / `tryGetApiKey()` / `doctor` 三处全部改用它（此前是三处各写一遍，必然打架）；新增 `keySource: 'config'` 的来源标注（`（来自配置文件 providers.deepseek.apiKey）`），并把 `doctor` 两处 Key 来源标注收敛到同一个 `keySourceNote()`；缺 Key 时的余额行改为给出三种真实生效的配置方式（不再只写 `DEEPSEEK_API_KEY`）
- **测试（+16 用例，全部锁「用户视角的失败」而非实现细节）**：`tests/cli/review.test.ts` 3 条（不传 `-m` 也拿到生效模型 / 显式 `-m` 原样透传 / **源码护栏**：`options.model ?? resolveModel` 全文件只出现 1 次且 `--fix` 不再拿原始值）；`tests/reviewer/autofix.test.ts` 2 条（缺 client 与缺 model 的 reason 必须可区分）；`tests/cli/doctor.test.ts` 6 条（新用户 exit 0 且无 ❌ / 迁过但备份丢失 exit 1 且出现 ❌ / 迁过且有备份 exit 0 / **一致性铁律**：任何 ok=false 的项输出里必须有 ❌ / `config` 来源标注 / env·account 标注不回归）；`tests/store/migration.test.ts` 2 条（`everMigrated` 真伪两态）；`tests/cli/common.test.ts` 4 条（config 回退 / 优先级不被打乱 / 哪里都没有 → `none` / 不存在·损坏·空串一律 `none` 不抛错）

### Added — v5.0 M5 T21：本地体验指标（2026-10-29 完成）

> 定位：**「v5.0 到底变好了没有」需要可度量、可复盘的数字**——审批平均耗时、拒绝率、提示采纳率、体检通过率、动词使用分布。这些数字只对用户自己有意义，所以**默认关、零上传**（ADR-049 / §4 D84）。

- **`src/core/metrics-store.ts`（新增）**：与 `reflection-store.ts` 同一套范式——JSONL + **O_APPEND** 单次追加（进程被 Ctrl+C 打断最多留半行，读取端宽容跳过并计数）、轮转防无限膨胀、读取端倒序；导出 `isMetricsEnabled` / `defaultMetricsPath` / `buildApprovalMetric` / `buildSuggestionMetric` / `buildCheckMetric` / `buildVerbMetric` / `appendMetric` / `readMetrics` / `clearMetrics` / `summarizeMetrics`（构建函数是纯函数，IO 集中在 append/read/clear）
- **四条铁律（逐条有护栏用例）**：① **默认关**（`config.metrics` 缺省 `off`，不开就**一个字节都不写**、连文件都不创建）② **零网络**（源码断言无 `fetch`/`http`/`net`/`axios`，只 import `node:fs/promises` / `node:path` / 本地路径模块）③ **不干扰主流程**（`appendMetric` 内全 `try/catch`、**永不抛错**、调用方 fire-and-forget）④ **不记内容**（事件里无文件路径、无代码片段、无提示词——只有耗时 / 决策 / 计数 / 动词名这类结构化数字）
- **开关双轨**：`concertoai config set metrics on|off` + 环境变量 `CONCERTOAI_METRICS`（非法值 fail-closed 不写盘）
- **`concertoai doctor --metrics`** 查看当前统计（`src/cli/doctor.ts`），会话内 `/metrics on|off|status`
- **测试**：`tests/core/metrics-store.test.ts` + `tests/cli/doctor-metrics.test.ts` + `tests/cli/slash-metrics.test.ts`，含「默认关时零写入」「零网络源码扫描」「写盘失败不抛错」三类护栏

### Changed — v5.0 M5 T20：功能冻结落文档（2026-10-29 完成）

> 定位：**把「不做什么」写死，防止下个版本又长回来。**（ADR-048 / §4 D83）

- **`docs/FEATURE_FREEZE.md`（新增）**：三层清单——**冻结（停扩）** = 插件市场（`src/plugin/`、`src/market/`）+ Agent 市场 + `team --parallel`（只修 bug，新功能 PR 默认拒绝）；**只修不扩** = LSP（`src/lsp/`，不加新协议方法）；**活跃** = 审批透明化 / 场景提示 / 4 动词 / 体验度量。另含**测试策略**（既有用例全保留、仅允许删「冻结功能的深层边界用例」、**边缘路径用例一个不动**）、**机械判定三条**（命令数 / 新一级目录 / 冻结层文件数）、**解冻条件**、**违反记录表**
- **`--help` 冻结标注**：`lsp` → `· 维护模式（只修不扩）`、`plugin` → `· 维护模式（停扩，只修 bug）`、`team --parallel` → `· 维护模式（停扩）`（`src/i18n/{zh,en}.ts`）
- **`ARCHITECTURE.md` 三处同步**：v5.0 状态行新增冻结说明 + §5 目录树补 `core/metrics-store.ts`、`cli/metrics.ts`（指标 CLI 胶水层）与 T5 遗留的 `core/project-scan.ts` / `core/guide-render.ts`
- **Known limitation**：T20 计划中的 `tests/cli/freeze.test.ts`（**代码级断言冻结层未扩写**）至今未建立 → 当前判定只能靠人工按「机械判定三条」核对，已记 `TASKS.md` 待办

### Changed — v5.0 T22：对外定位重写（2026-10-28 完成）

> **新定位（对外统一说法）**：**ConcertoAI —— 敢让你用来改生产代码的个人超级 CLI。**
> 终端里的 AI 开发助手，自带「风险审批」与「一键治愈」。旧说法「终端 AI 开发平台 + 守护代码」退场——把安全约束翻译成产品价值：用户真正想听的不是「我们有审批机制」，而是「你敢拿它改生产代码」。
> （决策记录：**ADR-050 / §4 D85**，2026-10-29 随 T23.2 文档收尾统一编入 `DECISIONS.md`。）
>
> **迁移说明（重要：无破坏性变更）**
> - **配置格式不变**：`config.json` schema 版本、字段名、路径（`~/.concertoai/`）与 v4.x 完全一致，**无需任何迁移动作**；
> - **会话格式不变**：既有 JSONL 会话记录仍可直接 `concertoai resume` 续接；
> - **命令与参数不变**：v4.x 的全部命令、斜杠命令、配置文件键名保持原名（改名只发生在**文案**层，不涉及任何标识符）；
> - **环境变量不变**：`LUMEN_*` / `CONCERTOAI_*` 双轨并存（向后兼容），无需改动 CI 或脚本；
> - 因此从 v4.x 升级到本版**不需要**任何手工迁移步骤，`npm install -g @concertoai/cli@latest` 即为全部操作。

- **`README.md` 首屏重写**：从「8 行发布说明堆叠」改为「一句话定位 + 3 个真实场景（`init` 双文件 / 高风险审批 / `check`+`commit`）+ 30 秒上手」；版本轨迹折叠到文末「历史版本速览（v4.0 及以前）」，**信息不丢、首屏不淹**（保留最近 1 条状态）。
- **`package.json` `description`** 与新定位一致（npm 页面首句即定位）。
- **`src/i18n/zh.ts` / `en.ts` 的 `cli.description`**：`--help` 首段采用同一定位（中文定稿原句；英文 `ConcertoAI — a personal super CLI you dare to point at production code`）。
- **修复存量缺陷：`--help` 此前完全不跟随 locale**。`setLocale()` 原先只在各命令 action 内调用（chat / run / plan / commit / fix / review / team / self-heal / lsp），而 `--help` / `--version` / 参数校验失败由 commander 在**解析阶段直接打印并退出**，根本进不到 action → 永远用默认 `zh`，`en.ts` 的英文定位文案**没有任何路径能显示出来**。现在入口在 `new Command()` 之前按 `LUMEN_LOCALE > LANG` 定一次语言（不读配置文件，保持 `--help` 即时且不打印配置告警）；命令内部原有的 `setLocale` 调用保持不变（幂等兜底）。
  - **回归护栏**：`tests/cli/help.test.ts` 新增 3 条用例——`LUMEN_LOCALE=en` 下 `--help` 首行与分段标题为英文、两变量都不设时回退中文、断言按空白归一化比对（commander 会按终端宽度折行，直接比对整串会假失败）。此前**没有任何用例覆盖英文 help**，这正是该缺陷长期未被发现的原因。

### Added — v5.0 M4 T18：`concertoai review` 命令行直达 9 维审查（2026-10-28 完成）

> 定位：**写完代码不离开终端就能审一遍**——`concertoai review` 把 TUI 里 `/review` 的能力搬到命令行，并保证**和 TUI 说的是同一套话**（ADR-047 / §4 D81）。150 文件 / 2100 用例 → **152 文件 / 2146 用例**全绿（+2 文件 / +46 用例：review 34 + verbs-guard 12）。

- **`src/cli/review.ts`（新增）**：`runReviewCommand`（引擎/渲染/修复/交互**全部可注入**，`ReviewEngineLike` + `GitNameLister`，测试绝不真调模型、绝不真跑 git）+ `resolveReviewScope`（默认范围 = 工作区 `diff --name-only` + 暂存 `--staged` + 未跟踪 `ls-files --others` **三路合并去重**）+ `countGrades` / `reviewExitCode` / `formatDimensionOverview` / `formatReviewVerdict` / `parseReviewSeverity` 等纯函数
- **G6 薄包装（一致性门）**：审查**只**调 `ReviewerEngine.review`、渲染**只**调 `ReviewerEngine.formatReport`、修复**只**调 `ReviewerEngine.autoFix`（A/B 分批 / 批量审批 / 快照 / 增量体检 / 回滚全在 `reviewer/autofix.ts`）——本文件**零维度提示词、零问题解析、零第二套渲染器**，源码护栏断言 `createReviewAgents` / `parseReviewOutput` / `runAutoFix` / `dedupAndSort` **不在场**
- **「和 TUI 一致」写成断言**：输出固定三块——① 范围提示（CLI 专属）② **报告块逐行等于 TUI `/review` 的 `formatReport`** ③ 9 维分级（A/B/C + 每维 ≤3 条 `文件:行号` 证据）+ 退出码结论；用例既断言三块结构与内容，也断言两侧调用的是**同一个渲染器**
- **默认范围 = git 改动文件**：暂存区**必须算**（已 add 的改动正是要提交的那批，漏掉等于审了个空）；排除 `node_modules`/`dist` 等、跳过已删除文件、上限 `MAX_REVIEW_FILES`(30) 并明示截断
- **退出码口径**：`0 = 无 A 级（🔴 严重）`、`1 = 有 A 级或判不了`（非 git 仓库 / 没装 git / 缺 Key 一律**不冒充通过**）
- **`--fix` 只修「可自动修的那类」**（`categorizeIssue === 'A'`，与「严重程度 A 决定退出码」用完整措辞区分，避免被读成「修掉所有严重问题」）；写盘必审批、非 TTY **一个字节不写**
- **i18n**：`zh.review.*` / `en.review.*` 同构 + `cli.review.description`；`review` 进 `COMMON_COMMAND_ORDER`（首屏随顺序表自动跟随，`help.test.ts` 用真实进程断言 4 动词上首屏）

### Added — v5.0 M4 T19：动词一致性护栏（2026-10-28 完成）

> 定位：把「4 个动词不跑偏」从**文档口号**变成**代码级断言**（ADR-047 / §4 D82）。`tests/cli/verbs-guard.test.ts` **12 用例**。

- **护栏一（不越权，D3-B）**：纯函数 `findVerbViolations` 扫 `src/cli/**` —— ① `git push/pull/fetch/rebase/merge/reset/checkout/switch/…` 命令字符串 ② `git([…])` / `listGit([…])` / `spawn('git',[…])` / `execFile('git',[…])` 参数数组里的危险子命令与 `--no-verify` / `--force-with-lease` ③ `--force` **唯一豁免**是 `init` 的文件覆盖开关（判定片段写死 + 「所在命令块必须是 `init`」双重断言，新增一个强制参数立刻红）
- **护栏二（不重复，G6）**：`commit.ts` 必须 `from './check'` 且缺省实参是 `runCheck({ cwd: dir })`、消费 `formatCheckReport`；四动词源码禁 `execSync` / `npm run verify`；全项目 `function parseVerify*` **只有** `src/agents/qa.ts` 与 `src/loop/self-heal/classifier.ts`、`src/cli` **零处**；四段摘要只从 `utils/error-summary` 取
- **护栏三（注册齐全）**：4 动词都在入口注册，且 `COMMON_COMMAND_ORDER` 表内**每一项都真实注册**（不打空头支票）
- **反向验证（护栏自己有牙）**：9 条故意违规的合成源码必须被抓到 + 8 条无害样本（数组 `push` / `fs.rm { force: true }` / 只读 git 调用 / 注释里提 `git push`）必须不误报——「永远绿的护栏等于没有护栏」
- **自查暴露两处真实缺口并修掉**：`spawn('git', ['fetch'])` 形态原本漏扫（补 `execFile`/`spawn` 两种绕过写法）、`--force` 豁免断言原本按同行判断（改按「最近 `.command(` 归属」判定）；详见 `docs/09-踩坑记录/2026-10-28-护栏测试自查暴露两处漏扫.md`

### Added — v5.0 M4 T17：`concertoai commit` 一条命令提交（2026-10-28 完成）

> 定位：**写完代码一条命令提交**——先体检、再按真实暂存 diff 生成 message、**展示并审批**后才落成一次**本地**提交。四条线决定它长什么样：绝不越权（不 push / 不改写历史 / 不绕过检查）、体检不可跳过、审批 fail-closed、体检只复用 `check`（G6 薄包装）。148 文件 / 2042 用例 → **150 文件 / 2100 用例**全绿（+2 文件 / +58 用例）。

- **`src/cli/commit.ts`（新增）**：`runCommitCommand`（git / 体检 / 模型 / 读一行回答**全部可注入**，测试绝不真跑 git）+ `createGitRunner`（`spawn('git')`，message 走 **stdin** `commit -F -`：不经 shell、引号/换行/`$` 不被解释、**不落临时文件**）+ `ALLOWED_GIT_SUBCOMMANDS`（白名单，测试逐个核对真实调用）+ `MAX_FILES_SHOWN`(20) / `MAX_GIT_OUTPUT_LINES`(10)（G5 超长输出不淹没终端）
- **G6 薄包装（专家点名，违反即返工）**：体检**只**调 `./check` 的 `runCheck` + `formatCheckReport`，本文件**零 verify 解析、零自起检测进程**（双份 verify = 双份耗时 + 双份失败面，v4.1.1「装好却跑不通」的同类分叉）
- **安全边界（决策 D3-B）**：只会用到 `rev-parse` / `symbolic-ref` / `ls-files` / `diff` / `add` / `commit` 这些本地子命令——**无 push / pull / rebase / checkout / merge / reset、无 `--force`、无 `--no-verify`**；测试既核对**真实调用轨迹**，也扫**源码字面量**（去注释后子串检查，避免把 JSDoc 里的「**不**推送」当罪证）
- **`--yes` 语义被切得极窄**：只跳过 message 审批（CI 场景），**绝不跳过体检**；且**不代答**「暂存区空是否自动 `git add -A`」——暂存范围是「提交什么」的决定，CI 里一次误跑会把敏感文件卷进提交
- **不静默成功六种状态各自说清**：不是 git 仓库（提示 `git init`）/ **git 没装（与前者分开说，否则人会去白忙 `git init`）** / 合并冲突中（拒绝，附解法）/ 暂存区为空 / 体检没过（打印 `check` 的失败报告 + 指向 `concertoai fix`）/ 用户拒绝或 Ctrl+C（说「已取消」，一个字节都没提交）
- **「加了等于没加」也要停手**：`git add -A` 退出码 0 但暂存区仍空（改动全被 `.gitignore` 吞掉）→ **明说没有可提交的，不空提交**（判据是 `add` 之后真实的 `diff --staged`，不是退出码——承接 T15「退出码权威 + 只看事实」）
- **detached HEAD 警告后允许**（用户可能就想试一版，拦下是自作主张，但必须告知这些提交不属于任何分支）
- **无 Key / 模型失败如实降级**：不调模型就用**真实文件名**拼 message，并把 `no-client` / `model-failed` / `model-empty` 三种原因**分别如实说出口**，绝不假装是模型写的；调用前先报「将调用模型生成 message（约 X tokens）」（R10 成本可预期）
- **i18n**：`zh.commit.*` / `en.commit.*` **同构**（含标题/分支/暂存与未跟踪清单/体检通过失败/成本提示/本地兜底三原因/message 与文件清单头/截断/审批与取消/需要交互式终端/各类失败与回执）+ `cli.commit.description`，en 无 CJK 由 `en.test.ts` 看住

### Fixed — v5.0 T17 顺带：测试脚手架的「可选函数」类型守卫失效（TS2722）

- **症状**：`tests/cli/commit.test.ts:250` `return rawAsk(question)` 报 **TS2722: Cannot invoke an object which is possibly undefined**（`npm run typecheck` 直接红，全量 verify 卡在第三步）
- **根因**：`answers()` 的返回类型写成了 `CommitCommandOptions['ask']`——而该属性本身是**可选**的（`ask?: (q) => Promise<string | undefined>`），**索引访问自带 `| undefined`**。于是 `const rawAsk = options.ask ?? answers('y')` 的兜底**右侧本身就是「可能 undefined」**，`??` 什么都没剥掉，`rawAsk` 推断出来仍是「可能 undefined」
- **修法**（不打 `as any`、不加 `!`）：在类型源头剥掉可选性——新增 `type AskFn = NonNullable<CommitCommandOptions['ask']>`，`answers()` 与 `harness({ ask })` 都改用 `AskFn`。这样「兜底右值一定可调用」由类型保证，调用点无需判空，也没掩盖任何真实问题（详见 `docs/09-踩坑记录/2026-10-28-可选属性索引访问让类型守卫失效.md`）

### 测试（v5.0 T17）

- `tests/cli/commit.test.ts` **29 用例**，按四条线组织（安全边界 / 体检不可跳过 / fail-closed / 薄包装）：
  - 主路径：体检通过 + 审批 y → `['commit','-F','-']` 且 message **走 stdin**（不拼命令行、不落临时文件）/ 无 Key → 如实说「未调用模型」并用真实文件名兜底 / 注入模型 → 用模型 message 且调用前提示成本 / 模型抛错 → 如实告知原因仍可提交（不卡死）/ `--lang en` → 全英文（字典键无遗漏）
  - 体检门：体检失败 → 打印 T15 的失败报告 + 指向 `concertoai fix`，**不提交** / `--yes` 只跳审批**不跳体检** / `--yes` + 通过 → 不弹审批直接提交
  - 审批门（默认 N，fail-closed）：回答 n → 零提交 / **Ctrl+C（undefined）→ 视为拒绝** / 非交互终端且无 `--yes` → 说明需要交互式终端且**一次都不读答案**
  - 仓库状态门：不是仓库 → 提示 `git init` 且**完全不起体检** / git 没装 → 说「找不到 git」而不冒充「不是仓库」 / 合并冲突（真落 `MERGE_HEAD`）→ 拒绝并给解法 / detached HEAD → 警告后仍提交
  - 暂存区门：空 + 非 TTY → 拒绝自动 `add` 并退出（CI 不会卷进敏感文件）/ 空 + 回答 n → 保持原样 / 空 + y → `add -A` 后走完体检与提交 / `add -A` 失败 → 如实报错 / **`add` 成功但仍是空暂存区 → 不空提交且连体检都不跑**
  - 边缘：超长文件清单与超长 diff 截断（`MAX_FILES_SHOWN` / `MAX_DIFF_CHARS`）/ 白名单核对（每个真实 git 调用都必须落在 `ALLOWED_GIT_SUBCOMMANDS` 内）/ 源码护栏（去注释后无 `push` / `pull` / `rebase` / `checkout` / `merge` / `reset` / `--force` / `--no-verify`）
- `tests/core/commit-message.test.ts` **29 用例**：标题按**显示宽度** ≤72（中文按 2 列）/ body ≤3 点且去重 / 剥围栏与列表符号（含 `**fix(core): x**` 不再留下孤零零的 `*`）/ 空标题 → 回落本地兜底 / `clampDiff` 与 `estimateCommitTokens` 有界（R10）/ 三条降级路径各自带正确的 `fallbackReason`
- **基线校准**：148 文件 / 2042 用例 → **150 文件 / 2100 用例**全绿（`npm run verify`）

### Changed — v5.0 架构修正：工具循环轮数上限改为可配置（`-t/--max-turns` + `config.maxTurns`，三层优先级只在一处合并）

> 定位：**上限从「源码里写死的常量」变成「用户能调，且提示不说假话」**。此前上限只能是常量（T16 才手动从 50 调到 200），单个长任务想放宽、短任务想收紧都没有入口；达到上限的提示还把默认值写死在文案里——用户设了别的值，看到的就是一句假话。148 文件 / 2035 用例 → **148 文件 / 2042 用例**全绿（`npm run verify`）。

- **CLI `-t, --max-turns <n>`**：`chat` / `run` / `plan` 三个入口都注册，接受范围 **1-`MAX_TURNS_CAP`(500)**
- **`parseMaxTurnsOption`（`src/cli/common.ts`，新增纯函数）**：`-t` 的**唯一校验入口**，无 I/O、不打印、不抛错。只认十进制数字串（`/^\+?\d+$/`）——`Number('1e3')`=1000、`Number('0x10')`=16 这类宽松解析会让用户拿到的上限和他写的**不是一回事**；`0` 与负数（`runLoop` 一轮工具都不执行，语义反直觉）、小数、非数字、`> 500` 一律判 `invalid`
- **写错只提示、不中断命令**（与 `reflect --limit` 同口径）：一次手滑不该让整条长任务跑不起来——`readMaxTurnsOption`（`src/cli/index.ts`）在解析 Key / 模型**之前**就打出 `cli.maxTurns.invalid`，然后按 `config.maxTurns` > 默认值继续跑
- **绝不静默夹取**：`-t 3000` 不会被写成「按 500 跑」——写 3000 实跑 500 相差 6 倍，会让人对自己的花费产生错误预期
- **优先级只在唯一一处合并**：`resolveConfig(config, model, locale, cliMaxTurns)` → `ResolvedConfig.maxTurns`（恒有值）。`chat` / `run` / `plan` / `App` **只读这个字段**，不再各自读 `config.maxTurns`（同一优先级被各入口实现成好几套，是 `approvalInsight` 已踩过的坑，见 D73 / D79）
- **`config.maxTurns`（新配置项）**：正整数；非法值由 `validateConfigValues` 提示一次后落回默认值（判据 `isValidMaxTurns`），**不让 CLI 起不来、也不静默吞掉**
- **`MAX_LOOP_TURNS` 200 → 50**（默认值回到 T16 之前的口径；需要更长循环时用 `-t` / `config.maxTurns` 显式放宽，最多 500），并新增硬上限常量 **`MAX_TURNS_CAP = 500`**
- **达到上限的提示不再写死数字**：`errors.loopMaxTurnsTemplate` + `fmt({ turns })`，四处 `interrupted` 分支（App 三条流 + `run` / `plan`）全部改为**报本次真实生效的上限**；`errors.loopMaxTurns` 保留为「不掌握生效上限」的旧入口（等价默认值）
- **i18n 范围与默认值用常量拼**：`cli.maxTurns.description` / `.invalid`（zh / en 同构）里的 `1-500` 与 `默认 50` 都来自 `MAX_TURNS_CAP` / `MAX_LOOP_TURNS`，改常量文案自动跟随（不会出现「代码收 1-500、帮助说过 1-100」这种自相矛盾）

### Fixed — v5.0 架构修正顺带：`config set hints off` 曾是假开关

- **`src/cli/chat.tsx` 漏传 `AppProps.hintsEnabled`**：`resolveConfig().hints` 早已解析出最终值（配置文件 / `CONCERTOAI_HINTS` 合并后的结果），但 chat 入口没把它接进 `App` → App 只能退回读环境变量，于是**配置文件里写 `"hints": "off"` 的用户仍然一直看到提示**（`config set hints off` 成了对用户说假话的开关）。现补 `hintsEnabled={resolved.hints === 'on'}`，与 `reflectionsEnabled` 同一条接法

### 测试（v5.0 架构修正）

- `tests/cli/common.test.ts` **+6 用例**（`parseMaxTurnsOption`）：未传 → `undefined` 且不算写错 / 合法值（含 `+45` 与上限 `500`）/ 无效字符串（`''`、`abc`、`5x`、`1.5`、`1e3`、`0x10`、`NaN`、`Infinity`）**不返回 NaN** / `0` 与负数非法 / 超上限**不夹取**（含 `9`.repeat(30) 长数字串）/ off-by-one 边界（`500` 合法、`501` 非法、`1` 合法、`0` 非法）
- `tests/i18n/zh.test.ts` **+1 用例**：文案里的范围与默认值与常量逐字一致（改常量不漂移，防「帮助说的和代码收的不一样」）
- **基线校准**：148 文件 / 2035 用例 → **148 文件 / 2042 用例**全绿（`npm run verify`）

### Added — v5.0 M4 T16：`concertoai fix` 报错自动修（2026-10-28 完成）

> 定位：**`check` 说「不行」之后的下一步——一条命令让 AI 试着修。** `fix` 只做 **薄包装**（判断与修复逻辑一个字都不重写），「每次写盘都必须问」不放宽。148 文件 / 2035 用例全绿（+1 文件 / +20 用例）。

- **`src/cli/fix.ts`（新增）**：`runFixCommand`（命令入口 + 全依赖注入，测试不跑真实 verify / 不碰真实终端）/ `buildFixDiagnosis`（纯函数：错误 → 修复策略）/ `formatFixPlan`（纯字符串渲染，TUI 可复用）+ `MAX_DIAGNOSIS_ENTRIES = 20` / `MAX_MESSAGE_DISPLAY = 200`（G5：超长输出不淹没终端）
- **G6 薄包装：动作优先级抽成唯一判定源** `strategyFor(error)`（`src/loop/self-heal/repair.ts`）——`repairVerifyReport`（真修）与 `fix --dry-run`（诊断）**共用同一份**「lint → 确定性 `lint:fix` / type 简单错误 → 模型修复 / 其余 → 转人工」判定。分类复用 `parseVerifyReport`、执行复用 `runSelfHeal`、报告复用 `formatSelfHealReport`，**`fix.ts` 里没有第二套 verify 解析，也没有第二个 if/else 优先级表**（否则会出现「诊断说 lint 直修、真修却走模型」的自相矛盾）
- **`--dry-run` 零写入**：只跑 `npm run verify` + 解析，输出「共 N 个问题 + 每条错误打算怎么修 + 最多尝试几次」。**不调模型（不花钱）、不跑 `lint:fix`、不建快照、不写盘**，且**不需要 API Key**——第一次进项目、还没配 Key 的用户也能先看清问题（边缘路径①）
- **退出码权威**（承接 T15 假通过教训）：`--dry-run` 的通过与否**只看子进程真实退出码**，解析只回答「哪条错误、打算怎么修」；退出码非 0 却一条错误都解析不出 → 明说「**没能定位**」并指向 `concertoai check`，**绝不写成「无需修复」**
- **两道审批门**：① **开跑前确认**——覆盖 `lint:fix` 这类确定性修复（它本身不弹审批框，不兜一层就是「静默改文件」）② **模型修复每次写盘前逐条确认**（复用 `runSelfHeal` 的 `requestApproval`，T8/T9 的风险 insight 自动生效）。非 TTY 且无 `--auto-approve` → **fail-closed 拒绝启动**并指路 `--dry-run`；Ctrl+C / 回答不是 y 一律当拒绝
- **超限转人工 + 现场保留**：复用既有 `MAX_SELF_HEAL_ATTEMPTS`（2 次）与 `RepairVerifyResult.exceeded`；文案只给**真实存在**的命令（`concertoai snapshot list` / `concertoai snapshot clean`）+ 快照目录路径——`snapshot restore` 至今不存在，**一个字都不写**（T10 / T12 空头支票教训，ADR-044）；修复无效的改动由 self-heal 在复验失败时**自动回滚**，不需要用户手敲回滚
- **无 Key 不静默降级**：没配 Key 时明说「只跑 lint 直修，模型修复已跳过（配好 Key 可自动修类型错误）」，不假装修完了
- **i18n**：`zh.fix.*` / `en.fix.*` **同构**（诊断标题 / 通过 / 未能定位 / 摘要 / 策略清单 / 截断 / dry-run 声明与下一步 / 审批标题与提示 / 取消 / 缺 Key / 转人工 / 现场保留 / 三类动作文案）+ `cli.fix.description / dryRun / autoApprove`（en 无 CJK 由 `en.test.ts` 看住）
- **命令注册**：`src/cli/index.ts` 注册 `fix`（`--dry-run` / `--auto-approve` / `-m` / `--lang`），插入 `COMMON_COMMAND_ORDER`（`check` 之后）→ 首屏「常用命令」自动跟随（顺序表非文案表）；**`self-heal` 保留不删**（旧脚本 / 文档引用它，改语义 = 静默改变行为），`fix` 是它的推荐入口

### 测试（v5.0 T16）

- `tests/cli/fix.test.ts` **20 用例**，围绕「会不会偷偷写盘 / 会不会假装修好」组织：
  - 纯函数层：诊断构造（verify 通过 → 零条目、次数上限复用 `MAX_SELF_HEAL_ATTEMPTS`）/ 动作一律来自 `strategyFor`（lint→lint-fix、type 简单→model-fix、build→none + 建议）/ 超上限截断 + `hiddenCount` / 退出码非 0 但解析不出错误 → **不冒充通过** / 通过时不渲染策略清单 / 未通过且零条目 → 明说「没能定位」/ 渲染含 dry-run 零写入声明
  - 命令入口层：verify 通过 → exit 0 且 `lint:fix`／审批**零调用** / verify 失败 → exit 1 + 策略清单且**一次都没写盘** / 首次进裸项目（verify 跑不起来）不崩 / 无 Key 也能诊断（不构造模型客户端）/ 非 TTY fail-closed（verify 一次都没跑）/ 回答 n 与 **Ctrl+C（undefined）** 均视为取消且零写入 / lint 直修后通过 / 模型修复审批**拒绝**（文件原样未改）与**通过**（落盘 + 审批恰好 1 次）/ 修不好 → 转人工 + 现场保留并给出真实存在的 snapshot 命令
  - **薄包装源码护栏**：`fix.ts` 不许自带 verify 解析、不许直接 `spawn`/`ChildProcessQaRunner` 起子进程（必须经注入点）
- **基线校准**：147 文件 / 2015 用例 → **148 文件 / 2035 用例**全绿（`npm run verify`）

### Changed — v5.0 T16 顺带：工具循环上限 50 → 200（文档三处同步）

- `src/loop/loop.ts`：`MAX_LOOP_TURNS` **50 → 200**（用户手动调整，长任务不再频繁触发 `interrupted`）；`LoopOptions.maxTurns` 的 JSDoc 同步
- **文档同步**（纪律 1「常量改动必须搜全量引用」）：`ARCHITECTURE.md` §2 全景图与 §5 目录树的 `MAX_LOOP_TURNS = 50` 两处、`user-guide.md` §11 安全模型「工具循环上限 50 轮」一处，全部改为 **200**

### Added — v5.0 M4 T15：`concertoai check` 提交前只读体检（2026-10-28 完成）

> 定位：**「现在这份代码能不能提交？」一条命令回答，只读、零写入。** 此前「能不能提交」只能靠手敲 `npm run verify` 再从几百行翻滚输出里自己找结论；而 `self-heal` 会动手修——用户 2026-10-28 拍板：**体检先行，修东西是 `self-heal` 的事**。147 文件 / 2015 用例全绿（+1 文件 / +25 用例）。

- **`src/cli/check.ts`（新增）**：`runCheck`（纯逻辑 + 依赖注入，测试不跑真实 verify）/ `runCheckCommand`（命令入口，返回退出码）/ `formatCheckReport`（纯字符串渲染，Ink 可复用）
- **G6 薄包装铁律**：四段分类**复用** `src/loop/self-heal` 的 `parseVerifyReport`，失败摘要**复用** `src/utils/error-summary` 的 `extractErrorSummary`——`check.ts` 里**没有第二套 verify 输出解析**（源码护栏用例盯着：出现 `STAGE_MARKER` / `error TS` / 自带段标记即红）
- **退出码权威，解析只做归因**：通过与否**只看子进程真实退出码**，解析结果只回答「哪段挂了、挂在哪一行」。这条避免了两个方向的假话——解析器没认出成功标记 ≠ 失败；解析器没认出错误 ≠ 通过
- **「不静默成功」三态**（本项目最容易犯的错就是假通过）：① 无 `package.json` → 「这里不是 Node 项目，无法体检」② 有 `package.json` 但 build / lint / typecheck / test 全缺 → 「**没做检测就不算通过**」③ 退出码非 0 却一条错误都定位不出 → 四段全「结果无法判定」+ 末尾带 `extractErrorSummary` 兜底单行——**三种一律 `exit 1`**
- **`&&` 链诚实**：`verify` 定义顺序从**脚本定义**解析（不是猜输出），先跑 test 的项目里 test 失败后 build 标「未执行（前一段失败）」，**不冒充通过**
- **无 `verify` 脚本 → 分项检测**：按固定顺序 build → lint → type → test 各跑一次（`typecheck` / `type` 两种写法都兼容），逐段用退出码判定；缺哪段就说「未配置检测脚本」，**不算通过也不算失败**
- **下一步命令不打空头支票**（T10 / T12 两次踩坑的延续）：`npm run lint:fix` **仅在项目真的配了这个脚本时**才给；其余一律指向**已注册**的 `concertoai self-heal`——M4 的 `fix` 尚未落地，一个字都不写
- **G5 输出受控**：每段输出最多 40 行 + 明确告知「共 N 行，已显示前 40 行」；`--json` 给机器可读结构（`ok` / `mode` / `stages` / `failedStages` / `conclusion` / `nextCommands` / `code`），供 T17 `commit` 直接复用
- **`ChildProcessQaRunner` 增加 `script` 参数**（`src/agents/qa.ts`，默认 `verify` 行为逐字节不变）：分项检测复用既有 spawn + 超时 + **Windows 进程树终止**逻辑，不复制第二套执行器（G6）
- **i18n**：`zh.check.*` / `en.check.*` 同构（标题 / 四段状态 / 截断提示 / 结论 / 下一步 / 三种「无法体检」文案 / 超时 / 运行失败），`cli.check.description` + `--json` 说明
- **命令注册**：`src/cli/index.ts` 注册 `check`（`--json`），并插入 `COMMON_COMMAND_ORDER` 的预留位（首屏「常用命令」第一条=提交前主路径第一步）；`code !== 0` 时写 `process.exitCode`，CI 可直接用
- **顺带修掉一处工作区脏状态**：`src/loop/self-heal/classifier.ts` 被此前的工具写成了 CRLF（内容与 HEAD 一致，`git diff --numstat` 零行），导致 `npm run lint` 的 format 段报错 → 行尾归一为 LF，**不改一个字符**

### 测试（v5.0 T15）

- `tests/cli/check.test.ts` **25 用例**，围绕「会不会骗人」组织：
  - 主路径：全绿 → `✅ 可以提交` + `exit 0`；lint 失败 → 归因 lint + type/test 标「未执行」+ `nextCommands = [npm run lint:fix, concertoai self-heal]`；tsc 错误写在 **stderr** 也能归因 type；`verify` 先跑 test 时顺序按脚本定义
  - 假通过防线：无 `package.json` / 无任何检测脚本 / 退出码非 0 但解析不出原因——**三种都必须 `exit 1` 且结论里不许出现「可以提交」**
  - 边缘路径（G5 四覆盖）：首次运行裸目录 / 命令跑不起来（`spawn ENOENT` 不崩）/ **Ctrl+C 中断**（`ok=false` + `timedOut=false` + stderr 只有 `^C` → 判不了且仍给下一步）/ 500 行噪声输出截断到 40 行
  - 两条红线：**零写入**（运行时断言执行过的脚本列表里永远没有 `fix`；真实落盘断言 `package.json` 与源码文件的**内容与 mtime 前后一致**）+ **薄包装**（源码护栏，含 `lint:fix` 只许「存在性探测」或「建议命令」两种身份）
  - 命令注册护栏：`concertoai check --help` 起**真实进程**，必须有 `--json` 与描述（不打空头支票）
- **变异测试自证护栏有牙**：① 把 `check` 改成「顺手跑 `lint:fix`」→ **2 红**（零写入 + 源码护栏）② 把结论改成「永远 `ok = true`」→ **6 红**；两次均自动还原并逐字比对（`restored identical: true`）
- **基线校准**：146 文件 / 1990 用例 → **147 文件 / 2015 用例**全绿（`npm run verify`）

### Added — v5.0 M3 场景可发现 T14：`--help` 首屏精简（2026-10-28 完成）

> 定位：**首屏只给动词，不给 21 条命令的平铺清单。** 新手打开 `--help` 面对一屏 46 行命令列表，等于没有帮助（v4.0「输出淹没」同类问题）。146 文件 / 1990 用例全绿（+14 用例）。

- **分层首屏（`src/cli/index.ts`）**：`renderGroupedHelp` 输出四段——**快速开始（3 步）→ 常用命令 → 交互（斜杠）→ 高级（其余命令折叠成一行）**，实测 **33 行**（预算 ≤ 40）
- **`COMMON_COMMAND_ORDER` 是顺序表而不是文案表**：首屏每行的命令名与描述都从 `program.commands` **现取**，本表只决定谁排前面 → 命令改名 / 删除 / 描述改动时首屏自动跟随，不存在「手写的第二份文案忘记同步」
- **`findCommand`：查不到 = 不渲染**——把「不打空头支票」（T10 / T12 两次踩坑，ADR-044）从人工核对变成代码保证：表里写了但没注册的命令，一个字都不会出现在用户眼前
- **`program.configureHelp({ visibleCommands })`**：默认隐藏 commander 的命令平铺，**`--all` 时才显示完整 21 条**（`concertoai --help --all`）；`visibleCommands` 读 `process.argv` 而非 `program.opts()`——`--help` 被解析即打印退出，同批 `--all` 此刻可能尚未进 opts
- **M4 预留位**：`check` / `fix` / `commit` / `review` 属 M4（T15-T19），**当前未注册故首屏一个字不出现**；M4 落地后只改 `COMMON_COMMAND_ORDER` 一个数组即可（顺序即产品主张：提交前主路径）
- **i18n**：`help.*` 新增 `fastStart` / `fast1` / `fast2` / `fast3` / `common` / `commonHint` / `slash` / `slashPlan` / `slashReview` / `slashWorkflow` / `slashHints` / `advanced` / `advancedHint`（zh/en 同构）
- **首次进入引导**：复用 T13 已有 `missing-project-rules` 提示（**不新增第二套**），「第一次有、第二次无」由 T12/T13 用例覆盖

### Fixed — v5.0 T14：三个「verify 说全绿、实则不成立」的问题

- **`visibleCommands` 类型错被 build 掩盖**：返回 `readonly Command[]` 与 commander 签名（`Command[]`）不符，**esbuild/tsup 不做类型检查所以 `npm run build` 全绿，只有 `npm run typecheck` 会红** → 改为 `[...cmd.commands]`。教训：build 通过不等于类型正确
- **旧测试断言已删除的 i18n 键**：`tests/cli/help.test.ts` 还在断言 `help.gettingStarted` / `step1-3` / `example*`（T14 已替换为 `fast*`），必然红 → 测试随文案重写
- **`tests/cli/slash-skill.test.ts` 污染真实 home 并制造 flaky**：`/skill install` 写入的是**全局**目录 `~/.concertoai/skills`（由 `os.homedir()` 推导），原先只隔离了 `tmp`（cwd），于是 ① 开发者真实 home 累积 **191 个 `install-test-*` 残留目录**（AGENTS 第 17 条：临时资源必须清理）② 与 `tests/skill/loader.test.ts` 并行时，后者「先 `loadAll` 再数全局技能数量」两次读取之间被插入新技能 → 计数不等 → **`npm run verify` 偶发红（首轮全量实测仅此一处失败、单跑必绿）**。改为 `vi.spyOn(os, 'homedir')` 落进用例 `tmp` + `vi.restoreAllMocks()`，实测跑测试前后 191 → 191 不再泄漏

### 测试（v5.0 T14）

- `tests/cli/help.test.ts` **重写为 17 用例**：用 tsx 起**真实进程**跑 `--help` / `--help --all`，再从 `Commands:` 段解析出「注册表」反查首屏——**拿注册表校验首屏，而不是拿首屏自证首屏**
  - 行数预算（≥ 25 且 ≤ 40，防淹没也防空壳）/ 四段顺序 / `configureHelp` 真的生效（首屏无 `Commands:`，`--all` 有）
  - **常用命令段每一行都真实注册，且描述与注册值逐字相同**（不漂移、不手写）
  - 快速开始三步引用的命令都真存在 / `workflow`·`plugin`·`team` 归入「高级」/ **常用 ∪ 高级 = 全部注册命令**（防某个命令在首屏彻底消失）/ 首屏两段名字反向必须都在注册表
  - **M4 四动词双向不变量**：未注册 → 首屏一个字不许出现；已注册 → 必须上首屏（M4 改 `COMMON_COMMAND_ORDER` 时会立刻被盯住）
  - i18n 死文案检测（每个 `help.*` 键都必须真被渲染出来）/ 斜杠命令走真实解析器（`/review` `/workflow` `/hints`）/ `/plan` 查 TUI 分派分支
- **变异测试三次自证护栏有牙**：① 摘掉 `configureHelp` → **2 红** ② 往 `COMMON_COMMAND_ORDER` 塞未注册的 `check` → **不红且行为正确**（`findCommand` 按设计过滤，用户看不到假命令）③ 硬写一行 `check` 到首屏 → **3 红**
- **基线校准**：146 文件 / 1990 用例全绿（`npm run verify`）

### Added — v5.0 M3 场景可发现 T12：场景提示引擎（2026-10-28 完成）

> 定位：用户「卡住」时，在输入框上方给**一行灰字 + 一条可直接复制执行的命令**。**默认开启但极保守**（用户拍板）——任何可能频繁触发的东西都是负资产（v4.0「进度刷屏 / 输出淹没」教训）。141 文件 / 1914 用例全绿（+1 文件 / +45 用例）。

- **`src/core/suggestion.ts`（新增）**：纯判定层 + IO 层**严格分离**（对齐 `reflection-store.ts`）。三条确定性规则（**只认数出来的事实，禁止耗时 / Token / 消息长度 / 模型自评等间接信号**）：
  | 规则 id | 触发条件（连续 / 确定） | priority | 提示命令 |
  |---|---|---|---|
  | `missing-project-rules` | 无 AGENTS.md 且无 CARBON.md，**且已有 ≥1 轮用户输入**（不抢开场欢迎语） | 10 | `concertoai init` |
  | `repeated-verify-failure` | **连续 2 轮** verify / self-heal 失败 | 20 | `concertoai self-heal` |
  | `repeated-edit-rejection` | **同一文件连续 2 次**被拒 | 30 | `/review <file>` |
- **七条硬约束在引擎内实现，不靠调用方自觉**：① 同时最多 **1 条**（priority 最高）② 同 id **每会话 1 次** ③ 同 id **全局 10 分钟冷却**（持久化 `~/.concertoai/hint-state.json`，重启仍生效）④ **每会话总计 ≤ 3 条**（跨 id）⑤ **Esc / 忽略 → 本会话立刻全静默**（且不清全局冷却）⑥ `hints: 'off'`（或 `CONCERTOAI_HINTS=off`）→ 恒 `null` ⑦ **纯函数：判定层无 IO、不调 `Date.now()`**（时间一律注入 `now`，源码护栏用例看住）
- **`config.hints`（新增配置项）**：`on`（默认）/ `off`；`config set hints on|off` + 环境变量 `CONCERTOAI_HINTS`（非法值 **fail-closed 不写盘**；env 写错值**回落配置文件**而非静默推翻用户设置）
- **`src/store/paths.ts`**：新增 `hintStatePath()`（单一来源）；`hint-state.json` 原子写（临时文件 + rename）+ 写前淘汰过期/超量记录（≤50 条），**读坏 / 写失败一律不抛错**（提示功能不得让对话崩掉）
- **i18n `hints.*`（zh/en）**：文案本体入字典（Ink 与引擎零文案字面量）；`repeatedEditRejectionNoFile` 为「拿不到可用路径」的降级文案，配合 `/review` auto 模式

### Changed — v5.0 T12：命名 `tips` → `hints`（全链路统一）

- 用户 2026-10-28 拍板：提示的是「下一步该做什么」，`hints` 比 `tips`（小技巧）语义更准，且避免与未来「使用技巧」功能撞名
- 联动五处：`config.hints` / `CONCERTOAI_HINTS` / `~/.concertoai/hint-state.json` / `/hints off` / i18n `hints.*`；任务书 T12-T13 与开发计划同步修订

### Fixed — v5.0 T12：清掉一处「空头支票」隐患（任务书级）

- 任务书 T13 原规则表把命令写成 `concertoai fix` 与 `concertoai review <file> --fix`，**这两个命令至今未注册**（`fix` 属 M4 T15-T19）——若照抄进提示就是 T10 已踩过的「文案承诺不存在的命令」坑。已改为真实存在的 `concertoai self-heal` 与 `/review <file>`；**护栏用例实跑 `--help` 断言动词真注册**（不是断言文案里有这个字符串）+ 用真实 `parseReviewCommand` 断言斜杠命令可解析。等 M4 落地 `fix` 后**下个版本**再加规则
- **占位符永不出门**：文件路径含空格时（`/review` 按空格拆参数会被拆坏）→ 降级为不含 `{file}` 的文案 + `/review` auto 模式；用例断言终态文案与命令均无 `{}`/`<>` 残留
- **`tests/setup.ts` 隔离**：测试进程默认 `CONCERTOAI_HINTS=off`，防止 `npm test` 把冷却时间戳写进开发者真实 `hint-state.json`（后果是**开发者自己用 CLI 时提示被莫名静音 10 分钟**，比 T10 那次复盘污染更难排查）

### Added — v5.0 M3 场景可发现 T13：场景提示 UI + 真实 PTY 端到端（2026-10-28 完成）

> 定位：把 T12 的判定结果**呈现成一个用户真的看得见、也关得掉的东西**——输入框上方**一行灰字 + 一条完整可复制命令**，不进消息流、不弹框、不挤压输入框。146 文件 / 1976 用例全绿（+5 文件 / +62 用例）。

- **`src/ui/hint-signals.ts`（新增）**：状态信号采集，只认「数得出来的事实」——`hasProjectRulesFile`（只看 `AGENTS.md`/`CARBON.md` 存在性）/ `countUserTurns`（直接数 user 消息）/ `isVerifyClassCommand`（字面量前缀白名单，**不构造动态正则**，避免把「读错文件」也算成质量关卡失败）/ `nextFailureStreak`（`passed` 必须归零，否则「连续」退化成「累计」）/ `nextRejectStreak`（换文件从 1 起算、批准即归零；无文件上下文不计数）
- **`src/ui/hint-text.ts`（新增）**：纯字符串排版，**零 Ink / React 依赖**（铁律①：先变字符串，Ink 只上色）。`renderHintLine` 先给「命令 + 分隔符」留足宽度再截断文案，**命令永不截断**；宽度不够时**整句丢文案只留命令**（半条命令 = 负价值）。`resolveHintLine` 一行做完阶段门禁 + 排版；`isHintVisiblePhase` 作为阶段放行的**唯一判据**（新增阶段默认不放行）
- **`src/ui/HintBar.tsx`（新增）**：只干一件事——把算好的一行字符串染成 `<Text dimColor>`。**不渲染时返回 `null` 而非空 `<Text>`**（空 Text 会白占一行，正是「挤压输入框」）
- **`src/cli/slash/hints.ts`（新增）**：`/hints on|off|status` **会话级**静音（不写配置文件），回执必带恢复方式（`/hints on`）；`dismiss` 语义与引擎约束⑤「忽略即静默」对齐
- **`scripts/pty-drive-t13.mjs`（新增）**：真实 TUI + 真实 PTY 的端到端驱动，四条断言补足单测盲区——① 无规则文件项目里发消息后出现 `concertoai init` 提示（组件级渲染覆盖不到「App 真的把 state 传给 HintBar」）② 提示是**灰字**（ANSI dim，只能看真实终端字节）③ 提示是**单行**（💡 与命令同行，不折行）④ `/hints off` 后提示消失且回执给出恢复方式。隔离纪律：项目目录与 `HOME` 全部指向临时目录，绝不污染开发者真实 `hint-state.json`

### Changed — v5.0 T13：`awaiting` 阶段（提示与自救不再押在「这一轮跑成功」上，ADR-045）

- **`HintPhase` 新增 `awaiting`**：`streaming` 内部再分两种——「已有产出」（`streamed` 有字 / 有工具在跑）仍为 `streaming`，提示必须让位；「尚无产出」（已提交、屏幕上只有 spinner）为 `awaiting`，允许提示。判据全部来自**已有状态的确定性组合**，不引入计时器 / 超时阈值（承接 ADR-044「只认确定性事实」）
- **提示判定解耦于对话成败**：判定层不再看 `phase`，信号源只有「用户已产生输入」（`countUserTurns`，提交那一刻已回填，与 API 成败无关）+ 规则文件存在性；引擎返回 `null` 时**不主动清空**已显示的提示（否则「每会话 1 次」会退化成「闪 1 下」）
- **输入框在 `awaiting` 保持可用**：`inputActive = idle || awaiting`。真正流式输出期间仍禁用，②不放松
- **`/hints` 提到 `busy` 守卫之前**：它是纯会话内操作（不碰模型、不碰工具、不排队），而用户最想静音的时刻恰恰是「发了消息正在等回复」——被 `busy` 挡掉就是假按钮

### Fixed — v5.0 T13：三个「单测全绿、真实终端全红」的缺陷

- **提示永不出现（假 Key / 断网）**：原判定挂在 `phase === 'idle'`，而 `runLoop` 挂起时 `phase` 永远是 `streaming` → 「这个项目没有规则文件」这条最该早早告诉用户的提示**一次都没出现**（PTY 四条断言全红的直接原因）。改为判定不看 `phase` + `awaiting` 阶段放行
- **`/hints off` 敲不进去**：输入框 `active={phase === 'idle'}`，同场景下**整个输入框不接受按键**——提示看得见却关不掉，想静音只能 Ctrl+C 杀掉会话。改为 `awaiting` 也放行
- **提示行折行把命令劈开**：`HintBar` 把 `process.stdout.columns`（终端列数）直接当排版预算，但它渲染在 `paddingX={1}` 容器**内部** → 100 列终端里可用仅 98 → 排满必然折行（`concertoai init` 的 `init` 掉到下一行，违反「单行」要求）。新增 `HINT_CONTAINER_PADDING_X` 常量按容器内宽换算
- **等待期提交需求的静默丢弃**：输入框活了以后，等待期敲的普通需求不能排队，但**绝不能静默吞掉** → 新增「⏳ 正在等待模型回复…（Ctrl+C 中断；/hints off 可静音提示）」回执（i18n `prompt.busyWaiting` zh/en）

### 测试（v5.0 T13）

- 新增 5 文件：`tests/ui/hint-text.test.ts`（排版 / 截断 / 阶段门禁 / `isHintVisiblePhase`）、`tests/ui/hint-bar.test.tsx`（**源码护栏**：组件零中文字面量、无 `<Box>`；单行 dimColor；**卡满边界宽度** 100/120/160 三档断言 `displayWidth ≤ columns - padding*2`）、`tests/ui/hint-signals.test.ts`（信号口径：passed 归零 / 换文件重计 / 无文件不计数 / verify 类白名单）、`tests/ui/hint-app.test.tsx`（**App 级集成**：挂起模型 `HangingModel`（`streamChat` 零字节永不 settle）→ 提示照样出现 / 等待期 `/hints off` 有效 / 等待期普通需求给回执不静默）、`tests/cli/slash-hints.test.ts`
- **端到端**：`scripts/pty-drive-t13.mjs` 四条断言全部 PASS；跑后自证清理（`PTY 1 个已终止 / 临时目录已删除`，`%TEMP%\ccai-*` 与残留进程均为 0）
- **基线校准**：146 文件 / 1976 用例全绿（`npm run verify`）

### Added — v5.0 M1 基线承接（T1-T7，2026-10-27 全部完成）

> v5.0 定位：**从「黑盒引擎」到「透明驾驶舱」**——让用户看得见、看得懂、管得住每一步（含花钱）。M1 为「日常可用」基线承接（v4.2 计划并入）。128 文件 / 1609 用例全绿。

- **`npx @concertoai/cli` 零安装可用 + 缺 Key 中文引导**（T1）：隔离目录实测零安装；缺 Key 时给出三种**均真实生效**的配置方式 + 获取链接；修复入口不读 `config.json` 中 `providers.deepseek.apiKey` 的真实缺口；新增 Node 版本中文提示（`engines>=22`，TTY-only，`CONCERTOAI_NO_NODE_WARN=1` 可静默）
- **`concertoai update`**（T2）：版本对比（fetch 可注入）→ 确认升级 / `--yes`；npx 场景拒绝误升级；非 TTY fail-closed；错误输出截断
- **`ccai` 短命令**（T3）：`bin` 双入口指向同一 CLI 产物，与 `concertoai` 完全等价
- **`THIRD_PARTY_NOTICES` 脚本化生成**（T4）：`npm run notices`；修正 `cli-highlight`=ISC、补 highlight.js BSD-3、如实记录 tiktoken 缺 LICENSE
- **`concertoai init` 一次分析双文件输出**（T5）：`AGENTS.md`（给 AI）+ `PROJECT_GUIDE.md`（给人）；每条结论带 `文件:行号` 证据硬约束（无证据写「未检测到」）；默认不覆盖、非 TTY 不覆盖、`--force` 显式覆盖；有界扫描（400 文件 / 200KB / 跳过构建产物）
- **`/model` 模型查看与切换 + `model auto` 预设**（T6 / ADR-039）：`/model`（状态+当前时段单价+升级提示）/ `list` / `auto` / `<id>`；**auto = 固定起始档 flash + 手动一键切换，无任何无监督自动升级**；升级方向（变贵）走审批框确认（`kind:'model'`，y/Enter 批准、n/Esc 拒绝、异常 fail-closed），降级方向直接生效；成本对比与 `doctor` 月成本预估同口径；非 deepseek Provider 明确拒绝并指路 `provider switch`
- **DeepSeek 高峰/空闲双档计价**（T7 / ADR-038）：flash 输入 1.5/3.0、输出 4.5/9.0、缓存命中 0.05/0.10；pro 4.5/9.0、13.5/27.0、0.15/0.30（空闲/高峰，元每百万 token），并发 2500/500；`priceTierFor(at)` / `priceFor(model, tier)` / `tierLabel`；状态条与 `concertoai balance` 标注「高峰价 / 空闲价」

### Added — v5.0 M2 审批透明化 T8：审批风险评估引擎（2026-10-27 完成）

> 定位：把审批框里「一行 summary + 一片 diff」变成「批什么 / 影响谁 / 重点看哪行」。**纯本地分析，零模型调用、零 Token、零网络**（ADR-040）。131 文件 / 1714 用例全绿。

- **`core/approval-insight.ts`（新增）**：主入口 `analyzeApproval` → `parseDiff`（剥 CRLF/BOM，不做列偏移）→ 规则匹配 → 影响面聚合 → `ApprovalInsight`（`level` / `changeNatures`≤3 / `hits` / `focusLines` / `impact` / `degraded`）；另导出 `analyzeDiff` / `levelOf` / `focusLinesFrom` / `changeNaturesFrom` 等纯函数
- **`core/risk-rules.ts`（新增）**：15 条风险规则（删除/破坏性、覆盖写、状态删除、数据库写、鉴权、密钥硬编码、网络超时、静默吞错、错误分支删除、并发、配置环境变量、文件系统越界、依赖变更、测试断言弱化、进程退出），每条含 `level` / `target` / `prefilter` 粗筛 / `patterns` / `negativePatterns` 排除 / `why` / `suggestion`（人话字段有测试断言非占位符）；`config.riskRules.disabled` 可关闭单条
- **`core/impact-scan.ts`（新增）**：影响面扫描「谁 import 了我」——只在 medium/high 时执行（省掉 90% IO）、文件数上限 2000、并发池 32（禁止裸 `Promise.all`，防 Windows EMFILE）、单文件失败计入 `skippedCount` 不中断、300ms 硬超时、5s TTL 缓存（key = 路径 + mtime）
- **降级矩阵 8 行 + G2 铁律**：非 TTY / CI / diff > 500 行 / 影响面超时 / 分析抛错 / `approvalInsight='plain'` / 无命中 / 文件数 > 2000 各有独立行为与单测；**分析抛错时返回 `degraded='error'` 的可渲染空 insight，审批流程照旧**（可选功能绝不挟持核心流程）
- **`config.approvalInsight` / `config.riskRules`（新增配置项）**：`rich`（默认）/ `plain`（v4.1.1 原貌）/ `disabled[]`
- **发布门实测（`scripts/bench-approval.mjs` + `scripts/verify-false-positive.mjs`，新增）**：analyzeDiff 100 行 P95 **0.34ms**（预算 5ms）/ 500 行 P95 **1.00ms**（20ms）/ 单规则 10 万字符 **0.77ms**（20ms）/ analyzeImpact 200 文件 **19.89ms**（80ms）/ 审批框出现 P95 **14.59ms**（150ms）；**误报率 0/19 = 0%**（门 ≤1 条且 <5%）、high 级误报 **0**、标注 risk 召回 **7/7 = 100%**

### Fixed — v5.0 T8 实测发现的两处真实缺陷

- **规则正则 ReDoS**：`dependency-change` 的 `\w[\w-]*` 无界量词在 10 万字符单行上退化 O(n²)，bench 实测单规则 **1766ms**（预算 20ms）→ 键长收敛为 `{1,40}` + 字面量起点定位，修复后 **0.77ms**；新增护栏用例「15 条规则 × 10 万字符长行逐条 <20ms」。详见 `docs/09-踩坑记录/2026-10-27-风险规则正则ReDoS爆炸.md`
- **规则 prefilter 死模式**：同一条规则的 `prefilter` 只写了 `": "^` / `": "~`，导致「无引号键」与「依赖段本身」两条 pattern **永远跑不到**（等于静默失效）→ 收紧为覆盖全部形态的 `['"dependencies"', '"devDependencies"', ': "']`，并加三形态命中 + 反例不命中的回归用例。详见 `docs/09-踩坑记录/2026-10-27-风险规则粗筛漏掉形态导致死模式.md`
- **误报收窄（实测驱动）**：`fs-boundary` 的 5 条 high 级命中全部是 `import … from '../core/x'` 这类模块路径（40 段真实 hunk 抽样），已加 `negativePatterns` 排除「specifier 是字符串字面量」的形态，同时保留 `await import(path.join('..', x))` 这类真风险

### Known limitations — v5.0 T8

- 规则**逐行**匹配（不做跨行上下文）：`test-assertion-change` 会把「断言随文案/价格改动一起重写」也提示出来（medium 级），T9 UI 将以「建议重点关注」而非「危险」措辞呈现
- 影响面只答「谁 import 了我」：间接引用与动态拼接路径看不到——`ImpactSummary.status` 会明确标注「未分析」，**不得呈现为「无影响」**

### Added — v5.0 M2 审批透明化 T9：审批框升级为「风险教学卡」（2026-10-28 完成）

> 定位：把 T8 的分析结果真正搬上屏幕，一眼看懂**批什么 / 影响谁 / 重点看哪行**。架构铁律：**纯字符串函数优先，Ink 只做着色与边框**（ADR-041 / §4 D70-D71）。136 文件 / 1805 用例全绿（+5 文件 / +91 用例）。

- **`src/ui/approval-text.ts`（新增）**：审批卡**唯一文案来源** `renderApprovalLines(opts): ApprovalLine[]`——返回带**语义角色**的行（title / intent / nature / impact / risk / attention / focus / diff-add / diff-del / diff-hunk / diff-context / detail / fold / buttons / help），**零 Ink / React import**（护栏测试扫源码）；同文件导出 `renderApprovalText`（非 TTY 出口，与 TTY 逐行同源）、`isPlainApproval`、`analyzeApproval`→可渲染对象的 `describeImpact`、`fileLineNumbers`（按 hunk 头把 diff 下标还原成**文件行号**）、`analyzableDetail`（shell 命令文本按「新增源码行」参与规则匹配）
- **`src/utils/text-width.ts`（新增）**：`displayWidth` / `truncateToWidth` / `wrapToWidth` / `stripAnsi`（CJK 与全角算 2、emoji 与 VS16 序列算 2、组合符号/零宽/ANSI 算 0）——**禁止用 `.length` 判宽度**（中文行必然溢出边框）；diff 行**截断**、解释性散文**折行**两把尺子分开（见下方 Fixed 第 1 条）
- **`src/ui/toggle-throttle.ts`（新增）**：`createToggleThrottle(apply, opts)` 80ms 展示态节流（`RENDER_THROTTLE_MS`），语义为**丢弃中间态**（连按 10 次最多 2 帧），时钟/定时器可注入、无 `setInterval`、`dispose()` 清 pending（卸载不留悬挂 timer）
- **`src/ui/modals.tsx`**：`ApprovalModal` 重写为「角色 → 颜色 + 边框 + memo + useMemo」的纯外壳（组件内**零用户可见文案字面量**，护栏测试剥离注释后断言）；high=红 / medium=黄 / **low=绿不标红**；`PlanProgressView` 的硬编码中文一并迁入 i18n（`plan.progress*`）
- **`src/ui/App.tsx`**：`requestApproval` **先弹 plain 框再异步补 insight**（G2：绝不等待分析，`approvalSeq` 丢弃上一次审批的迟到结果）；`[v]` / `[?]` 走节流器且意图用 **ref** 维护（见下方 Fixed 第 2 条）；`y`/`n`/Esc/Ctrl+C 走 `finishApproval`，**语义与 v4.1.1 逐字节一致**（`y`→approve、`n`/Esc/Ctrl+C→reject、fail-closed），决议**不经过节流**
- **`src/tools/registry.ts`（`ApprovalInsightHint`）/ `edit.ts` / `shell.ts`**：`ApprovalRequest` 新增可选 `insightHint: { file?, intent? }`——`edit_file` 传目标文件与「新建 / 局部修改」，shell **刻意不传**（命令没有目标文件，影响面「不适用」而不是白扫一遍全库）
- **i18n（`zh` / `en`）**：`approval.*` 新增 rich 卡片键组（等级标题 / 操作意图 / 改动性质 / 影响面四态 / 风险点 / 关注行 / 折叠提示 / 按键 / `[?]` 说明）+ `plan.progress*`；**代码注释里写明「本组文案不得出现『危险』二字」**
- **发布门实测（`scripts/bench-approval-ui.mjs`，新增；`npm run bench:approval-ui`）**：三段分别计时（分析 / 文案 / Ink 首帧），端到端 **P95 8.83ms**（后续复跑 9.72 / 7.96 / 7.48 / 7.39ms，**预算 150ms**）、文案生成 P95 **≤0.54ms**、Ink 首帧 P95 **≤8.61ms**（最坏 36.51ms 首轮冷启动）；`tsup` 新增 `ui/modals` 入口仅供基准脚本 import 真实组件（不塞进库 barrel，避免 import 库的人白加载 Ink）

### Fixed — v5.0 T9 实测发现的两处真实缺陷

- **解释性散文被当 diff 行截断，`[?]` 说明的关键半句被砍掉**：早期实现所有行统一走 `truncateToWidth`——对 **diff 行**正确（源码不能折行），对**散文**就是信息丢失（「只是『建议重点关注』，不是结论」正好被省略号吃掉，恰恰是 T8 已知局限要求必须传到的那句话）→ 两把尺子分开：diff/命令行**截断**、标题/改动性质/影响面/风险点/关注行/说明**折行**（`pushWrapped` 处理缩进续行 + `maxLines` 兜底）；回归用例断言整句在且不带 `…`。详见 `docs/09-踩坑记录/2026-10-28-审批卡散文按宽度截断导致说明被砍掉.md`
- **连按 `v` 读到旧渲染快照，切换语义整段失效**：`useInput` 里用 `!diffFull`（渲染快照）算意图，同一批 React 更新内 10 次按键算出的目标值**全是 `true`**，节流器「丢弃中间态」忠实地把错误合并成看似合理的结果（10 次连按停在展开态）→ 展示态逻辑真值改用 **ref**（同步赋值），`requestApproval` / `finishApproval` 双入口 ref+state 一起归零；「意图正确」与「节流生效」分开测（`toggle-throttle.test.ts` 原子断言 apply 次数 ≤3 且最后一次值正确）。详见 `docs/09-踩坑记录/2026-10-28-连按v意图读到旧渲染快照.md`

### Known limitations — v5.0 T9

- diff 折叠只保「⚠️ 行 ± 2 行」：多 hunk 的大改动需要按 `v` 才看得到全貌（性能红线的代价，刻意接受）
- 「建议重点关注」的行号由 hunk 头推算，hunk 头非标准/被截断时回退到 diff 下标，可能与真实文件行号有偏差
- 影响面仍是「谁 import 了我」的近似（不做 AST）：动态 import 拼接路径、字符串路径引用不计入

### Added — v5.0 M2 审批透明化 T10/T11：拒绝复盘 + 配置降级（2026-10-28 完成，M2 封板）

> 定位：T9 让用户「看得懂」审批，T10 让「拒绝过的原因能被记住」，T11 让「想要原味审批 / 慢机器不卡」有出口。140 文件 / 1869 用例全绿（较 T9 基线 +4 文件 / +64 用例）。

- **`core/reflection-store.ts`（新增，T10）**：拒绝复盘记录（ADR-042 / §4 D72）。`buildReflection`（纯函数：类别去重 + 上限 5 / 关注行上限 10 / **未分析写 `unknown` 而非 `low`**）+ `appendReflection`（**O_APPEND** 单次追加，**永不抛错**，失败返 `{ok:false}`）+ `readReflections`（按时间倒序、同毫秒后写的在上、损坏行跳过并计数、`limit`）+ `clearReflections`（幂等）+ `isReflectionsEnabled`（环境变量 > config 双轨，**非法值回落下一层而非回落默认**）
- **`cli/reflect.ts`（新增，T10）**：`concertoai reflect list [--limit N]`（倒序表格：时间 / 级别 / 文件 / 风险类别，按**显示宽度**补空格中文不糊版；未分析显示「— 未分析」不冒充低风险）+ `reflect clear [--yes]`（**非 TTY 无 `--yes` fail-closed**：复盘是不可再生的判断历史，不让脚本静默清空；`（y/N）` 回车 = 取消，与审批框回车 = 批准刻意不同）；`--limit` 非法时如实提示后按默认 20 继续
- **`ui/App.tsx`（T10）**：拒绝时 `finishApproval(false, request, insight)` → `recordRejection` **fire-and-forget**（决议先 `resolve(false)`，写盘不阻塞退出，G2′）；新增 `notice` 中性提示行（「已记录到本地复盘」用灰字，不复用 error 红字——拒绝是正常操作不是报错）；`reflectionsEnabled` 缺省读 `CONCERTOAI_REFLECTIONS`
- **`store/config.ts`（T11）**：新增 `ApprovalInsightMode` / `ReflectionsMode` + 默认常量 + `validateConfigValues`（**非法值提示一次不抛错**，与 `pricingHolidays` 同口径）+ `isApprovalInsightMode` / `isReflectionsMode` 类型守卫；`ResolvedConfig` 新增 `approvalInsight` / `reflections`（**环境变量在解析层合并**，入口不再各读一份）
- **`concertoai config set`（T11）**：支持 `reflections <on|off>` / `approvalInsight <rich|plain>`——拒绝提示里承诺的命令**必须真能用**；非法值 **fail-closed 不写盘**（与「读取时宽容」刻意相反：写入是用户明确表达意图的时刻）
- **i18n**：`reflect.*`（22 键）/ `cli.reflect.*`（3 键）/ `approval.impactNotNeeded`（第五态）中英双语
- **测试**：`tests/core/reflection-store.test.ts`（22）+ `tests/cli/reflect.test.ts`（15）+ `tests/ui/approval-reflect.test.tsx`（8）+ `tests/ui/approval-degrade.test.tsx`（12）+ `tests/store/config.test.ts`（+5）+ `tests/setup.ts`（全局测试隔离）

### Fixed — v5.0 T10/T11 实测发现的三处真实缺陷

- **`npm test` 把测试数据写进开发者真实复盘记录**（T10 让既有缺陷产生副作用）：`reflections` 默认 on + 写入路径是真实 `~/.concertoai/reflections.jsonl` + T9 集成测试会走真实「按 n 拒绝」→ 一次全量跑完多了 **16 条**垃圾记录（project 全是 `mkdtemp` 临时目录名）→ 新增 `tests/setup.ts` 全局 `CONCERTOAI_REFLECTIONS=off` + App 缺省读该环境变量 + 要测写入的用例**显式**开启 + 护栏用例断言「未传 prop 时遵循 env=off」；受影响的「默认 on」配置测试在 describe 内 `vi.stubEnv('')` 显式声明前提。详见 `docs/09-踩坑记录/2026-10-28-测试污染真实复盘记录.md`
- **分析被降级时复盘把所有编辑记成「低风险」**：`analyzeApproval` 降级时 `hits` 为空 → `levelOf([])` 返回 `'low'`，直接记录会让非 TTY / CI 环境下的复盘表一片「✅ 低」而事实是**根本没分析**（`undefined` 只覆盖了「分析未到达」）→ 判据改用 `insight.degraded`，`buildReflection` 侧 `unknown` 时同时丢掉 categories。详见 `docs/09-踩坑记录/2026-10-28-降级未分析却记录成低风险.md`
- **【T8/T9 存量缺陷】低风险不扫影响面，UI 却说「你的项目太大」**：`emptyImpact()` 缺省 `skipped`，而 `skipped` 的文案是「影响面未分析（项目过大，文件数超过 2000）」——单文件临时项目也会被这么说（实测在 T11 对照组截图里看到）→ `ImpactSummary.status` 新增第五态 **`not-needed`** + 独立文案「低风险改动，未做影响面扫描（仅中高风险才扫）」，`skipped` 现在只表示真超限。详见 `docs/09-踩坑记录/2026-10-28-低风险未扫影响面被说成项目过大.md`

### Known limitations — v5.0 T10/T11

- 复盘只记「编辑类拒绝」：shell 命令拒绝不记（命令没有文件风险面，`file` 会为空）——若要覆盖需先定义「命令的影响面」语义
- `reflect list` 不做按项目 / 等级过滤（当前 `--limit` + 肉眼够用；等 M5 本地指标再考虑）
- 复盘记录无自动轮转（只追加不清空）：一天几十条量级下暂无问题，若长期使用需配合 `reflect clear`

### Changed — v5.0 M1

- **计价时段与 ollama 切换时段解耦**（T7 / R7）：`core/peak-time.ts` 拆 `PRICING_PEAK_RANGES` + `isPricingPeakTime`（厂商定价事实）与 `SWITCH_PEAK_RANGES` + `isPeakTime`（可被用户关闭的切换策略），`PEAK_TIME_RANGES` 保留为切换口径别名；`costFor` / `cacheHitCostFor` / `costForProvider` / `costProfileFor` 统一接受 `at` 时间注入，Provider 层以 `now()` 构造注入（消除「白天测高峰价、晚上测空闲价」的时间依赖 flaky）
- **审批类别扩展**：`ApprovalRequest.kind` 增加 `'model'`（模型升级确认），与 edit/shell 共用同一 fail-closed 决议机制

### Fixed — v5.0 T7 修订（用户核对官方定价页后）

- **flash 价格按官方订正**（原任务书数字有误）：缓存命中 0.05/0.10 → **0.02/0.04**，输入（未命中）1.5/3.0 → **1/2**（空闲/高峰，元每百万 token）；输出 4.5/9.0 与 pro 全部数字经核对无误。来源：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing>（已落 ADR-038）。连带：flash→pro 切换倍数由「≈3.0 倍」变为「≈3.7 倍」，`/model` 与 `auto` 文案同步
- **计价高峰排除中国法定节假日 + 纳入调休上班日**（`src/core/holidays.ts` 新增）：`计价工作日 = (周一~周五 且 非法定节假日) 或 调休上班日`；节假日优先于调休（同日两者都有 → 按节假日算，fail-safe 向便宜）；**切换口径 `isPeakTime` 保持不变**（v2.2 语义，避免静默改变用户已配置的 ollama 切换行为）。节假日数据**不内置推测值**（国务院逐年发布，猜错一天 = 算错钱），支持 `config.pricingHolidays: { holidays, makeupWorkdays }` 运行时装载；非法日期提示后忽略；**未配置时 `concertoai balance` 显式提示「可能显示错误档位」**，不静默犯错
- **【存量缺陷】v3 配置迁移后 `legacy` 里的字段全部失效**（v4.0 起潜伏）：`migrateV3ToV4` 把 `allowlist` / `peakTimeStrategy` / `mcpServers` / `sessionDir` / `locale` 等收进 `legacy` 子对象，但全仓**零处读取** `legacy`（消费方都读顶层）→ 迁移「成功」但这些配置全失效（白名单要重批、MCP 不启动、高峰策略回落 ask）。本轮因新增 `pricingHolidays` 走同一路径而暴露，`loadConfig` 读取层新增 `flattenLegacy`（**顶层优先**，legacy 只补缺失键，不改写磁盘）+ 2 条回归用例。详见 `docs/09-踩坑记录/2026-10-27-配置迁移legacy字段无人消费.md`

## [4.1.1] — 2026-08-17

> v4.1.0 发布后热修（热修代码 2026-08-16，发布动作 2026-08-17）+ 专家手工测试 mt43 暴露的 preflight P0。117 文件 / **1404** 用例全绿（+14）。
>
> **归档说明（2026-11-07）**：本小节此前**缺标题**，条目散落在 `[5.0.0]` 小节内——读 CHANGELOG 的人会以为这些 workflow 修复属于 v5.0.0（实质性归类错误，不只是格式问题）。同批校正用例数：原写 1402 是热修阶段中间值，按发布门一手证据（tag `v4.1.1` → `a4dae3d` bump → `345b032` 标题「verify 1404」）校正为 **1404**，与 `[5.0.0]` 发布门描述里的「v4.1.1 为 117 文件 / 1404 用例」一致（两条独立路径同值）。

### Fixed

- **release 模板依赖推断叠加生成环 → workflow run 崩溃**（真实手工测试复现，证据 `docs/11-手工测试结果/v4.0-test-result.md`）：模板预置 `build depends: [test]` + 推断新增 `test 依赖 build` → `CyclicDependencyError: test → build → test` unhandledRejection 进 crash.log。双层修复——① 根因层 `inferDependencies` 推断每条边前 `hasDependencyPath` 环检测（目标已依赖来源则跳过，不再生成环）；② 防御层 `executor` 捕获 `CyclicDependencyError` 转友好失败结果（`WorkflowRunResult.cycle` 环路径 + CLI `runFailedCycle` 文案「💡 编辑 release.yml 移除互相依赖的 depends」），不再崩溃；③ 兜底层 `safeAction` 泛型化包住 workflow action，未预期异常统一「命令执行失败 + 💡 下一步」出口。回归测试 executor 改断言 + parser 2 用例（直接环/间接环）
- **Windows 下 `npm run <script>` 失败真实错误丢失**：npm 包装脚本把子命令（tsc/biome 等）错误透传到 **stdout**、`err.stderr` 为空 → 摘要只显示无用的「Command failed: npm run typecheck」。`defaultRunCommand` 失败时合并 stdout+stderr，两者皆空才退回 err.message。4 回归测试
- **biome format/lint 错误摘要无操作性**：此前命中 diff 头 `× Formatter would have printed…`（不知道哪个文件/怎么办）→ 改为识别 `<file> format/lint ━` 文件标题行 + 附「建议运行 biome check --write . 自动修复」。2 回归测试
- **preflight 用户拒绝（n）/非 TTY 静默退出**：`preflightAndInit` 拒绝继续时无任何输出直接返回 → 补「已停止执行，请先配置缺失项后重试」（i18n `preflightStopped` zh/en）。2 回归测试
- **preflight 自动初始化「装好了但跑不通」——biome 2.x 不兼容 + tsc 无 tsconfig 打印 help**（专家手工测试 mt43 暴露，证据 `docs/11-手工测试结果/v4.1.1-test-result.md`）：① `defaultBiomeJson()` 模板写死 1.9.4 schema + deprecated `recommended: true`，而 preflight 安装 `@biomejs/biome` 无版本上限 → npm 装到 2.5.8 → lint 报 `schema version does not match（Expected 2.5.8 / Found 1.9.4）` 必败 → 模板升 2.x（`$schema` 2.5.8 + `linter.rules.preset: 'recommended'`）；② typecheck 自动初始化只装 typescript + 注入 `tsc --noEmit`，裸项目无 tsconfig.json → tsc 不检查文件而是打印 help（exit 1）→ 新增 `defaultTsconfigJson()`（esnext/nodenext/strict/noEmit/skipLibCheck/verbatimModuleSyntax）+ autoInit 写文件 + checkPrerequisites 缺失检测（可自动修复）；③ error-summary 识别 tsc help 特征 → 摘要给出「缺少 tsconfig.json，npx tsc --init」可操作提示；biome 摘要由整行 ━ 标题改为「文件名 + 需要格式化/存在 lint 问题 + biome check --write .」。回归 3 用例 + `scripts/pty-drive-p0.mjs` 端到端 TTY 驱动（裸项目 → 自动初始化 → lint+typecheck 全过）

### 测试（v4.1.1）

- 新增 10 用例：`tests/workflow/executor.test.ts`（循环依赖友好失败改断言）、`tests/workflow/parser.test.ts`（直接/间接环跳过 2）、`tests/utils/error-summary.test.ts`（format/lint 文件标题 2）、`tests/cli/workflow.test.ts`（stdout 合并 4 + preflight 停止 2）
- **v4.1.1 P0 追加 2 用例**：`tests/utils/error-summary.test.ts`（tsc help 特征 → 「缺少 tsconfig.json」提示 + biome 摘要去 ━ 断言 2）、`tests/workflow/preflight.test.ts`（tsconfig.json 缺失检测 + 默认 biome.json 2.x schema/preset + typecheck autoInit 写 tsconfig）
- **端到端验证**：`scripts/pty-drive-p0.mjs`（node-pty 真实 TTY：裸项目 → preflight 自动初始化 y→y → 断言「✅ 工作流 precommit 执行成功」+ failIf biome schema 报错 / tsc help）；`scripts/_ts7-check.mjs`（TS7 无 tsconfig help 行为实证）
- **基线校准**：117 文件 / **1404** 用例全绿（`npm run verify`）——热修阶段为 1402，P0 追加 2 后为 1404（原行写 1402 是中间值，2026-11-07 归档时按 tag 提交一手证据校正）

## [4.1.0] — 2026-08-15

> v4.1 定位：**体验打磨轮（Last-Mile UX）**——客户视角评价 5 个问题闭环（Missing script / F 假按钮 / 进度刷屏 / 输出淹没）+ 专家 5 建议 + 用户 3 反馈落地 + 发布前评审 4 条建议（loadWorkflow 错误传播 / retry:0 roundtrip / 安全模型 / CHANGELOG 确认），不做架构重构。117 文件 / 1390 用例全绿。

### Added

- **智能错误摘要 + 步骤输出截断**（`src/utils/error-summary.ts` + `truncate.ts`）：`extractErrorSummary` 识别 tsc（`error TS…`）/ biome（`× Found N errors`）/ npm（`npm error`）/ vitest（`FAIL`）关键行，兜底首行非空；`truncateMiddle` 头尾保留 + 中间省略标注；`workflow run` 失败先显示「💡 摘要：…」一行，再显示截断详情（4000 字符上限），消除 6 文件完整 diff 淹没提示
- **preflight 环境预检 + 轻量自动初始化**（`src/workflow/preflight.ts`）：`workflow run` 前三维预检（脚本缺失 / 依赖未装 `node_modules/.bin/<tool>` / 缺配置 biome.json）→ 打印报告 + 自动初始化操作计划 → 一次 y/N 审批 → 装 `@biomejs/biome`/`typescript` + 写 biome.json + `tsc --init` + 注入 scripts.lint/typecheck；test 无法猜框架仅提示；package.json JSON 读写 + 写入后校验，失败不落盘；非 TTY fail-closed 直接报清单退出
- **错误「下一步」指引 + CLI 风格统一**：workflow runFailed / workflowNotFound / safeAction 兜底统一「💡 下一步：…」具体命令（i18n zh/en 新增 `workflow.runFailedNext` / `cli.fatalNextStep`）
- **--help 增强 + 首次运行欢迎引导**：commander 自定义 help（开始使用 / 对话 / 项目 / 团队 / 运维 / 市场分组 + 每命令示例 + 新手三步「doctor 检查环境 → chat 开聊 → workflow 跑流程」）；chat 首次启动打印 3 行常用命令欢迎（`~/.concertoai/.welcome-seen` 标记文件，仅一次，mkdirSync 兜底）

### Changed

- **F 选项等待态闭环 + 60s 超时**：选 F 后进入等待循环——「请手动修改代码…Enter 重试 / a 放弃（60s 超时自动放弃回滚）」；超时 / Ctrl+C / 非 TTY → abort（fail-closed）；`promptLine` 扩展可选 `timeoutMs`（AbortController 竞速，缺省不超时，现有调用不变）
- **进度刷屏根因修复**：executor 创建 `TaskScheduler({ maxRetries: 0 })` 禁止内部静默重试（与失败恢复 UI R/S/F/A 架构冲突的根因）；步骤 `retry` 字段语义重定义为「用户通过 R/S/F/A 恢复后的重试次数上限」（缺省不限 = 旧行为不变，向后兼容；0 = 不允许恢复；N = 第 N+1 次恢复强制转 abort）
- **i18n 键重构**：`workflow.failureFixHint` → `failureFixWait` / `failureFixPrompt` / `failureFixInvalid`（en/zh 同构 317/317 一致）

### Fixed — v4.1（发布前专家评审建议，2026-08-15）

- **workflow 解析失败误报「工作流不存在」**（专家评审建议 1）：`loadWorkflow` catch 吞掉解析错误 → 手写 YAML 语法错（如内联列表 `depends: [lint]`）显示「工作流不存在」误导用户以为文件放错位置 → 新增 `loadWorkflowResult` 区分「文件不存在（ENOENT）vs 解析失败（真实错误 + 行号）」，CLI run/export 与 `/workflow` run/export 全部改用；解析失败展示「工作流 precommit 解析失败：第 7 行：depends 必须是列表…💡 请检查 YAML 语法（块状列表）」+ i18n `workflowParseError`（zh/en 同构）+ 3 回归测试
- **`retry: 0` export/import 后静默变「不限」**（专家评审建议 2）：`serializeWorkflowYaml` 此前 `retry > 0` 才输出 → `retry: 0`（= 不允许恢复）导出导入后语义静默变化 → 保留 `retry: 0` 输出，roundtrip 等价 + 回归测试

### 测试（v4.1）

- 新增 `tests/utils/error-summary.test.ts`（12 用例：四类摘要 + 截断边界）、`tests/workflow/preflight.test.ts`（10 用例）、`tests/cli/help.test.ts`（3 用例）；扩展 workflow F 等待态 7 用例、executor retry 语义 5 用例、loadWorkflowResult 3 用例、retry:0 roundtrip 1 用例、i18n 补键断言
- **真实 TTY 交互验证**（发布门补齐，2026-08-15）：`scripts/pty-drive.mjs`（node-pty ConPTY 驱动真实伪终端，子进程 `stdin.isTTY=true`）5 场景 C1-C5 全 PASS——preflight 自动初始化（y→计划→y→真实 `npm install` → lint 跑通）/ F 等待 Enter 重试 / F 等待 a 放弃回滚 / F 等待 60s 超时自动放弃 / 审批节点 y 继续；一键复现 `node scripts/pty-drive.mjs all`（C1 需网络、C4 需等 60s）
- **基线校准**：117 文件 / 1390 用例全绿（`npm run verify`）+ TTY 交互 5 场景全 PASS

## [4.0.1] — 2026-08-15

> v4.0.0 发布后专业审核（8.5/10）收尾补丁：修复 2 个真实端到端 bug（npm v4.0.0 携带）+ 文档/统计/归档同步 + team 静音回归。112 文件 / 1337 用例全绿。

### Fixed

- **Ctrl+C 被误判为崩溃**（用户实测）：workflow / plugin / provider 三处 `readline/promises` 的 `question()` 在 Ctrl+C 时抛 AbortError 未被捕获 → crash-handler 的 unhandledRejection 写 crash.log + exit(1)（用户主动取消被当崩溃，污染 crash.log 误导排查）→ 抽共享 `src/cli/prompt.ts`（promptLine 捕获 AbortError → undefined，Ctrl+C 视为正常取消，非 TTY → undefined，其他错误原样上抛）+ crash-handler 兜底（AbortError 不写 crash.log、退出码 130 SIGINT 惯例）
- **`/review --fix` 回滚项 reason 语义**：A 类写盘后 verify 失败被回滚的项，修复报告 reason 仍显示「待批量审批」而非「修复后验证失败，已自动撤销」（语义误导；真实端到端发现）→ `rolledback` 分支显式写 `reasonVerifyFailed` + 回归断言
- **LSP CodeAction「🔧 用 ConcertoAI 修复」在配置 `files.includes` 的项目中缺失**：biomeFixEdits 临时副本放系统临时目录被 biome.json includes 忽略（biome 处理 0 文件）→ 副本优先放项目 `src/`（无 src 回退 tmp）+ 2 个真实 biome 集成测试
- **Windows 下 LSP 真实诊断静默为空**：`execFileAsync('npx.cmd')` 抛 EINVAL（Node 无法直接 spawn .cmd）→ 改 `spawn(cmd, { shell: true })`（与 tools/shell.ts 跨平台策略一致）

### Changed

- **失败恢复 [F] 选项提示**：选 F 后打印「F 仅重跑失败步骤（不会自动修复），请先手动修改代码」——消除「F 会自动修」误解（i18n zh/en 新增 `workflow.failureFixHint`；v4.1 进一步升级为等待态闭环）
- **provider auth 取消提示**：Ctrl+C 取消认证时打印「已取消认证」而非误报「API Key 不能为空」（i18n zh/en 新增 `provider.authCanceled`）
- **precommit 模板前置说明**：description + lint 步骤 description 补「需项目已配置 lint/typecheck/test 脚本与格式约定（biome.json）」（覆盖「Missing script: lint」与 Windows CRLF/空格缩进 vs biome LF/Tab 默认冲突；v4.1 preflight 自动初始化闭环）
- `runTeamCommand` 新增 `silent` 选项：/orchestrate（chat 内）调用置 true，抑制 stdout/stderr 直写污染 TUI（进度经 onProgress、汇总经返回值承载）
- `docs/10-手工测试/07.5-快速执行卡` 归档至 `docs/03-开发计划与任务/archive/`（完整版在 docs 根）
- TASKS.md 总览同步 v4.0（161→214 任务）、ARCHITECTURE.md 5 处过期同步、07.8 统计 61→62 + 用例 1334→1337

## [4.0.0] — 2026-08-14

> v4.0 定位：**可扩展的插件化 AI 开发平台**——架构拐点（major），破坏性变更集中在新增面（config 格式 / CLI --provider / Plugin 接口），旧命令 / 会话 / 技能平滑迁移。M0~M8 全部落地：112 文件 / 1334 用例全绿，`npm audit` 0 漏洞，CI 三平台（ubuntu/windows/macos）。

### Breaking Changes — v4.0（已落地）

- **config.json 格式升级**（v3 → v4）：`model` 字段 → `defaultProvider` + `providers` 字典。启动时自动迁移（备份 `config.v3.bak` + `_migrated` 幂等标记），`-m` CLI 参数保持兼容（映射到 defaultProvider.model）；`concertoai config restore` 一键回滚
- **CLI 新增 `--provider`**：临时切换 Provider（`concertoai --provider openai`）；`concertoai provider list / auth` 子命令（Provider 认证 Key 安全存储）
- **工具与 Agent 注册改 Plugin 接口**：v4.0 起 Plugin 是公共 API（semver），内置 Provider / 工具 / 技能 / Agent 统一实现 Plugin 接口；旧注册方式保留兼容层
- **插件必须 ESM**：与 ConcertoAI 运行时（ESM）一致；CJS 插件在 v4.0 拒绝加载（明确报错提示迁移）
- **市场 schema 扩展 `plugins[]`**：兼容旧 `skills[]` / `agents[]`（installer 按 type 分派，零破坏）；`concertoai plugin` 命令族（install/list/remove/browse/recommend）
- **`concertoai workflow` 命令族新增**：工作流 YAML（steps/depends/retry/rollback/require:approval）+ 4 内置模板 + `workflow run <name>`（DAG 依赖排序 + SnapshotManager 整体回滚）
- **会话格式兼容**：JSONL 不变，新增 `session.version: 4` 字段（v3 会话可继续读取）

### Added — v4.0（已落地）

- ✅ **`/review --fix`（M1 已落地）**：审查后一键自动修复——A/B 类分批（🟢 suggestion 可定位文件 → A 类尝试模型补丁；🔴 critical / 🟡 medium / 无文件 → B 类需人工判断）+ 一次批量审批 diff 摘要（fail-closed）+ snapshot-guard 快照回滚 + 增量 verify（lint+type 段）+ 报告底部「修复结果」区块（✅已修复 / ⚠需人工 / ❌自动回滚，每条带 diff 摘要），≤2 次交互；`reviewer/autofix.ts` 复用 self-heal snapshot-guard 状态机
- ✅ **`concertoai workflow`（M2 已落地）**：DAG 工作流引擎——4 内置模板（init-ts / upgrade-deps / release 含审批节点 / precommit）+ `workflow init` 交互选模板生成 `.concertoai/workflows/<name>.yml` + `workflow run <name>`（TaskScheduler 拓扑排序/并行/重试 + 审批节点 require:approval 暂停 + 失败恢复 R/S/F/A + SnapshotManager 整体回滚 + onProgress 进度推送）+ `workflow export/import` 分享（YAML 可提交 Git）+ `workflow create "<自然语言>"` 模型生成（非法降级人工编辑）+ 依赖推断提示确认（不静默写入）+ chat 内 `/workflow`；`src/workflow/` 复用 orchestrator/scheduler + transaction
- ✅ **多 Provider 切换（M3 已落地）**：DeepSeek / OpenAI（兼容协议，baseUrl 可配）/ Ollama（本地探测 /api/tags）任意切换——`concertoai --provider openai` 临时切换 / `config set provider openai` 持久化 / `provider list` 状态（🟢/🔴/🟡）+ `provider auth <name>` Key 安全存储（0600）+ config v3→v4 自动迁移（备份 + `_migrated` 幂等 + `config restore` 回滚）+ doctor 模型推荐（复杂度×预算×本地 Ollama + 月成本预估）+ 启动 fallback（主 Provider 故障自动切备选 ≤1 次）+ StatusBar 成本对比/会话结束 vs DeepSeek 估算
- ✅ **插件系统（M4 已落地）**：plugin.json 规范 + PluginLoader 双路径扫描（全局 `~/.concertoai/plugins/` + 项目 `.concertoai/plugins/`，ESM 强制非 ESM 拒绝并明确报错）+ PluginRuntime 动态装配（entry `create(ctx)` 单工具/多工具 → 工具注入 ToolRegistry 带 pluginSource/pluginPermission）+ 六类权限（read/write/network/shell/knowledge/mcp）安装时清单审批（彩色图标，拒绝 CANCELED 不落盘）+ 运行时两层校验（调用门槛粗粒度声明检查 fail-closed + `ctx.guard` 白名单细粒度 network/shell/mcp）+ shell 权限 guard 通过后仍走宿主审批流（插件不可绕过）+ 权限拒绝写审计日志；4 内置示例插件（git-status / api-docs / todo-tracker / release-helper）
- ✅ **插件市场（M4 已落地）**：MarketRegistry 扩展 `plugins[]`（兼容旧 skills[]/agents[]，installer 按 type 分派零破坏）+ `concertoai plugin install/search/list/remove/browse/recommend/popular`（下载 + sha256 校验 + 权限确认；browse 分类含下载量+评分；recommend 项目特征启发式；popular Top 10）+ chat 内 `/plugin` + 内置注册表 4 示例插件条目
- ✅ **多 Agent 并行 `team --parallel`（M5 已落地）**：自然语言「同时/并行/分别/各自/并发」自动触发并行分支 + 显式 `--parallel` 开关；拆解任务按依赖分层（复用 topologicalSort wave 分层，层内并行/层间串行）；纯串行链降级串行 + 提示「无法拆解为可并行任务」；组内文件冲突检测（复用 detectFileConflicts）+ 冲突组整组串行化（避免并行写同一文件竞态）+ 汇总报告提示「⚠️ A 和 B 都修改了 X，请检查保留哪个版本」；每任务独立 AgentContext/taskId（上下文/工件隔离）+ 独立 SnapshotManager 事务（成功 commit / 失败 rollback）；审批 fail-closed（拒绝不执行任何 Agent）；`src/orchestrator/parallel.ts` 复用 runTeamLoop 小闭环
- ✅ **LSP 三来源诊断 `concertoai lsp --stdio`（M6 已落地）**：LSP 3.17 最小闭环（JSON-RPC 2.0 + Content-Length 帧，跨平台 CRLF/LF，零运行时依赖）——VS Code 一行配置即可连接；保存 .ts/.tsx → 三来源诊断推送 Problems 面板：biome lint → Warning / tsc type → Error / self-heal 静态规则（未使用 import、显式 any、console.log）→ Information；CodeAction「🔧 用 ConcertoAI 修复」（biome check --write 临时副本生成整文件替换 diff，服务端不直接改用户文件）与「移除未使用的 import / console.log」行删除，应用后 didChange 触发重新诊断 → 诊断消失闭环；`src/lsp/` 协议/帧/诊断/服务器四模块 + `tests/lsp/` 35 用例；Web UI + VS Code 扩展骨架延后 v4.1
- ✅ **TS7 评估 NO-GO（M7 已落地）**：调研报告覆盖四维度（原生 type stripping / erasableSyntaxOnly / 工具链兼容 / Node 运行时），实证扫描 12 处不可擦除语法（1 enum + 11 参数属性）；决策：**锁定 TS 5.9，v4.1 再评估**（收益趋近 0——构建走 esbuild 不依赖 tsc 产物；成本真实 + 生态适配未验证）；ADR-037 / 决策表 D60；渐进准备（新代码避免 enum/参数属性/namespace）

### Fixed — v4.0（M4 收尾落地）

- **argv.json 字段语义修正（更正 v3.4 §六 错误结论，踩坑记录 §七）**：正确字段是**单数** `disable-extension`（值 = 字符串数组，禁用指定扩展）；复数 `disable-extensions` 只接受布尔值（true = 禁用全部），写成数组 VS Code 类型不匹配**静默忽略** → 禁用从未生效 → 崩溃第四次复发。`vscode-health.ts` 校验逻辑同步修正：单数+数组 ✅ 正确；复数+数组 ❌ 无效（本次根因，告警）；复数 true ⚠️ 合法但激进（提示改用单数）；`detectAiExtensions` 识别复数 true = 全部禁用（不误报"已装未禁用"）；i18n zh/en 文案同步 + 测试用例改写（vscode-health.test.ts 28 用例）

- ~~LSP 诊断（P2）~~：✅ M6 已落地（`concertoai lsp --stdio` 三来源诊断 + CodeAction）；Web UI / VS Code 扩展骨架延后 v4.1
- ~~team --parallel（P2）~~：✅ M5 已落地（自然触发并行 + 结果汇总 + 文件冲突提示）

## [3.4.0] — 2026-08-12

> v3.4 定位：**审查建议闭环 + i18n/正则完整性加固 + VS Code 崩溃防护**（小版本收尾 + 环境健康功能）。

### Fixed — v3.4（M1 审查建议闭环 S-C1 / I1 / I2 / I3）

- **collectKeys 加 maxDepth 兜底**（S-C1，`tests/i18n/en.test.ts`）：递归深度上限默认 5，超限抛清晰错误（含 maxDepth 值与路径），防未来 3 层嵌套字典栈溢出；现有 ≤2 层字典不受影响
- **feedback 数据层 i18n**（I1，`snapshot-guard.ts` 3 处 + `model.ts` 5 处）：`suggestionFor` 与「用户拒绝 / 写盘失败 / 已回滚」建议文案移入 `selfHeal.feedback*` 键组（feedbackBuildFailed / feedbackTestFailed / feedbackTypeError / feedbackFormatError / feedbackUnknown / feedbackDenied / feedbackWriteFailedRolledBack / feedbackWriteFailed），`--lang en` 下 self-heal 报告全路径不再混合中英
- **tsc 正则去 `gm` + 全项目 `/[gimy]` 复核**（I2，`classifier.ts`）：`TSC_ERROR_RE` / `TSC_ERROR_PRETTY_RE` 常量去标志位，使用处 `new RegExp(source,'gm')` 显式带（行为等价）；同步清理 `ANSI_RE`（classifier）、`mapOffset` 内联 `\r\n`（edit.ts）、`SECRET_PATTERN`（read.ts）、`CJK_RE`（tokenizer.ts）、`FILE_REF_RE`（planner/deps.ts）——全项目无带 `g` 标志常量残留（`/i` 单独使用无 lastIndex 陷阱保留）
- **en 字典 CJK 校验**（I3，`tests/i18n/en.test.ts`）：非空英文断言增加「不含 CJK（\u4e00-\u9fff）」校验，en 字典误抄中文会红；新增负面测试（含中文 mock 字典断言失败）

### Added — v3.4（M3 VS Code 崩溃防护）

- **`concertoai doctor --vscode`**（`src/cli/vscode-health.ts` 新增 + `doctor.ts` / `index.ts` 接线）：VS Code 四维只读健康诊断，单项 ✅/⚠️/❌ 标记，破坏性动作仅输出建议命令——
  - 进程数：Windows `tasklist` / POSIX `ps` 计数，>60 严重 / >40 警告 / ≤40 正常（对应 14 窗口×AI 扩展组合爆炸场景）
  - 崩溃转储：Crashpad `reports/*.dmp` 数量 + 总体积（>5 个或 >100MB 告警 + 平台清理命令）
  - AI 扩展：`code --list-extensions` 对照已知 AI 扩展清单（>3 告警）+ 已装未禁用核对（建议 `code --disable-extension <id>`）
  - argv.json：`~/.vscode/argv.json` 核对 `disable-extensions`（**复数**）字段名 / 值格式（数组或 true）/ 扩展 ID 双引号；Windows 无效位置 `%APPDATA%\Code\argv.json` 检测（踩坑记录 §六：单数字段名导致禁用从未生效）
- **doctor.vscode i18n 键组**：zh/en 同构 28 键（`vscodeProcess*` / `vscodeDump*` / `vscodeAiExt*` / `vscodeArgv*` / `vscodeTitle`），en 全英文过 CJK 断言

### 测试（v3.4）

- 新增 `tests/cli/vscode-health.test.ts`（28 用例：进程数解析/阈值、转储统计/路径、扩展解析、argv.json 字段名/值格式/ID 引号/无效位置、doctor --vscode 集成回归）
- `tests/i18n/en.test.ts` 新增 maxDepth 超限 + CJK 负面测试（2 用例）
- **基线校准**：89 文件 / 1044 用例全绿（`npm run verify`），npm audit 0 漏洞

## [3.3.0] — 2026-08-11

> v3.3 定位：**消化 v3.2 审查遗留 + 质量收尾**（v3.2 审查报告 9.2/10 标注的「v3.3 方向」5 项全部落地，不做新功能面）。

### Fixed — v3.3（审查遗留 W1/W2）

- **lint:fix 失败 break 语义显式化**（W1，`src/loop/self-heal/repair.ts`）：`npm run lint:fix` 非零退出时补注释 + log「剩余 type 错误已跳过（环境问题），转人工」，说明显式转人工语义（行为不变，仍 break）
- **全局正则常量去 `g` 标志**（W2，`src/loop/self-heal/classifier.ts`）：`BIOME_RULE_ERROR_RE` / `BIOME_FORMAT_ERROR_RE` 定义不再带 `g`（消除 `lastIndex` 残留陷阱），使用处按需 `new RegExp(source, 'g')` 行为等价

### Changed — v3.3（完善建议 S1-S3）

- **self-heal 文案 i18n**（S1）：`selfHealPhaseLabel` / `actionLabel` / `formatSelfHealReport` 硬编码中文 → `src/i18n/zh.ts` / `en.ts` 新增 `selfHeal` 分组（阶段标签 6 + 动作标签 3 + 报告文案 15），`--lang en` 下状态条/报告全英文；`selfHealPhaseLabel` 公共签名不变
- **`resolveApiKeyCached` 缓存语义注释**（S3，`src/cli/common.ts`）：明确「缓存永不过期，仅适用 CLI 一次性进程；长驻进程应 `clearApiKeyCache()` 或直接 `resolveApiKey()`」
- **存量解析测试迁移**（S2）：`tests/agents/qa.test.ts` 内联 vitest 样本（`PASS_OUTPUT`/`FAIL_OUTPUT`）→ 样本库 `platform-samples.ts`（全绿用 `VITEST_PASS_WIN`、新增 `VITEST_FAIL_MIXED_POSIX`），消除样本散落

### 测试（v3.3）

- 样本库新增 `VITEST_FAIL_MIXED_POSIX`（POSIX 双失败文件 + ❯/× 混合形态）
- qa.test.ts 22 用例迁移后语义不变、用例数不减；i18n en.test.ts 键一致性断言覆盖新分组
- **基线校准**：88 文件 / 1014 用例全绿（`npm run verify`），npm audit 0 漏洞

## [3.2.0] — 2026-08-11

> v3.2 定位：**跨平台可靠 + 长任务可感知 + 代码可维护**（v3.1 核心功能已完整，聚焦把「事后修补」固化为「事前防线」，不做新的大功能面）。

### Added — v3.2（跨平台兼容性）

- **CI 三平台矩阵**（`.github/workflows/ci.yml`）：`strategy.matrix os: [ubuntu-latest, windows-latest, macos-latest]`，Windows 专属问题（spawn ENOENT / `__dirname` / 路径解析）CI 前置拦截
- **spawn 命令适配审计**（T1.2）：Windows 下 `.cmd`/`.bat` 一律 `shell: true` 或经 `getPlatformAdapter` 命令兼容层（`npx` → `npx.cmd` / `cat` → `type` / `tail` → `Get-Content` / `grep` → `findstr` / `rm -rf` → `rmdir` / `mkdir -p` / `sed -i` BSD 适配）
- **UNC 路径处理**（`src/store/projects.ts`，ADR-031）：`normalizeProjectPath` 盘符/UNC 双分支 + `isNested` 分隔符边界比较；项目注册表支持 `\\server\share\` 网络共享路径（规范化 + 嵌套拒绝）
- **EXDEV 跨盘回退**（`src/store/accounts.ts`）：原子写 rename 失败捕获 EXDEV → copyFile + unlink 回退（对齐 `migrateLegacyHome`）
- **跨平台样本库**：`tests/fixtures/platform-samples.ts`（Windows 反斜杠+盘符 / POSIX 双样本、CRLF/LF），解析类测试统一复用

### Added — v3.2（长任务可感知 + 用户体验）

- **team / /orchestrate 进度推送**（T4.1）：`runTeamCommand` 新增 `onProgress` 回调（拆解「📋 已拆解 N 个任务」/ 每轮闭环「🔁 第 x/5 轮 实现/审查/验证」/ 收尾「✅/❌」），CLI stdout 与 chat 消息流渐进推送，不再黑盒等待
- **self-heal 阶段进度**（T4.2）：`SelfHealPhase`（verify/lint-fix/model-fix/verify-fix/rollback/done）+ `onPhase` 透传，状态条 activeTool 随阶段动态更新
- **project / account 视觉**（T4.3）：`project list` 三列表格（名称|路径|注册时间）+ 当前 cwd 项目 ★（当前）chalk.green 高亮；`account list` active 绿色高亮
- **whoami 修复提示 + doctor 账号完整性**（T4.4）：账号缺失时输出可复制命令 `concertoai login <name>`；doctor 新增账号完整性检查项（无 active→ok / 指针指向缺失账号→fail + 修复命令）
- **启动期缓存**（T4.5，ADR-029）：`resolveApiKeyCached` / `loadProjectRegistryCached` 模块级缓存（同一进程、同一 accountsRoot/registryFile 只读一次），CLI 入口 `getApiKey`/`doctor`/`preAction`/`resolveProjectForCwd` 统一走缓存
- **Agent 市场版本管理**（T5.4）：`/agent list` 拉注册表对比「已安装 vs 最新」（落后「↑ 可更新到 <latest>」/ 最新「最新」/ 下架不标注，网络失败降级同步列表）；`/agent update --all` 批量更新（逐条 ✅/⏭️/❌，单个失败不影响其他）

### Changed — v3.2（质量与可维护性）

- **self-heal 模块化重构**（ADR-030）：`src/loop/self-heal.ts` 870 行单文件 → `classifier.ts`（四段解析）/ `repair.ts`（修复执行器）/ `snapshot-guard.ts`（快照状态机）+ `index.ts` barrel，单文件 ≤400 行；公共 API（`runSelfHeal`）不变
- **增量 verify**（T2.3）：lint 修复后仅 rerun lint 段（`runLintOnly`），通过则跳过全量 verify（调用次数 3 → ≤2）
- **快照失效通知**（T2.4）：`RepairVerifyResult.snapshotWarning` 字段，快照登记失败置位并在 /self-heal 报告与 CLI 输出展示
- **audit export 损坏行统计**（T3.2）：`exportJson` 返回 `{ entries, skipped }`，CLI 输出「共 N 条记录（跳过 M 条损坏行）」不静默
- **/orchestrate diagnostics**（T3.3）：`TeamCommandResult.diagnostics?` 字段，拆解失败记录原始模型输出（截断 ≤500 字符），区分「格式解析失败」vs「网络超时」
- **inferErrorCode 英文关键词**（T3.4）：outside sandbox / command not found / spawn ENOENT 英文关键词回归（en locale 样本）

### 测试（v3.2）

- 新增 `tests/cli/common.test.ts`（启动缓存 4 用例）、`tests/e2e/platform-e2e.test.ts`（Windows spawn 回归 + UNC 路径规范化 E2E）、`tests/fixtures/platform-samples.ts`
- 扩展：team onProgress 回调序列（单元 + E2E 全链路）、self-heal 增量 verify（单元 + E2E）、slash-agent 版本对比 + update --all（+9）、doctor 账号完整性、project 三列表格高亮、whoami 修复命令、self-heal 阶段序列
- **基线校准**：88 文件 / 1004 用例全绿（`npm run verify`），npm audit 0 漏洞

## [3.1.1] — 2026-08-11

### Fixed — v3.1.1 补丁（Windows/ESM/解析边界回归）

- **Windows QA 回归**（`src/agents/qa.ts`）：`ChildProcessQaRunner` 以 `shell: false` spawn `npm.cmd` → `.cmd` 无法被 CreateProcess 直接执行（ENOENT），team 闭环 QA 阶段在 Windows 直接失败；改为 `shell: true`，并注释防止重复拼接 `.cmd`（`npm.cmd.cmd`）
- **ESM `__dirname` 崩溃**（`src/reviewer/knowledge.ts`）：`builtinKbDir()` 引用 CJS 全局 `__dirname` → team / `/orchestrate` / `/review` 抛 `ReferenceError: __dirname is not defined`；改为接收 `cwd` 参数基于项目根定位，目录缺失时静默降级
- **Biome 解析漏类别**（`src/loop/self-heal.ts`）：lint 段正则只匹配 `lint/` 前缀，漏掉 `format`（Windows 反斜杠路径 + 行列可选）与 `assist/source/organizeImports` 两类错误 → self-heal 无法定位 lint 问题；新增 `BIOME_RULE_ERROR_RE`（lint|assist）+ `BIOME_FORMAT_ERROR_RE`（行列可选）双正则并行匹配
- **QA 空失败项边界**（`src/orchestrator/loop.ts`）：`passed=false` 且 `failedItems` 为空时返回空数组 → Coder 误判「首次实现」抛「缺少 ArchitectSpec」；改为返回 1 条通用 critical issue（dimension=tests）保证进入修复模式，函数导出供测试覆盖

### 测试（v3.1.1）

- 新增 `tests/reviewer/knowledge.test.ts`（4 用例：__dirname 回归 / 项目级 / 内置 / 截断）
- `tests/agents/qa.test.ts`（ChildProcessQaRunner Windows 回归）、`tests/loop/self-heal.test.ts`（format/assist/无行列/混合 4 用例）、`tests/orchestrator/loop.test.ts`（qaFailedToIssues 边界 4 用例）
- **基线校准**：85 文件 / 937 用例全绿（`npm run verify`）

## [3.1.0] — 2026-08-11

> **版本归位（2026-08-10 · T0.1 / ADR-028）**：v2.2（peak-time / model-switcher，智能成本控制）与 v3.1（balance / doctor / self-heal / project / account / team / audit export 等）功能**随 v3.1.0 一并发布**（不补发 v2.2.0，避免两套 Unreleased 并存；两主题同为「成本控制 + 日常体验」）。

### Added — v3.1（AI 自我修复）

- **Verify 分类器**（`src/loop/self-heal.ts`）：`npm run verify` 输出四段统一解析（build/lint/type/test），复用 `qa.parseVerifyOutput` + Biome/tsc 段解析，输出统一 `VerifyReport`（passed + errors[]: stage/file/line/code/message + parseFailed）；ANSI 剥离 + 段标记切分 + 尽力而为
- **修复策略执行器**：lint → 确定性 `npm run lint:fix`（白名单免审批）；type 简单错误（缺 import / 缺类型标注）→ 模型生成修复（审批 fail-closed，每次 1 个）；type 复杂 / build / test → 结构化反馈不自动修；`MAX_SELF_HEAL_ATTEMPTS=2` 超限转人工
- **快照与回滚**：修复前 `SnapshotManager` 登记快照，修复后强制 verify + diff 审查；目标错误未消失或引入新错误 → rollback 恢复原状；修复有效 → commit 清理
- **触发入口**：`concertoai self-heal`（非交互）+ chat 内 `/self-heal`（修复期间状态条可见）；仅修复 ConcertoAI 自身代码，不自动修用户项目

### Added — v3.1（多项目管理 + 多租户登录）

- **项目注册表**（`src/store/projects.ts`）：`~/.concertoai/projects.json` CRUD + 重名/嵌套拒绝 + 路径规范化（`\` → `/`）+ 宽松读取
- **project 命令**：`concertoai project add/list/remove/info/switch`；启动 `-p <name>`（等价 cd）或按 cwd 自动探测
- **隔离矩阵**：会话按项目分目录（`sessions/<projectKey>/`）、审批白名单项目级合并、MCP 按项目声明；全局配置/技能/Agent 共享；无项目时行为与 v3.0 一致
- **多账号存储**（`src/store/accounts.ts`）：`~/.concertoai/accounts/<name>/config.json`（0600）+ `active-account` 指针；Key 不落日志
- **account 命令**：`concertoai login/logout/whoami/account switch|list`；login 交互输入 Key 不回显（`--key` 供 CI）；Key 打码 `sk-****abcd`
- **API Key 解析链**：CLI > 环境变量 `DEEPSEEK_API_KEY` > active account > config.json；doctor 余额行标注账号/环境变量优先

### Added — v3.1（结构化错误 + Orchestrator CLI + 运维）

- **结构化错误增强**（`src/tools/error-codes.ts`）：ToolResult 支持 `code?`/`suggestion?`（可选，向后兼容）；read（PATH_OUTSIDE_SANDBOX/FILE_NOT_FOUND/DIR_NOT_FOUND/SENSITIVE_FILE）、edit（SEARCH_NOT_FOUND/SEARCH_NOT_UNIQUE/FILE_ALREADY_EXISTS/WRITE_FAILED/EDIT_REJECTED）、shell（SHELL_REJECTED/TIMEOUT/COMMAND_NOT_FOUND/EXIT_N）、knowledge（ENTITY_NOT_FOUND/STORE_UNAVAILABLE）全带中文建议；registry 兜底 `inferErrorCode`；ToolRepairError 渲染 💡 建议行
- **`concertoai team "<任务>"`**（`src/cli/team.ts`）：拆解 → 展示确认 → 4 角色装配（Architect/Coder/Reviewer/QA）→ 对抗性闭环（≤5 次）→ 事务回滚兜底 → 聚合工件；`--dry-run` 仅输出拆解清单
- **`/orchestrate <任务>`**（`src/cli/slash/orchestrate.ts`）：chat 内触发 team 全链路，traceStore 透传（`o` 键面板可见 spans）+ 审计记录
- **`concertoai audit export [--out <file>]`**（`src/cli/audit.ts`）：审计日志保序 JSON 导出（复用 `AuditLogger.exportJson`），无文件非错误退出
- **`/agent update [name]`**：指定名称复用 installer update 语义（版本落后覆盖 / 已最新提示）；无参列出可更新 Agent
- **`/review --severity <strict|normal|lenient>`**：`determineReviewAction` 三档阈值（strict=medium 必拒 / normal=critical 必拒+medium 结合 QA 失败可拒 / lenient=仅 critical 拒），非法值报错列出合法值

### Added — v2.2 + 预留功能（随 v3.1.0 发布）

- **高峰时段检测与模型切换**：`src/core/peak-time.ts` + `model-switcher.ts`；工作日 9:00-12:00 / 14:00-18:00 高峰，`peakTimeStrategy`（ask/switch/ignore）决定是否切本地 ollama 模型
- **`concertoai balance` 命令**：查询 DeepSeek 账户余额（官方 `GET /user/balance`），按币种输出总额/赠送/充值
- **`concertoai doctor` 命令**：环境诊断（Node/平台/API Key/配置/会话/模型/余额），单项失败不中断、汇总退出码；余额行标注账号（v3.1 多账号接入）
- **配置目录迁移**：`~/.lumen → ~/.concertoai` 幂等迁移（rename 失败回退复制），路径定义单一来源 `store/paths.ts`
- **进程级崩溃日志**：`src/cli/crash-handler.ts`，uncaughtException / unhandledRejection → `~/.concertoai/crash.log`（同步写盘 + 非零退出）
- **审批键位优化**：审批框 `y/Enter` 批准、`n/Esc` 拒绝（v3.1 M1 附带）
- **trace 查询优化**（S4）：`TraceStore.queryByTaskId` 维护 parentTaskId 子任务索引，由 O(n²) 降为 O(n)

### 测试（v3.1）

- 新增 `tests/loop/self-heal.test.ts`、`tests/loop/error-reporting.test.ts`、`tests/store/projects.test.ts`、`tests/store/accounts.test.ts`、`tests/cli/project.test.ts`、`tests/cli/project-isolation.test.ts`、`tests/cli/account.test.ts`、`tests/cli/team.test.ts`、`tests/cli/audit.test.ts`、`tests/cli/slash-orchestrate.test.ts`、`tests/cli/slash-review.test.ts`、`tests/e2e/team-cli.test.ts`、`tests/e2e/self-heal.test.ts`、`tests/e2e/project-isolation.test.ts` 等
- **基线校准**：84 文件 / 924 用例全绿（`npm run verify`），npm audit 0 漏洞

### 综合评价（专家评审 · 2026-08-11）

- **总体评分**：**8.5/10**（优秀但未到完美）——功能完整性 9/10、多模型适配 9/10、开发效率 9/10、代码质量 8/10、文档同步 8/10、自我修复 8/10；短板为 Windows 兼容性 7/10 与测试通过率 7.5/10
- **发布建议**：⚠️ 修复 team 的 `__dirname`（ESM/CJS 混用）后发布
- **6 个改进方向**：① Windows CI 矩阵 + shellTool 命令统一 ② 全项目统一 `import.meta.url` ③ 结构化错误码替代中文关键词匹配 ④ team 中间消息推送 ⑤ `self-heal.ts`（853 行）拆分 ⑥ 边缘场景测试覆盖
- **完整记录**：`docs/08-审查记录/v3.1-综合评价-2026-08-11.md`

## [3.0.0] — 2026-08-09

### Added — v3.0

- **多 Agent 协作团队（Orchestrator 模式）**：`src/orchestrator/` + `src/agents/`；需求拆解为 Task[]（含依赖）→ DAG 拓扑调度（并行/重试/冲突检测）→ 聚合交付
- **4 个专业 Agent**：`architect`（需求→设计 spec）/ `coder`（实现+修复）/ `reviewer`（9 维审查 approve/reject 打回）/ `qa`（沙箱执行 npm run verify）
- **对抗性闭环**：Coder → Reviewer → QA 修复循环（≤ 5 次，`MAX_LOOP_ATTEMPTS`），超限退出保留中间结果并触发事务回滚
- **多文件事务回滚**：`SnapshotManager` 任务级快照（`.concertoai/snapshots/<taskId>/`）+ 原子回滚 + 外部修改检测 + `concertoai snapshot [list|clean]` 命令
- **Agent 市场**：`src/market/`；`/agent list / install <name> / remove <name> / promote <skill>`；复用技能市场 registry.json 架构 + sha256 校验 + 接口合规检查
- **可观测性**：`src/observable/`；TraceStore 调用链追踪（LRU 5000）+ AuditLogger JSONL 审计日志（<10ms）+ ObservabilityPanel 流程树 TUI
- **显式上下文管理器**：AgentContext 序列化/子集提取/合并（≤64KB）+ 来源追踪（ADR-016 修正项落实）
- **任务状态机 + 调度器**：转换守卫 + onTransition 事件；拓扑排序 + 并发池 + 循环依赖检测 + 指数退避重试
- **ADR-015~020 回填**：DECISIONS.md 补齐 v3.0 全部架构决策记录
- **Agent 开发指南**：`docs/05-用户与开发指南/agent-dev-guide.md`（接口契约 + 脚手架 + 打包发布 + 发布清单）

### Changed — v3.0

- `src/agent/`（v2.1 子代理）与 `src/agents/`（v3.0 专业 Agent）并存；子代理保持 explore/research 隔离执行
- `src/cli/slash/agent.ts` 命令层接口化（`AgentManager` 窄接口，根治测试绑定具体类）
- 上下文管理：Agent 侧显式上下文（64KB）与主循环裁剪（80% 预算）双轨

### Fixed — v3.0

- 多 Agent 写盘无原子性 → 任务级事务回滚兜底（含已审批部分文件）
- 外部 Agent 越权风险 → 权限声明 fail-closed + 接口合规检查 + sha256 校验三重防护

## [2.1.0] — 2026-08-08

### Added
- **子代理 MCP 工具支持**：`SubagentDef.allowedMcpServers` 字段使子代理可按声明加载 MCP 服务工具
- **技能嵌套与子代理调用**：`@skill:<name>` 内联展开 + `@agent:<name>` 运行时子代理触发；循环检测 + 深度限制 ≤ 3
- **技能市场基础**：`/skill install / search / update` 命令 + `skills/registry.json` 注册表 + sha256 校验
- **轻量级知识图谱 + RAG**：Entity/Relation/Observation 三层模型 + JSONL 持久化 + TF-IDF 搜索 + LRU 淘汰 + 5 个 `knowledge_*` 工具
- **Reviewer Agent 代码评审智能体**：9 维审查 / 5 子代理并行 / 自动测试 / `/review` 命令 / 10 份知识库文档
- **双源记忆合并**：MemoryInjector 同时检索本地知识图谱 + MCP memory，按 (entityName, observation) 去重

### Changed
- `SubagentSpawner` 构造接收可选 `McpManager` 参数（向后兼容）
- `SkillLoader.loadAll()` 改为两遍加载（先解析注册 → 后展开引用）
- `buildRegistry()` 接受可选 `knowledgeTools` 参数
- `MemoryInjector` 支持可选 `KnowledgeStore` 双源检索

### Fixed
- `maskSecrets()` / `.env` 文件读取拒绝 / `search_content` 跳过 `.env`（安全加固）

## [2.0.0] - 2026-08-08

### Added — v2.0

- **BPE 精确 Token 计数**：使用 `tiktoken`（o200k_base 编码器）替换 CJK 加权估算，误差 <5%；懒加载单例避免重复初始化
- **缓存命中成本**：状态条显示 `💾 缓存命中 N token（¥X）`，缓存命中与普通输入按各自单价计费
- **智能摘要压缩**：上下文超 80% 预算时优先调模型生成对话摘要，失败回退旧裁剪策略
- **子代理系统**：`src/agent/` 模块；`explore`（只读探索）和 `research`（深度研究）两个内置子代理
- **spawn_subagent 工具**：模型可调用子代理执行隔离任务，结果结构化回填不污染主对话
- **技能系统**：`src/skill/` 模块；SKILL.md 规范 + 3 个内置技能（code-review/explain/refactor）
- **/skill 命令**：`/skill list` 列出技能、`/skill <name>` 注入技能指令为 system prompt
- **MCP 动态管理**：`/mcp status` `/mcp connect <name>` `/mcp disconnect <name>` 运行时管理
- **MCP 状态条**：状态条显示 `🔌 N/M 服务` 连接摘要
- **子代理/技能 E2E 测试**：`tests/agent/` 和 `tests/skill/` 共 13 个新用例

### Changed — v2.0

- `costFor` 支持缓存命中 token 拆分计费；新增 `cacheHitCostFor` 函数
- `trimContext` → `compressContext`（异步智能压缩）；`trimContext` 保留为降级方案
- `LoopOptions.maxTurns` 可选覆写（子代理用更少轮数上限）
- 旧 `estimateTokens` 内部指向 BPE `countTokens`（向后兼容别名，v2.1 移除）

### Added — v1.1（随 v2.0.0 首次发布）

- **MCP 协议接入**：`src/mcp/` 模块（客户端/管理器/类型），支持 stdio transport 连接外部 MCP 服务
- **MCP 工具注册**：MCP 服务工具以 `serverName/toolName` 前缀自动注册到 ToolRegistry
- **filesystem/memory/github MCP 预配置**：`src/mcp/builtin-servers.ts` 内置三种推荐配置
- **MCP Memory 注入**：`src/loop/memory-injector.ts` 每轮对话前检索 MCP memory 知识图谱
- **跨会话本地记忆**：`src/store/memory-store.ts` 项目级 JSONL 记忆存储（`.lumen-memory/`）
- **本地记忆注入**：`src/loop/local-memory.ts` 本地记忆检索合并到系统提示
- **记忆管理命令**：`/remember` `/forget` `/memories` 斜杠命令（`src/cli/slash/memory.ts`）
- **计划依赖检测**：`src/planner/deps.ts` 步骤依赖解析 + 拓扑排序 + 循环检测 + 并行组
- **计划进度跟踪**：`src/planner/progress.ts` 状态机 + PlanProgressView TUI 组件
- **计划回滚**：`src/planner/rollback.ts` SnapshotStore 文件快照与恢复，edit 工具自动快照
- **配置扩展**：`ConcertoAIConfig.mcpServers` 支持 MCP 服务连接配置

## [0.1.0] - 2026-08-07

### Added

- CLI 三命令：`concertoai chat`（交互式 TUI）/ `concertoai run <task>`（一次性执行）/ `concertoai plan <task>`（计划-批准-执行）
- DeepSeek 流式对话（SSE 解析、超时与指数退避重试、用户中断与断流保留）
- 5 个核心工具：read_file / search_content / list_directory / edit_file / run_command
- 安全基线：编辑与命令一律审批（fail-closed）、路径沙箱、结果截断、命令白名单免审批
- 会话持久化（JSONL）与 resume（`-r` 交互式会话列表、`-l` 仅列表）
- Ink TUI：markdown 渲染 + 代码高亮、输入框光标/历史、动态进度指示、状态条（真实 usage）
- 项目规则加载（AGENTS.md / CARBON.md）
- 配置系统（`~/.lumen/config.json`，CLI > 环境变量 > 配置 > 默认）
- 上下文窗口管理（80% 预算裁剪）、并行工具调度、工具调用修复管线（限次重试）

### Changed

- 模型表按 DeepSeek 官方定价页核实（flash / pro 的 ID、上下文 1M、定价、并发限制）

### Fixed

- CRLF/BOM 编辑兼容、会话并发写保护（进程内锁 + 原子写入 + 冲突检测）
