# ConcertoAI 架构文档

> 版本：**v5.8 完结 · 已发布 `@concertoai/cli@5.7.0`**（闸门 C 第二次修正：T4.1 先写「v5.7 完结 / 5.6.3 已发布」，M6 发布 5.7.0 后改到这里；正文记述至 v5.0 M1-M2，此后各轮能力见 §1「版本能力」条目）· 2026-12-26
> 本文档基于当前代码实现编写，作为后续维护与扩展的技术参考。
> 配套文档：[v3.0 开发任务](../03-开发计划与任务/v3.0-dev-tasks.md)、[v3.1 开发计划](../03-开发计划与任务/v3.1-dev-plan-ai.md)、[v3.3 开发计划](../03-开发计划与任务/v3.3-dev-plan.md)、[v3.4 开发计划](../03-开发计划与任务/v3.4-dev-plan.md)、[v4.0 开发计划终稿](../03-开发计划与任务/v4.0-dev-plan-final.md)（已实施）、[任务看板](../03-开发计划与任务/TASKS.md)

---

## 1. 项目概览

ConcertoAI 是一款**中文优先**的终端编码助手 CLI（DeepSeek 驱动）。在项目目录里启动后，它读取代码、提出 diff 方案、征求命令许可、跑验证，并留下可续接的会话记录。

- **技术栈**：TypeScript (strict) + Node ≥22 + ESM，Ink 7 (React 19) 渲染 TUI，commander 解析 CLI，zod 做工具参数校验，vitest 测试，Biome 检查，tsup 打包
- **运行时依赖**：`ink` / `react` / `commander` / `zod` / `cli-highlight` / `chalk` / `tiktoken`（v2.0 BPE 精确 Token 计数）
- **测试现状**（2026-12-25 三环境实跑：默认 / `LUMEN_LOCALE=en` / `CONCERTOAI_AGENT=concertoai-loop` 同数）：**210 个测试文件、3129 个用例**，`npm run verify` 全绿（build / lint / typecheck / check:tests / test），`npm audit` 0 漏洞；已用真实 `DEEPSEEK_API_KEY` 完成端到端冒烟
- **安全基线**：编辑与命令一律审批（fail-closed）、路径沙箱、结果截断、白名单免审批——无 yolo 模式
- **v3.1 新增能力**：AI 自我修复闭环（self-heal）/ 多项目管理（project）/ 多租户登录（account）/ Orchestrator CLI（team、/orchestrate、audit export）/ 结构化错误增强（error-codes）；**v3.1 预留功能（已交付）**：`concertoai balance`（余额查询）/ `concertoai doctor`（环境诊断）、配置目录迁移 `~/.lumen → ~/.concertoai`（`src/store/paths.ts` 单一来源 + 幂等迁移）；**v2.2 智能成本控制**（高峰时段模型自动切换，见 §4 D41）
- **v3.2 新增能力**：跨平台 CI 矩阵与 spawn 审计（ADR-032）/ UNC 路径与 EXDEV 边界（ADR-031）/ self-heal 模块化拆分（ADR-030）/ audit 损坏行统计 + /orchestrate diagnostics / 长任务进度推送（team onProgress + self-heal onPhase）/ project-account 视觉与 doctor 账号完整性 / 启动期缓存（ADR-029）/ Agent 市场版本对比与 `update --all`
- **v3.3 质量收尾**（审查遗留 W1/W2 + S1-S3，不做新功能面）：lint:fix 失败 break 语义显式化 / 全局正则常量去 `g` 标志（消除 lastIndex 陷阱）/ self-heal 文案 i18n（`selfHeal` 分组 + `--lang en` 全英文）/ `resolveApiKeyCached` 缓存语义注释 / 存量解析测试迁移到 `platform-samples.ts`
- **v3.4 审查闭环 + VS Code 崩溃防护**：S-C1 `collectKeys` maxDepth（en.test.ts）/ I1 feedback 数据层 i18n（`selfHeal.feedback*` 键组，en 下全英文）/ I2 正则常量去 `g`/`gm` 全项目复核（classifier / edit / read / tokenizer / planner）/ I3 en 字典 CJK 校验 / **`concertoai doctor --vscode`**（`src/cli/vscode-health.ts`：进程数 / 崩溃转储 / AI 扩展 / argv.json 四维诊断，argv.json 字段名**单数** `disable-extension` 校验（复数 `disable-extensions` = 无效用法告警，踩坑记录 §六/§七）
- **v4.0 已完成**：架构拐点——从「单体工具」到「插件化平台」。M0-M8 约 32.5h 全部落地：**M0 已完成**（config v3→v4 迁移器骨架 + 破坏性变更清单）；**M1 已完成**（Reviewer autoFix 闭环 `reviewer/autofix.ts` + `/review --fix`：A/B 分批 → 批量审批 fail-closed → 快照 → 写盘 → 增量 verify → commit/rollback，≤2 次交互）；**M2 已完成**（`concertoai workflow` DAG 工作流引擎 `workflow/`：4 内置模板 + YAML 解析/序列化 + NL 自然语言生成 + TaskScheduler 执行（拓扑/并行/审批/失败恢复 R/S/F/A）+ SnapshotManager 整体回滚 + 依赖推断提示确认 + export/import 分享 + `/workflow` chat 内可用）；**M3 已完成**（多 Provider 抽象层 `model/`：Provider 接口四能力（chat/tokenize/cost/healthCheck）+ DeepSeek/OpenAI/Ollama 三实现 + ProviderRegistry/Router（选择/切换/启动 fallback ≤1 次）+ `--provider` 临时切换 + `provider list/auth/switch` + `config set provider` + config v3→v4 自动迁移（备份 config.v3.bak + `_migrated` 幂等 + doctor 迁移完整性四检测）+ doctor 模型推荐（复杂度×预算×本地 Ollama + 月成本预估）+ StatusBar 成本对比/fallback 提示）；**M4 已完成**（插件市场 `plugin/` + `market/plugins[]`：PluginInstaller 全流程（注册表匹配→下载/builtin 直装→sha256→权限清单确认 fail-closed→落盘）+ `plugin install/search/list/remove/browse/recommend/popular` CLI + chat 内 `/plugin` + PluginLoader 双路径扫描（全局 `~/.concertoai/plugins/` + 项目 `.concertoai/plugins/`，ESM 强制）+ PluginRuntime 动态装配（工具注入 ToolRegistry 带 pluginSource/pluginPermission + 调用前权限钩子拦截）+ PermissionEnforcer 六类权限运行时 enforce（声明检查 + network/shell/mcp 白名单细粒度，见 §4 D57）+ 4 内置示例插件（git-status / api-docs / todo-tracker / release-helper）+ installer 按 type 分派（skill/agent/plugin，零破坏）；**M5 已完成**（`team --parallel` 多 Agent 并行 `orchestrator/parallel.ts`：自然语言/显式 `--parallel` 并行意图识别 → 任务按依赖分层 wave（复用 topologicalSort）→ 层内 Promise.all 并行 + 文件冲突组整组串行化 → 每任务独立 AgentContext/taskId/SnapshotManager 事务 → 汇总报告（成功/失败 + 冲突提示 + 降级提示），意图识别失败降级串行不产生副作用，见 §4 D58）；**M6 已完成**（LSP 三来源诊断 `lsp/`：`concertoai lsp --stdio`——LSP 3.17 最小闭环（JSON-RPC 2.0 + Content-Length 帧，跨平台 CRLF/LF）→ initialize 能力声明 + didOpen/didChange/didSave → 三来源诊断（biome lint → Warning / tsc type → Error / self-heal 静态规则：未使用 import、显式 any、console.log → Information）→ publishDiagnostics 推送 Problems 面板 + CodeAction「🔧 用 ConcertoAI 修复」（biome check --write 副本 diff，不直接改用户文件）与「移除未使用的 import / console.log」行删除，修复后 didChange 自动刷新诊断消失；Web UI + VS Code 扩展骨架延后 v4.1，见 §4 D59）；**M7 已完成**（TS7 评估 NO-GO：调研报告 `docs/10-技术评估/ts7-evaluation.md` 覆盖四维度（type stripping / erasableSyntaxOnly / 工具链 / Node 运行时）→ 锁定 TS 5.9 + v4.1 再评估，ADR-037 / 决策表 D60——收益趋近 0（esbuild 构建不依赖 tsc 产物）+ 12 处不可擦除语法改造成本 + 工具链适配未验证）。架构决策见 ADR-033~037（决策表 D53~D60）；详细计划见 [v4.0-dev-plan-final.md](../03-开发计划与任务/v4.0-dev-plan-final.md)，本架构正文随实施进度同步更新
- **v4.1 已完成（体验打磨轮 Last-Mile UX，2026-08-15）**：不做架构重构，只打磨「用户第一次跑 / 失败时 / 退出时」三条边缘路径。T1.1 **步骤输出截断 + 智能错误摘要**（`src/utils/truncate.ts` `truncateMiddle` 头尾保留 + `src/utils/error-summary.ts` `extractErrorSummary` 识别 tsc/biome/npm/vitest 关键行 + workflow 步骤输出 4000 字符截断 + 失败先摘要后详情）；T1.2 **F 选项等待态闭环 + 60s 超时**（`promptLine` 扩展可选 timeoutMs（AbortController 竞速，缺省不超时）+ `promptRecoveryFix` 等待循环 Enter 重试 / a 放弃 / 超时自动放弃回滚 / 非 TTY fail-closed）；T1.3 **进度刷屏根因修复**（executor `TaskScheduler({ maxRetries: 0 })` 禁止内部静默重试 + 步骤 `retry` 语义重定义为「恢复后重试上限」缺省不限向后兼容）；T1.4 **preflight 环境预检 + 轻量自动初始化**（`src/workflow/preflight.ts`：脚本/依赖/配置三维预检 + y/N 自动装 biome/tsc + 写 biome.json + 注入 scripts，test 仅提示，非 TTY fail-closed，package.json JSON 读写写入后校验失败不落盘）；T2.1 **错误「下一步」指引 + CLI 风格统一**（runFailedNext / fatalNextStep / workflowNotFound 统一「💡 下一步：…」）；T2.2 **--help 分组示例 + 首次欢迎引导**（`~/.concertoai/.welcome-seen` 标记文件）；T3.1 **AGENTS.md 边缘路径强制覆盖规范**。详细计划见 [v4.1-dev-plan.md](../03-开发计划与任务/v4.1-dev-plan.md)，任务书见 [v4.1-dev-tasks.md](../03-开发计划与任务/v4.1-dev-tasks.md)
- **v5.0 已完成（从「黑盒引擎」到「透明驾驶舱」）**：**M1 基线承接** T1-T7（npx 零安装 + 缺 Key 中文引导 / `update` / `ccai` 短命令 / `THIRD_PARTY_NOTICES` 脚本化 / `init` 双输出 AGENTS.md+PROJECT_GUIDE.md / `/model` 四子命令 + `auto` 预设 / DeepSeek 双档计价 + 法定节假日与调休口径）；**M2 T8 审批风险评估引擎**（`src/core/approval-insight.ts` + `risk-rules.ts` 15 条规则 + `impact-scan.ts` 影响面扫描，**纯本地零模型零网络**，ADR-040 / §4 D68-D69）：`analyzeApproval` 把 diff 变成「风险点 + 改动性质 + 该重点看哪行 + 影响谁」的可渲染对象；8 行降级矩阵（非 TTY / CI / 超大 diff / 超时 / 抛错 / config-off / 空命中 / 超大项目）**只减少展示、绝不阻断审批**（G2 铁律：分析抛错返回可渲染空 insight）；发布门 = 性能 6 项预算（bench 脚本）+ 26 条真实 diff 人工标注样本的误报率/召回率（fixtures 回归，误报 0/19=0%、召回 7/7=100%）；**M2 T9 审批 UI 升级**（`src/ui/approval-text.ts` + `toggle-throttle.ts` + `utils/text-width.ts`，ADR-041 / §4 D70-D71）：审批框从「一行 summary + diff」变成**风险教学卡**（标题/操作意图/改动性质/影响面/风险点/建议重点关注行/折叠 diff/按键四件套 + `[?]` 内联说明），架构铁律是**纯字符串函数优先、Ink 只做着色与边框**（`approval-text.ts` 零 Ink/React 依赖，plain 降级与 TTY 正常路径共用同一套文案，逐行快照断言一致性），并立三条措辞/降级红线：medium 绝不出现「危险」、影响面未分析绝不说「0 个引用」、默认 diff ≤12 行 + `[v]`/`[?]` 80ms 节流而 `y`/`n` 决议不节流；发布门 = `scripts/bench-approval-ui.mjs`（分析/文案/Ink 首帧三段分别计时，实测 P95 端到端 15.27ms / 预算 150ms）；**M2 T10 拒绝复盘记录**（`src/core/reflection-store.ts` + `src/cli/reflect.ts`，ADR-042 / §4 D72）：用户按 `n` 拒绝编辑时把「拒了什么 + 风险等级 + 关注行 + AI 意图」追加一行到 `~/.concertoai/reflections.jsonl`（**O_APPEND 单次追加、纯本地零网络、写盘失败永不阻塞审批**），`concertoai reflect list [--limit]` 倒序回看 + `reflect clear [--yes]`（非 TTY 无 `--yes` fail-closed），关闭双轨 `config.reflections` / `CONCERTOAI_REFLECTIONS`；**M2 T11 配置与降级收尾**（ADR-043 / §4 D73）：`approvalInsight`（rich/plain）+ `riskRules.disabled` + `reflections` 三配置项在解析层 `resolveConfig` 统一合并环境变量（入口不再各读一份），`plain` 与 v4.1.1 **逐字节一致**，降级判定唯一来源仍是 `core/approval-insight.ts`（App 只透传 `insightEnv`，有源码护栏），并修掉 T8/T9 存量缺陷：`ImpactSummary.status` 新增第五态 `not-needed`——低风险不扫影响面时不再被渲染成「项目过大」。**至此 M2 审批透明化 4/4 封板**；**M3 T12 场景提示引擎**（`src/core/suggestion.ts`，ADR-044 / §4 D74-D75）：纯判定层（三条**确定性**规则 `missing-project-rules` 10 / `repeated-verify-failure` 20 / `repeated-edit-rejection` 30 + `evaluateSuggestion({state,history,now})`）+ IO 层（`~/.concertoai/hint-state.json` 原子写、永不抛错），**7 条硬约束在引擎内实现**（同时 ≤1 / 同 id 每会话 1 次 / 全局 10min 冷却 / 每会话总计 ≤3 / Esc 即全静默 / `hints off` 恒 null / 时间必须注入），**只认数出来的事实、禁止间接信号**（v4.0「进度刷屏」教训）；**不打空头支票**：命令护栏用例实跑 `--help` 断言真注册 + 真实 `parseReviewCommand` 断言可解析，任务书原写的 `concertoai fix`（属 M4）已改掉并留修订说明；命名 `tips` → `hints` 全链路统一（`config.hints` / `CONCERTOAI_HINTS` / `hint-state.json` / `/hints off` / i18n `hints.*`）；**M3 T13 场景提示 UI + 真实 PTY 端到端**（`src/ui/hint-signals.ts` + `hint-text.ts` + `HintBar.tsx` + `src/cli/slash/hints.ts`，ADR-045 / §4 D76-D77）：把 T12 的判定结果呈现成**输入框上方一行灰字 + 一条完整可复制命令**（不进消息流、不弹框、不挤压输入框），架构铁律是**纯字符串排版优先、Ink 只上色**（`hint-text.ts` 零 Ink/React 依赖，`renderHintLine` 先给命令留足宽度再截文案，**命令永不截断**，宽度不够时丢文案保命令；`HintBar` 不渲染时返回 `null` 而非空 `<Text>`）；**`awaiting` 阶段**（本轮核心修正）：`streaming` 内部再分「已有产出」（提示让位）与「尚无产出」（`awaiting`，允许提示 + **输入框保持可用**），使断网 / 假 Key 时用户既看得见提示、也敲得进 `/hints off`（此前两者都因 `phase==='idle'` 而同时失效）；等待期提交的普通需求不排队但**必给回执**（禁假按钮），`/hints` 提到 `busy` 守卫之前；发布门 = **真实 PTY 端到端** `scripts/pty-drive-t13.mjs` 四条断言（提示出现 / 灰字 / 单行不折行 / `/hints off` 生效）全 PASS + 跑后自证清理，单测抓不到的三个缺陷（永不提示 / 命令敲不进 / 100 列终端折行劈开命令）均由它暴露并回归；**M3 T14 `--help` 首屏精简**（`src/cli/index.ts` `renderGroupedHelp` + `COMMON_COMMAND_ORDER` + `program.configureHelp`，ADR-046 / §4 D78）：首屏四段（快速开始 3 步 → 常用命令 → 交互斜杠 → 高级折叠一行）实测 **33 行**（预算 ≤ 40），`COMMON_COMMAND_ORDER` 只是**顺序表**、命令名与描述一律从 `program.commands` 现取，`findCommand` **查不到即不渲染**（把 D75「禁止空头支票」从人工核对变成代码保证），默认隐藏平铺清单、`--all` 才显示完整 21 条；**M4 T15-T19「CLI 动词化」5/5 封板**（§4 D78/D80/D81/D82，ADR-047）：`concertoai check`（T15 只读体检：退出码权威、解析只做归因、零写入）→ `concertoai fix`（T16 报错自动修：self-heal 薄入口 + `--dry-run` 零写入 + 两道审批门）→ `concertoai commit`（T17 一条命令本地提交：git 子命令白名单 + message 走 stdin + 体检不可跳过）→ **`concertoai review`（T18，`src/cli/review.ts`）**：CLI 层直达 9 维审查，审查/渲染/修复**只调** `ReviewerEngine.review` / `formatReport` / `autoFix`（A/B 分批、批量审批、快照、增量体检、回滚全在 `reviewer/autofix.ts` 里），本文件零维度提示词、零问题解析、零第二套渲染器；**一致性门（发布门）**——输出分三块（CLI 专属范围提示 → **报告块逐行等于 TUI `/review` 的 `formatReport`** → 9 维分级 A/B/C + 每维 ≤3 条 `文件:行号` 证据 + 退出码结论），用例既断言三块结构，也在源码级断言两侧是**同一个渲染器**；默认范围 = **git 改动文件**（工作区 `diff --name-only` + 暂存区 `--staged` + 未跟踪 `ls-files --others` 三路合并去重——**已 add 的改动正是要提交的那批**，排除 `node_modules`/`dist`、跳过已删除、上限 `MAX_REVIEW_FILES`(30) 并明示截断）；退出码 `0 = 无 A 级（🔴 严重）`、`1 = 有 A 级或判不了`（非仓库 / 没装 git / 缺 Key 一律不冒充通过）；`--fix` **只修可自动修的那类**（`categorizeIssue === 'A'`，与「严重程度 A 决定退出码」用完整措辞区分），写盘必审批、非 TTY 一个字节不写 → **T19 动词一致性护栏**（`tests/cli/verbs-guard.test.ts` 12 用例，ADR-047）：把「4 个动词不跑偏」写成**代码级断言**而非文档口号——① **不越权（D3-B）**：`findVerbViolations` 纯函数扫 `src/cli/**` 的 `git push/pull/fetch/rebase/merge/reset/checkout/switch/…` 与 `--force`/`--force-with-lease`/`--no-verify`，`--force` **唯一豁免**是 `init` 的文件覆盖开关（判定片段写死 + 「最近 `.command(` 归属必须是 `init`」双重断言），三种写法都扫（命令字符串 / `git([…])`、`listGit([…])` 参数数组 / `spawn('git',[…])`、`execFile('git',[…])` 绕过注入点的直连形态）② **不重复（G6）**：`commit.ts` 必须 `from './check'` 且缺省实参是 `runCheck({ cwd: dir })`、消费 `formatCheckReport`；四个动词禁 `execSync` / `npm run verify`；全项目 `function parseVerify*` **只有** `agents/qa.ts` 与 `loop/self-heal/classifier.ts` 两处（`src/cli` 零处）③ **反向验证**：9 条故意违规的合成源码必须被抓到、8 条无害样本（数组 `push` / `fs.rm { force: true }` / 只读 git 调用 / 注释里提 git push）必须不误报——「永远绿的护栏等于没有护栏」；**152 文件 / 2146 用例全绿**
- **v5.0 功能冻结（T20 / `docs/FEATURE_FREEZE.md`）**：v5.0 只做体验改进，**不开新功能面**——冻结的是「功能增量」，不是 bug 修复/文档/测试。三层清单：**冻结（停扩）** = 插件市场（`src/plugin/`、`src/market/`）+ Agent 市场（`src/agents/`）+ `team --parallel`（只修 bug，新功能默认拒绝）；**只修不扩** = LSP（`src/lsp/`，不加新协议方法）；**活跃** = 审批透明化 M2 / 场景提示 M3 / 4 动词 M4 / 体验度量 M5。测试策略：既有用例**全保留**（当前 155 文件 / 2209 用例，只增不减）、仅允许删「冻结功能的深层边界用例」、**边缘路径用例一个不动**；冻结层 bug 修复必须补回归用例。`--help` 已对冻结层标注「维护模式」（`lsp` 只修不扩 / `plugin` 停扩 / `team --parallel` 停扩）。机械判定三条：命令数增加 / `src/` 新增一级功能目录 / 冻结层文件数增加。**T20 计划中的 `tests/cli/freeze.test.ts`（自动断言冻结层未扩写）至今未建立**，属代码改动，记于 `TASKS.md` 待办
- **v5.6.x – v5.7（发布后修复轮 + v5.7 收口轮，2026-12 中下旬；**正文各轮细节见 `CHANGELOG.md` 对应版本小节**）**：
  - **v5.6.1**（2026-12-17，v5.7 轮发版，兜底号：`src/` 除 `VERSION` 外零改动）：**i18n 覆盖扫描器入库**（`scripts/lib/i18n-scan.mjs` + `scripts/scan-i18n-coverage.mjs` + `tests/scripts/i18n-scan.test.ts`，只读入口 `--scope=src|tests` / `--json` / `--classify`）+ 新建 [`docs/15-本地化覆盖分拣.md`](../15-本地化覆盖分拣.md) + **C-4 第一批测试断言迁移**（`tests/cli/doctor-metrics.test.ts` / `tests/ui/approval-modal.test.tsx` 只改断言、期望值改 `t()`/`fmt()` 拼整行 + 双语护栏）+ `overrides.vite` 收敛（`npm audit` critical → 0）；
  - **v5.6.2**（2026-12-18，**无用户可见行为改动**）：`ObservabilityPanel.tsx` 头注释对齐现行渲染判据（绝对毫秒门槛已下线 ⇒ 改相对比值口径 `T50 < T5 × 8` + 5000ms 灾难上限）+ 渲染冒烟判据改相对比值（开发侧测试）；
  - **v5.6.3**（2026-12-19，**无用户可见行为改动**）：**CI：macOS job 因 GitHub runner 容量 `cancelled` 时自动补跑（最多 2 次）**——`.github/workflows/macos-rerun.yml` + `scripts/macos-rerun.mjs` + `scripts/lib/macos-rerun.mjs` + `tests/scripts/macos-rerun.test.ts`（38 条）；**真红（`failure`/`timed_out`）永不重跑**、按 `run_attempt` 节流、需 repo secret `MACOS_RERUN_PAT`（缺则 fail-closed）；方案与 PAT 设置见 [`docs/16-CI容量补跑-macOS.md`](../16-CI容量补跑-macOS.md)。这些**不进 npm 包**（`package.json` 的 `files` 只有 `dist` / `LICENSES` / `THIRD_PARTY_NOTICES.md`）；
  - **v5.7 收尾读数（2026-12-18）**：M1–M4 全 ✅、T1.1–T4.1 全 ✅；三环境 verify **206 文件 / 3045 用例**同数全绿；`git diff --stat v5.6.0..HEAD -- src/` 只差 `src/version.ts` 的 `VERSION` 一行；闸门 1（`docs/15` 模块点选）**未点选** ⇒ 留给 v5.8；v5.4–v5.6 候选队列与两轮手工测试/自审产物见 [`v5.4-v5.6-iteration-log.md`](../03-开发计划与任务/v5.4-v5.6-iteration-log.md)；
  - **v5.8（已发布 `5.7.0`，2026-12-26）**：Ctrl+C 语义分三层（审批框 = 拒绝 / 流式中 = 中断并保留已生成内容 / 空闲 = 退出码 130；见 `CHANGELOG [5.7.0]`）+ 风险规则文案（`nature`/`why`/`suggestion` 45 条）迁进 i18n 词典（`category` 按 B1 保持中文稳定值）+ `es-toolkit` overrides 修 1 条 high audit。

## 2. 架构全景图

```
┌─────────────────────────────────────────────────────────────┐
│ cli/  commander 入口（src/cli/）                              │
│   index.ts   concertoai / concertoai chat / concertoai run "任务" / concertoai plan│
│              concertoai snapshot [list|clean]（v3.0 快照清理）      │
│              concertoai balance（v3.1 余额查询）/ concertoai doctor（v3.1 环境诊断）│
│              concertoai project（v3.1 项目管理）/ concertoai self-heal（v3.1 自我修复）│
│              concertoai check（v5.0 T15 提交前只读体检：四段结论 + 下一步命令）│
│              concertoai fix（v5.0 T16 报错自动修：self-heal 薄入口 + --dry-run 诊断）│
│              concertoai commit（v5.0 T17 一条命令本地提交：体检 → message 审批 → commit）│
│              concertoai review（v5.0 T18 CLI 直达 9 维审查：与 TUI /review 同一渲染器）│
│              concertoai team（v3.1 团队执行）/ concertoai audit export（v3.1 审计导出）│
│              concertoai workflow list|init|run|export|import|create（v4.0 M2 DAG 工作流）│
│              concertoai plugin install|search|list|remove|browse|recommend|popular（v4.0 M4 插件市场）│
│              concertoai lsp --stdio（v4.0 M6 LSP 诊断：保存即诊断 + CodeAction 一键修复）│
│              concertoai login / logout / whoami / account（v3.1 多账号）│
│              concertoai init（v5.0 T5 一次分析双输出：AGENTS.md 给 AI + PROJECT_GUIDE.md 给人）│
│              concertoai update（v5.0 T2 检查 npm 最新版并升级；npx 场景拒绝误升级）│
│   chat.tsx   chat 装配：TUI + loop + store（含 TTY 检查）      │
│   run.ts     run 一次性执行：loop + stdout 流式 + 存档          │
│   plan.ts    plan 计划-批准-执行三段式（readline y/n）          │
│   snapshot.ts 快照命令（SnapshotManager，T3.6）                │
│   balance.ts 余额命令（fetchBalance，GET /user/balance）       │
│   doctor.ts  环境诊断命令（Node/Key/配置/会话/模型/余额/账号完整性，v3.2 M4；--vscode 四维 v3.4 M3）│
│   project.ts 项目注册表命令 add/list/remove/info/switch（v3.1；list 三列表格+当前高亮 v3.2 M4）│
│   self-heal.ts verify 失败自动修复（v3.1，非交互）            │
│   team.ts    Orchestrator 团队执行（v3.1，拆解→闭环→回滚；onProgress 进度推送 v3.2 M4；--parallel 并行 v4.0 M5）│
│   lsp.ts     LSP 服务器入口（v4.0 M6，--stdio 阻塞运行；注入流/runner 测试友好）   │
│   audit.ts   审计日志导出（v3.1，audit export）               │
│   account.ts 多账号命令（v3.1，login/logout/whoami/account；whoami 修复提示+active 高亮 v3.2 M4）│
│   crash-handler.ts 进程级崩溃日志（v3.1）                     │
│   slash/     /agent（list 版本对比 + update --all v3.2 M5）/skill /mcp /memory /review（--fix v4.0 M1）/self-heal /orchestrate /workflow（v4.0 M2）/plugin（v4.0 M4）/model（v5.0 T6）│
└──────────────────────┬──────────────────────────────────────┘
                       │ render(<App …>) / runLoop(...)
┌──────────────────────▼──────────────────────────────────────┐
│ ui/  Ink TUI（src/ui/）                                      │
│   App.tsx          根组件 + 状态机 idle→streaming→approval→plan-approval；长任务进度消息推送 + activeTool 阶段更新（v3.2 M4）；提示渲染阶段 hintPhase 派生 awaiting（v5.0 T13：streaming 且零产出 → 可交互可提示）
│   PromptInput      光标移动 + 输入历史 + 多行输入               │
│   StreamingView    markdown→ANSI 渲染（markdown.tsx + 高亮）   │
│   modals.tsx       EditConfirm / ShellConfirm / PlanConfirm   │
│   SessionPicker    -r 无 ID 时的会话列表选择                   │
│   ObservabilityPanel  Agent 协作流程树（v3.0，可展开收起）      │
│   ReviewReport    /review 审查报告渲染（v2.1 按严重程度着色；v4.0 M1 修复结果区块）│
│   Spinner          Braille 进度指示（思考中/工具执行）          │
│   StatusBar        模型名 + 真实 usage/估算 + 成本             │
└──────────────────────┬──────────────────────────────────────┘
                       │ ctx.requestApproval（审批挂起/恢复）
┌──────────────────────▼──────────────────────────────────────┐
│ loop/ 会话主循环（src/loop/）                                 │
│   loop.ts     runLoop：消息组装→模型→工具分发→回填（≤50 轮）   │
│   context.ts  上下文窗口管理（80% 预算裁剪 + 日志）            │
│   messages.ts ChatMessage⇄ApiMessage 序列化 / 工具结果格式化   │
│   types.ts    ChatMessage / ToolCall / Role                  │
│   self-heal.ts AI 自我修复闭环（v3.1：四段解析+修复+回滚）      │
└─────────┬───────────────────────────────┬───────────────────┘
          │ streamChat（ModelClient 抽象）  │ registry.run(...)
┌─────────▼──────────┐          ┌──────────▼───────────────────┐
│ model/ DeepSeek    │          │ tools/ 工具注册表（src/tools/）│
│  client.ts  SSE    │          │  registry.ts ToolSpec+zod 分发│
│  models.ts  模型表  │          │  read.ts   3 个只读工具       │
│  auto.ts    auto 预设│          │                              │
│  tokenizer.ts 估算 │          │  edit.ts   SEARCH/REPLACE     │
│  usage-tally 记账  │          │                              │
└─────────┬──────────┘          │  shell.ts  白名单+审批+超时   │
          │                     │  knowledge.ts knowledge_* 5 工具│
          │                     │  spawn.ts  spawn_subagent     │
          │                     │  error-codes.ts 结构化错误码+中文建议（v3.1）│
          │                     └──────────┬───────────────────┘
┌─────────▼─────────────────────────────────▼─────────────────┐
│ balance/ 余额查询（src/balance/，v3.1）                       │
│  balance.ts  fetchBalance：GET /user/balance + BalanceError   │
│  index.ts    barrel（fetchBalance / BalanceInfo / 类型）      │
└──────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ core/ 成本控制 + 审批洞察（src/core/，v5.0 T8）             │
│  peak-time.ts   工作日/高峰小时判断（9-12、14-18 左闭右开）  │
│  holidays.ts   中国法定节假日/调休（v5.0 T7 计价口径）       │
│  model-switcher.ts 高峰时段模型切换：ask/switch/ignore      │
│  approval-insight.ts 审批洞察入口 analyzeApproval（T8）     │
│  risk-rules.ts 15 条风险规则表（纯字面量正则，可配置启停）   │
│  impact-scan.ts  影响面扫描「谁 import 了我」（唯一 IO）    │
│  suggestion.ts   场景提示引擎（v5.0 T12：纯判定 + 7 约束）  │
└─────────────────────────────────────────────────────────────┘
┌─────────▼─────────────────────────────────▼─────────────────┐
│ store/ 持久化（src/store/）      i18n/ 文案（src/i18n/）       │
│  paths.ts         全局路径 ~/.concertoai + 迁移（v3.1）        │
│  session.ts       JSONL 会话（~/.concertoai/sessions/）        │
│  project-rules.ts AGENTS.md→CARBON.md 规则加载（≤8000 字符）  │
│  config.ts        ~/.concertoai/config.json（schema + 优先级解析）│
│  migration.ts     config v3→v4 自动迁移器（M0 骨架，M3 实现）  │
│  memory-store.ts  项目级跨会话记忆（.lumen-memory/ JSONL）     │
│  projects.ts      项目注册表（v3.1：projects.json CRUD）       │
│  accounts.ts      多账号存储（v3.1：accounts/<name> + active） │
│  zh.ts / en.ts / index.ts  多语言字典 + locale 解析（t/setLocale）
└─────────────────────────────────┬───────────────────────────┘
                                  │
┌─────────────────────────────────▼───────────────────────────┐
│ mcp/  MCP 客户端（src/mcp/）    planner/ 任务规划（src/planner/）│
│  client.ts     stdio 传输层     deps.ts     步骤依赖检测       │
│  manager.ts    多服务聚合       progress.ts 进度状态机         │
│  types.ts      协议类型定义     rollback.ts 文件快照与回滚      │
│  zod-adapter.ts JSON Schema→zod types.ts    计划步骤类型        │
│  builtin-servers.ts 预配置      │                              │
│  index.ts       barrel          │                              │
└─────────────────────────────────┴───────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ orchestrator/ 多 Agent 编排（v3.0 M1-M3）                     │
│   types.ts         AgentMessage / AgentContext / AgentDef     │
│   context.ts       显式上下文（序列化/子集提取/合并，≤64KB）   │
│   state-machine.ts 任务状态机（pending→…→completed/failed）   │
│   scheduler.ts     DAG 调度（拓扑排序 + 并行 + 重试 + 冲突）   │
│   loop.ts          对抗性闭环（Coder→Reviewer→QA ≤5 次）      │
│   transaction.ts   SnapshotManager 多文件事务回滚 + 动态登记（T3.6 / T6.5）│
└───────────────────────────┬─────────────────────────────────┘
┌───────────────────────────▼─────────────────────────────────┐
│ agents/ 专业 Agent（v3.0 M3） market/ Agent 市场（v3.0 M4）   │
│   orchestrator.ts Orchestrator 拆解  types.ts     注册表类型  │
│   architect.ts    架构师→spec        registry.ts  读写       │
│   coder.ts        编码+修复          installer.ts 安装器      │
│   reviewer.ts     Team Reviewer      promote.ts   技能升级    │
│   qa.ts           QA（verify 沙箱）  download.ts  共享下载    │
│   protocol.ts     Agent 接口契约（T1.2）                      │
│   registry.ts     AgentRegistry（T1.2）                       │
└───────────────────────────┬─────────────────────────────────┘
┌───────────────────────────▼─────────────────────────────────┐
│ plugin/ 插件系统（v4.0 M4）                                   │
│   types.ts      plugin.json schema + Plugin/PluginContext     │
│   loader.ts     PluginLoader 双路径扫描 + ESM 强制            │
│   manager.ts    PluginManager 生命周期 + 权限强制器           │
│   permissions.ts 六类权限 + PermissionEnforcer（声明/白名单） │
│   runtime.ts    PluginRuntime 动态装配 → 工具注入 + 权限钩子  │
│   installer.ts  PluginInstaller（下载/sha256/权限确认/落盘）  │
│   builtin.ts    4 内置示例插件内容                            │
└───────────────────────────┬─────────────────────────────────┘
┌───────────────────────────▼─────────────────────────────────┐
│ lsp/ 语言服务器（v4.0 M6，LSP 3.17 最小闭环）                 │
│   protocol.ts   JSON-RPC 2.0 + LSP 方法/类型 + 诊断严重性     │
│   framing.ts    Content-Length 帧编解码（CRLF/LF 跨平台）      │
│   diagnostics.ts 三来源诊断（biome lint/tsc type/self-heal）  │
│                  + CodeAction 构建 + 子进程 runner            │
│   server.ts     LspServer 主循环（didSave→publishDiagnostics）│
│   index.ts      barrel                                        │
└───────────────────────────┬─────────────────────────────────┘
┌───────────────────────────▼─────────────────────────────────┐
│ observable/ 可观测性（v3.0 M5）                               │
│   trace.ts   TraceStore 调用链追踪（LRU 5000）                │
│   audit.ts   AuditLogger JSONL 审计日志（单条 <10ms）         │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ utils/ 通用工具（v4.1 T1.1）                                 │
│   truncate.ts       truncateMiddle 头尾保留 + 中间省略标注    │
│   error-summary.ts  extractErrorSummary 工具链错误摘要        │
│                    （tsc/biome/npm/vitest 关键行，兜底首行）  │
└─────────────────────────────────────────────────────────────┘
```

**依赖方向**（上层依赖下层，无反向）：

```
cli → ui → loop → model / tools → store / i18n / mcp / planner
             ↘        ↘          ↘
          loop/types   i18n     mcp（工具注入 loop）
```

**v3.0 多 Agent 层**（独立于主循环，由 cli/chat 装配，消费同一 ModelClient 抽象）：

```
orchestrator/（协议/调度/闭环/事务） ──► agents/（4 专业 Agent）
      │  types/state-machine               │  AgentRegistry（agents/registry.ts）
      ▼                                    ▼
 observable/（追踪/审计）            market/（注册表/安装/promote）
      ▲ 消费 orchestrator types            ▲ 消费 agents/registry + orchestrator types
```

## 3. 核心数据流

### 3.1 启动装配（chat 模式）

```
cli/index.ts（模块顶层，先于 commander 解析）
  → installCrashHandlers()：最早阶段装全局崩溃处理器（v3.1 M3）
  → setLocale(resolveLocale(LUMEN_LOCALE || LANG))（v5.0 T22）
      ⚠️ 必须早于 new Command()：--help / --version / 参数校验失败由 commander
         在解析阶段直接打印并退出，进不到任何命令 action，而各命令的 setLocale
         调用都在 action 内 → 不在这里定一次语言，这些输出恒用默认 zh。
      只认环境变量、刻意不读配置文件（--help 要即时，且 loadConfig 会对非法配置
      往 stderr 打告警）；命令内部仍按「--lang > 环境变量 > 配置」完整解析一次，
      各处 setLocale 保留为幂等兜底。
  → new Command()：program.description(t().cli.description) 在这里取 t()，所以顺序不能反

cli/index.ts（无子命令或 chat）
  → getApiKey()：DEEPSEEK_API_KEY 缺失则报错退出
  → resolveStartupModel()（v2.2）：CLI -m 优先 → maybeSwitchModel 读取配置
      高峰时段（工作日 9-12 / 14-18）按 peakTimeStrategy 决策：
      ask=交互确认 / switch=直接切本地模型 / ignore=保持主模型；非高峰不打扰
  → chat.tsx：TTY 检查（非交互终端友好报错）
  → 组装：ProviderRouter（v4.0 M3：CLI --provider > config defaultProvider > deepseek；resolveProvider 三实现
      DeepSeek/OpenAI/Ollama，启动 healthCheck + fallback ≤1 次；-m 映射 defaultProvider.model）
      + ToolRegistry(5 工具) + ToolContext{白名单}
  → loadProjectRules(cwd)：AGENTS.md 优先 / CARBON.md 兜底，注入系统提示
  → consumeHandoff(cwd, now)（v5.3 N4）：<24h 且同项目 ⇒ 打印「上次交接：<短标签>（N 小时前）· <完整路径>」
       + 把交接单正文拼进启动上下文（≤4000 字符）；异项目或 ≥24h ⇒ 只打印「已忽略」不注入；无文件 ⇒ 零输出
  → SessionStore：resume 则读历史，否则 create 新会话
  → render(<App …/>)（本地模型成本按 0 展示，避免 costFor 未知模型抛错）
```

### 3.2 一轮对话（App.send → runLoop）

```
用户在 PromptInput 输入 + Enter
  → App.send(text)：busy 防重入，user 消息入历史
  → runLoop(options, history, text)：
      ① systemPrompt 注入（history 无 system 时）
      ② streamAssistantReply：流式累积 content + 增量拼接 tool_calls
      ③ 无工具调用 → 返回完整消息历史（本轮结束）
      ④ 有工具调用 → 逐条执行（顺序）：
           JSON.parse(arguments) → registry.run(name, args, ctx)
           → 结果 formatToolResult 截断回填为 tool 消息
         → 回到 ②（最多 MAX_LOOP_TURNS = 50 轮——可被 `-t/--max-turns` / `config.maxTurns` 覆盖，
           硬上限 MAX_TURNS_CAP = 500；超限返回 interrupted 不抛错，已累积结果保留）
  → App：消息历史更新、token 估算累计、store.appendAll 落盘
```

### 3.3 审批流（编辑/命令）

```
工具执行（edit_file / run_command）
  → 白名单命中（词边界匹配）→ 免审批直跑
  → 否则 requestApproval(ctx, {kind, summary, detail})
      TUI：App 挂起流程（phase=approval），弹审批框，y/Enter 批准、n/Esc 拒绝
      测试：注入 stub；run 模式：默认拒绝（fail-closed）
  → 通过才 fs.writeFile / spawn；拒绝返回 ok:false，不产生副作用
```

**审批洞察（v5.0 T8，纯本地零模型，ADR-040 / §4 D68）**：审批框渲染前先算一份「风险教学卡」，分析质量与审批安全性解耦——

```
requestApproval(ctx, {kind, summary, detail})
  → analyzeApproval({summary, diff, config, env})       ← 纯本地：无模型 / 无网络 / 无 Token
      ├─ 环境与规模闸门：非 TTY / CI / diff>500 行 / config.approvalInsight='plain' → 降级 plain（v4.1.1 原貌）
      ├─ parseDiff（剥 CRLF/BOM）→ 15 条规则逐行匹配（纯字面量正则 + prefilter 粗筛）
      ├─ analyzeImpact（唯一 IO）：仅 medium/high 时执行「谁 import 了我」→ 300ms 硬超时 + 5s TTL 缓存 + 并发池 32
      └─ 聚合：level=max(hits) + changeNatures(≤3) + focusLines(high ≤3)
  → 返回 ApprovalInsight（degraded / degradeReason 标记降级原因）
  → 整体 try/catch：**分析抛错 → 返回可渲染空 insight（degraded='error'），审批照常弹**
```

**审批卡渲染（v5.0 T9，三层架构不可颠倒，ADR-041 / §4 D70-D71）**：

```
insight ──▶ ① renderApprovalLines(opts): ApprovalLine[]      src/ui/approval-text.ts（零 Ink/React）
               ├─ 角色化：title / intent / nature / impact / risk / attention / focus / diff-* / fold / buttons / help
               ├─ 宽度：diff 行**截断**，散文（说明/风险点）**折行**（中文按显示宽度 2 格算）
               └─ 折叠：默认只渲染「⚠️ 行 ± 2 行」且总 diff ≤ 12 行；fullDiff=true → ≤ 500 行 + 截断提示
                 │
                 ├──▶ ② TTY：ApprovalModal **只按角色上色 + 画边框**，文本全部来自 ①（无文案字面量）
                 └──▶ ③ 非 TTY / plain / CI / 分析失败：renderApprovalText(opts) 直接输出（等价 v4.1.1 三行）

App.tsx：requestApproval(request)
  → 立刻 setPending + phase='approval'（**先弹 plain 框，绝不等待分析**，G2）
  → 异步 analyzeApproval(...) → 到达后 setPendingInsight（seq 校验，丢弃上一次审批的迟到结果）
  → 按键：y/Enter → resolve(true)；n/Esc/Ctrl+C → resolve(false)（**决议不节流**）
          v / ? → 展示态切换，走 createToggleThrottle（80ms，丢弃中间态；意图用 ref 读，避免读到旧渲染快照）
```

**拒绝后的复盘（v5.0 T10，ADR-042 / §4 D72）**：

```
finishApproval(false, request, insight)
  ├─ resolve(false)                     ← **先下发决议**（用户按 n 的目的是「别改」，不是「等我写完文件」）
  ├─ 清展示态（diffFull / helpOpen / throttle.dispose，避免泄漏到下一次审批）
  └─ recordRejection(request, insight)  ← fire-and-forget（void，不 await）
        ├─ reflectionsEnabled === false 或 kind !== 'edit' → 直接返回（shell 无文件风险面）
        ├─ analyzed = insight !== null && insight.degraded !== true
        │     └─ 未分析 → level 记 'unknown'（**绝不写成 'low'**，否则复盘表一片「✅ 低」而事实是没分析）
        ├─ buildReflection({ ts, project, file, level, categories, focusLines, intent, decision })
        └─ appendReflection(entry)      ← O_APPEND 单次追加；**永不抛错**，失败返 {ok:false}
              └─ 成功 → notice「已记录到本地复盘」；失败 → notice「写入失败（已忽略，不影响审批结果）」
                 （notice 是**灰字中性提示**，不复用 error 红字——拒绝是正常操作，不是报错）

concertoai reflect list [--limit N]   ← 倒序表格（时间/级别/文件/风险类别，按显示宽度对齐）
concertoai reflect clear [--yes]      ← 非 TTY 无 --yes → fail-closed（复盘是不可再生的判断历史）
```

### 3.4 消息生命周期与序列化

```
会话层 ChatMessage { role, content, toolCallId?, toolCalls? }
   │  toApiMessages()（loop/messages.ts）
   ▼
API 层 ApiMessage { role, content, name?, tool_call_id?, tool_calls? }
   │  streamChat SSE（client.ts）
   ▼
增量 chunk { choices[].delta: { content?, reasoning_content?, tool_calls?[] } }
   │  loop 累积：content 拼接 / tool_calls 按 index 增量拼接
   ▼
完整 assistant 消息 → 工具结果回填 → 下一轮
   │  JSON.stringify → JSONL 行
   ▼
~/.concertoai/sessions/<id>.jsonl
```

### 3.5 MCP 服务交互路径（v1.1）

```
启动（chat.tsx）
  → loadConfig()：读取 mcpServers 配置
  → McpManager(configs)：并发启动所有 MCP 服务（stdio transport）
  → manager.listTools() → 聚合为 ToolSpec（serverName/toolName 前缀）
  → registry.registerExternal(tools)：注入 ToolRegistry

模型调用 MCP 工具
  → loop：tool_call 事件 → registry.run('serverName/toolName', args)
  → manager.callTool(name, args)：按前缀路由到对应 McpClient
  → MCP 服务进程：执行 tools/call → 返回 content[]
  → 结果回填：formatToolResult(mcpResult) → tool 消息追加到历史

MCP 服务故障
  → 单服务断开：不影响其他服务；manager 标记 disconnected
  → 内置工具不受影响（独立于 MCP 工具）
```

### 3.6 退出与交接单（v5.3 N4）

```
四个出口 → 一个收尾函数（src/cli/handoff.ts: finalizeSession）
  ① 正常收尾     App.writeHandoffSnapshot(messages, interrupted=false)
                 仅当「本会话有工具调用」⇒ { kind:'completed' }（纯闲聊不落文件，否则每问一句多一份）
  ② 撞轮数上限   interrupted=true ⇒ { kind:'max-turns', used:maxTurns, cap:maxTurns }
                 轮数取自本次真实生效值（-t / config.maxTurns），不写死 50
  ③ Ctrl+C/Esc   先 writeHandoffOnExit() 再 exit()：{ kind:'interrupted' } + terminal:true
                 + process.on('SIGINT') 兜底（Ink 某些状态下 useInput 收不到按键）⇒ 退出码 130
  ④ 崩溃         crash-handler 两分支同步调 finalizeActiveSession()：{ kind:'error', message }
                 读 App 用 setActiveSession 登记的会话快照（崩溃时没有时机再取 React state）
                 AbortError（Ctrl+C）归 ③「用户中断」，不写 crash.log
  → buildHandoff：纯函数（无 IO、不读时钟），四栏 ①做到哪一步 ②验收 ✅/❌/⏳ ③下一步 ④为什么退出
      ② 上限 20 条且「失败优先保留」（顺手取最近 20 条会截掉最早的失败 ⇒ 静默撒谎）
  → writeHandoff：同步写 ~/.concertoai/handoffs/<项目名>-<sha256 前 12>/handoff.md，失败静默（不阻塞退出）
  → 退出时打印完整路径（落点不在工程目录 ⇒ 只写不报等于没写）
```

---

## 4. 关键设计决策

> **先读这里再动手**：本节记录关键决策的「原因」。当你想修改某个模块（工具分发、审批流、会话存储、SSE 解析……）时，请先查阅对应条目，理解其设计意图。很多约束（fail-closed、路径沙箱、分层截断）是安全基线的一部分，破坏它们等于破坏产品承诺。

| # | 决策 | 理由 | 代码位置 |
| --- | --- | --- | --- |
| D1 | **函数式 runLoop**：返回完整消息历史，调用方持有状态 | 多轮对话、resume、持久化天然支持；无隐式状态 | `src/loop/loop.ts` |
| D2 | **ModelClient 抽象接口**，DeepSeekClient 实现之 | 测试注入 Fake 模型驱动全链路，无需网络 | `src/model/client.ts` |
| D3 | **SSE 解析器独立**（`readSseEvents`，字节级行切分 + TextDecoder stream 模式） | 跨 chunk 截断、UTF-8 多字节边界安全 | `src/model/client.ts` |
| D4 | **工具统一 ToolSpec 契约**：zod parameters + `parallelSafe` 字段位 + execute | 注册/校验/分发/捕获错误统一；v0.2 并行调度预留 | `src/tools/registry.ts` |
| D5 | **审批在工具内部强制**（fail-closed：回调未配置默认拒绝） | 即使调用方误用，危险操作也无法绕过审批 | `edit.ts` / `shell.ts` / `registry.ts` |
| D6 | **白名单词边界匹配**（`npm test` 命中 `npm test --x`，不命中 `npm testx`） | 用户提前授权安全命令，其余每次审批 | `src/tools/shell.ts` |
| D7 | **路径沙箱 resolveSafe**：所有工具路径基于 `ctx.cwd` 解析，越界拒绝 | 模型不可信，防止 `..` 逃逸/绝对路径越界 | `src/tools/read.ts` |
| D8 | **分层截断防上下文膨胀**：read_file 50k 字符 / search 100 条 / 工具回填 20k / shell 输出 20k / 规则 8k | 成本与上下文控制 | 各工具 + `messages.ts` + `project-rules.ts` |
| D9 | **会话 JSONL 宽松读取**（空行跳过、损坏行计数） | 容忍手动编辑；毫秒时间戳 id + `wx` 排他创建防同毫秒覆盖 | `src/store/session.ts` |
| D10 | **BPE 精确 Token 计数**（v2.0 升级）：tiktoken o200k_base 编码器，懒加载单例；失败降级 CJK 加权 | 误差从 ±40% 降至 <5%；缓存命中 token 按低价计费 | `src/model/tokenizer.ts` |
| D11 | **工具失败不中断循环**：ok:false 回填让模型自行修正 | 模型可自愈（换参数/换工具），循环上限兜底 | `src/loop/loop.ts` |
| D12 | **中文文案单一来源** `i18n/zh.ts` + `fmt()` 占位符 | 全项目文案可检索、可统一改 | `src/i18n/zh.ts` |
| D13 | **并行工具调度**（T3.1）：连续 `parallelSafe` 工具组内并行，审批类串行 | 只读工具并行提速；审批框不与并行执行交错；事件按原始顺序回填 | `loop.ts` + `registry.ts` |
| D14 | **无子命令默认进 chat**（commander program.action） | 产品定位：`cd 项目 && concertoai` 直接可用 | `src/cli/index.ts` |
| D15 | **修复管线**（T3.2）：`repairable` 字段区分错误，可修复失败限 2 次终止 | 防模型死循环刷失败；审批拒绝/越界绝不重试 | `loop.ts` + `registry.ts` |
| D16 | **上下文裁剪**（T1.6）：80% 预算，保留 system + 最近整轮，仅发送视角 | 给回复留余量；不截断持久化历史 | `loop/context.ts` |
| D17 | **配置优先级**（T3.4）：CLI > 环境变量 > 配置文件 > 默认值 | 可预测、可覆盖；schema 版本兜底 | `store/config.ts` |
| D18 | **locale 字典**（T4.5）：`zh`/`en` 键同构 + `setLocale`/`t()` | 文案单点维护；启动期固定语言 | `i18n/index.ts` |
| D19 | **会话原子写**（T1.5）：进程内锁 + 临时文件 rename + 写后 size 校验 | 并发不损坏；跨进程冲突提示（尽力而为） | `store/session.ts` |
| D20 | **MCP 多服务聚合**（v1.1）：`serverName/toolName` 前缀 + 故障隔离 + 降级 | 工具名不冲突；单服务故障不影响全局；内置工具在 MCP 不可用时仍可用 | `mcp/manager.ts` |
| D21 | **计划依赖拓扑排序**（v1.1）：显式声明 + 文件引用 + 隐式读写 → 拓扑序 | 确保步骤按正确顺序执行；循环依赖提前报错 | `planner/deps.ts` |
| D22 | **文件快照回滚**（v1.1）：编辑前自动备份 → 失败可选回滚 → 成功后清理 | 计划执行中某步失败时可恢复；非文件操作回滚时跳过并提示 | `planner/rollback.ts` |
| D23 | **双源记忆注入**（v1.1）：本地 JSONL + MCP memory 知识图谱合并注入 | 本地轻量零依赖，MCP 支持复杂查询；两者互补 | `loop/local-memory.ts` + `loop/memory-injector.ts` |
| D24 | **智能摘要压缩**（v2.0）：触发 80% 预算时优先调模型生成摘要，失败回退裁剪 | 保留信息密度而非粗暴丢弃；摘要自身计入预算 | `loop/context.ts` |
| D25 | **子代理隔离执行**（v2.0）：独立 runLoop + 受限 ToolRegistry + 无审批 | 探索/研究任务不污染主上下文；只读无需审批 | `agent/spawner.ts` |
| D26 | **技能系统 SKILL.md**（v2.0）：frontmatter 元数据 + markdown 正文，通过 /skill 命令注入 | 可复用指令模板；项目级/全局级双路径 | `skill/loader.ts` + `cli/slash/skill.ts` |
| D27 | **MCP 动态管理**（v2.0）：`/mcp` 命令 + 状态条实时摘要 + 单服务级 connect/disconnect | 运行时灵活管理，无需重启 | `cli/slash/mcp.ts` + `ui/StatusBar.tsx` |
| D28 | **知识图谱**（v2.1）：JSONL 持久化 + 内存邻接表索引 + LRU 淘汰（1000 实体），按项目隔离 | 轻量零依赖，O(1) 关系查询；批量写入去重不退化平方级 | `knowledge/store.ts` + `tools/knowledge.ts` |
| D29 | **子代理 MCP 工具**（v2.1）：allowedMcpServers 声明加载，MCP 工具去前缀注册 | 子代理可访问 filesystem/github 等外部能力；服务不可用静默降级 | `agent/spawner.ts` |
| D30 | **技能嵌套与市场**（v2.1）：@skill 递归展开（≤3 层 + 循环检测）+ @agent 引用 + /skill install/search/update | 技能可组合复用；市场命令异步网络操作 | `skill/loader.ts` + `cli/slash/skill.ts` |
| D31 | **Reviewer Agent**（v2.1）：9 维审查聚合为 5 个并行子代理 + 自动测试（npm run verify） | 多视角交叉验证；结果按 (file,title) 去重 + 严重程度排序 | `reviewer/engine.ts` + `reviewer/dimensions.ts`；v4.0 M1 增 `reviewer/autofix.ts`（/review --fix 闭环） |
| D32 | **系统性性能优化**（v2.1）：O_APPEND 追加 / chunk 一次 join / 工具定义缓存 / 关系邻接表 / 懒加载 / 流式节流 | 大会话与长回复不再 O(n²) 退化 | session/loop/tools/knowledge/ui 各模块 |
| D33 | **Orchestrator 中介模式**（v3.0 / ADR-015）：Agent 间通信一律经 Orchestrator 转发，不做点对点 | 降低耦合；所有消息可追踪；v3.1 再评估点对点 | `agents/orchestrator.ts` |
| D34 | **Agent 接口标准化**（v3.0 / ADR-016）：AgentMessage/AgentContext/Artifact + AgentDef（interfaces 用 zod Schema）| 接口即契约；第三方 Agent 可插拔；M1 修正项落实（discriminated union / zod schema / 运行时状态拆分） | `orchestrator/types.ts` + `agents/protocol.ts` |
| D35 | **对抗性闭环循环上限 ≤ 5**（v3.0 / ADR-017）：MAX_LOOP_ATTEMPTS=5，超限退出并保留中间结果 + 触发 onRollback | 防止 Coder↔Reviewer 无限拉锯；5 次覆盖绝大多数修复场景 | `orchestrator/loop.ts` |
| D36 | **Agent 市场复用技能市场架构**（v3.0 / ADR-018）：registry.json + 安装器 + sha256 校验，`type: skill|agent` 区分 | 避免重复建设；共享下载/校验/写入底层；Agent 本质是特殊技能 | `market/` + `skill/` |
| D37 | **可观测性结构化调用链 + 审计日志**（v3.0 / ADR-019）：TraceStore LRU + AuditLogger JSONL，非外部 APM | 零外部依赖；CLI 自包含；JSON 导出即可满足审计 | `observable/` |
| D38 | **v3.0 不做沙箱容器隔离**（v3.0 / ADR-020）：进程级隔离（子代理）足够 | Docker/K8s 复杂度高，v3.1 评估 | `agent/spawner.ts` |
| D39 | **配置目录迁移 ~/.lumen → ~/.concertoai**（v3.1）：`store/paths.ts` 单一来源 + `migrateLegacyHome` 幂等迁移（rename 失败回退复制，CLI 入口自动调用） | 品牌统一；旧数据无缝迁移；路径定义不散落各模块 | `store/paths.ts` + `cli/index.ts` |
| D40 | **余额查询独立模块 + CLI 命令**（v3.1）：`balance/fetchBalance` 调用官方 `GET /user/balance`（超时 15s、非 2xx 抛 BalanceError），`concertoai balance` 输出各币种总额/赠送/充值；`concertoai doctor` 环境诊断内嵌余额显示（无 key 标记跳过） | 轻量只读 GET 单次不重试；余额为字符串不做精度转换；doctor 单项失败不中断、汇总退出码 | `balance/` + `cli/balance.ts` + `cli/doctor.ts` |
| D41 | **高峰时段模型自动切换**（v2.2）：`core/peak-time.ts` 判定工作日+高峰小时（9-12 / 14-18 左闭右开）；`core/model-switcher.ts` 按 `peakTimeStrategy`（ask/switch/ignore）决策，ask 在交互终端确认后切到本地 ollama 模型（`ollamaModel`/`ollamaBaseUrl`）；CLI 启动（`resolveStartupModel`）与 chat 装配消费，本地模型成本按 0 展示 | 高峰时段 API 成本高且可被本地模型替代；非高峰/周末零打扰；策略默认 ask 尊重用户；本地模型不在 DeepSeek 模型表，避免 costFor 抛错 | `core/` + `store/config.ts` + `cli/index.ts` + `cli/chat.tsx` + `ui/App.tsx` |
| D42 | **AI 自我修复确定性优先**（v3.1 / ADR-024）：verify 失败 → 分类器四段解析（build/lint/type/test）→ lint 确定性 `npm run lint:fix`（白名单免审批）/ type 简单错误（缺 import/标注）模型生成修复（审批 fail-closed，每次 1 个）→ SnapshotManager 快照回滚；仅修 ConcertoAI 自身代码，不自动修用户项目；超限（MAX_SELF_HEAL_ATTEMPTS=2）转人工 | 确定性优先：lint 机械修复不调模型；模型介入仅限可判定的简单类型错误且走审批；回滚保证修复失败/引入新错误可恢复 | `loop/self-heal.ts` + `tools/error-codes.ts` |
| D43 | **项目隔离矩阵**（v3.1 / ADR-025）：`projects.json` 注册表（name → path/whitelist/mcpServers）+ 按 cwd 自动探测（`-p <name>` 等价 cd）；会话按项目分目录、审批白名单项目级合并、MCP 按项目声明；全局配置/技能/Agent 共享 | 多项目并存互不串（会话/白名单/MCP）；默认模式行为与 v3.0 完全一致 | `store/projects.ts` + `cli/project.ts` + `cli/common.ts` + `cli/chat.tsx` |
| D44 | **多账号 git-credential 模式**（v3.1 / ADR-026）：账号 = 一个 DeepSeek API Key 配置文件（`~/.concertoai/accounts/<name>/config.json` 0600 + `active-account` 指针），与项目无关；Key 解析链 CLI > env > active account > config.json | 多账号切换低成本；Key 不落日志不进入审计；打码展示（sk-****abcd） | `store/accounts.ts` + `cli/account.ts` + `cli/common.ts`（resolveApiKey） |
| D45 | **Orchestrator CLI 入口**（v3.1 / ADR-027）：`concertoai team "<任务>"`（拆解 → 对抗性闭环 → 事务回滚兜底 → 聚合工件）+ `/orchestrate`（chat 内）+ `audit export`（保序 JSON 导出）+ `/agent update` + `/review --severity` | v3.0 的 Orchestrator 仅库级 API，补 CLI 入口与运维命令；审计可导出满足合规 | `cli/team.ts` + `cli/audit.ts` + `cli/slash/orchestrate.ts` + `reviewer/types.ts` |
| D46 | **版本归位 v2.2+v3.1 随 3.1.0 发布**（v3.1 / ADR-028）：CHANGELOG 不补发 v2.2.0，v2.2（peak-time/model-switcher）与 v3.1（balance/doctor/self-heal/project/team/account/audit）功能随 v3.1.0 一并发布 | 避免两套 Unreleased 并存；两主题同为「成本控制 + 日常体验」 | `CHANGELOG.md` |
| D47 | **API Key 解析链统一 + 启动期缓存**（v3.2 M4 / ADR-029）：`resolveApiKeyCached` 按 accountsRoot 缓存 + `loadProjectRegistryCached` 按 registryFile 缓存 + clear 失效；CLI 入口 `getApiKey`/`doctor`/`preAction`/`resolveProjectForCwd` 统一走缓存 | 同一进程、同目录只读一次，消除重复读盘；模块级缓存零侵入；显式 clear 保证测试可控 | `cli/common.ts` + `cli/index.ts` |
| D48 | **self-heal 模块化 + 范围限定**（v3.2 M2 / ADR-030）：`loop/self-heal/` 拆 3 模块（classifier/repair/snapshot-guard）+ index barrel，单文件 ≤400 行；公共 API 不变；仅修 ConcertoAI 自身代码 | 小文件优先；纯结构迁移不改行为；范围限定降低越权风险（对齐 ADR-004） | `loop/self-heal/` |
| D49 | **项目注册表路径规范化 + 嵌套拒绝**（v3.2 M1 / ADR-031）：`normalizeProjectPath` 盘符/UNC 双分支 + `isNested` 分隔符边界比较；嵌套子目录注册拒绝 | 隔离矩阵（D43）依赖路径精确匹配；避免跨平台误判；拒绝嵌套 = fail-closed | `store/projects.ts` |
| D50 | **跨平台 CI 矩阵 + spawn 兼容基线**（v3.2 M1 / ADR-032）：ci.yml 三平台矩阵（ubuntu/windows/macos）+ spawn 审计（`.cmd`/`.bat` 必须 `shell: true` 或经 `getPlatformAdapter`）+ 跨平台样本库 `tests/fixtures/platform-samples.ts` | 「事后修补」→「事前防线」；CI 前置拦截跨平台回归；解析类正则双平台样本验证 | `.github/workflows/ci.yml` + `tools/shell.ts` + `tests/fixtures/` |
| D51 | **VS Code 崩溃防护 doctor --vscode**（v3.4 M3）：`src/cli/vscode-health.ts` 四维只读诊断——进程数（tasklist/ps 阈值 60/40）/ 崩溃转储（Crashpad *.dmp 数量+体积，>5 或 >100MB 告警）/ AI 扩展（code --list-extensions 对照已知清单 >3 告警）/ argv.json（**单数** `disable-extension` 字段名 + 字符串数组值格式 + 扩展 ID 双引号校验 + Windows 无效位置检测；复数 `disable-extensions` 数组 = 无效用法（VS Code 类型不匹配静默忽略，§七 根因）→ 告警；复数 true = 禁用全部 → 提示改用单数）；纯解析函数 + 依赖注入（exec/readFile/scanDir），检测失败降级「无法检测」不崩溃 | 环境问题（VS Code 崩溃/进程爆炸/转储堆积）必须有自动化检测入口，不依赖人工翻阅日志（踩坑记录 §五/§六/§七：argv.json 位置 + 字段名 + 值格式三坑导致 5 扩展从未禁用，崩溃四次复发）；诊断只读、破坏性动作仅输出建议命令 | `cli/vscode-health.ts` + `cli/doctor.ts` + `cli/index.ts` |
| D52 | **正则常量标志位模式一致性**（v3.4 T1.2 I2，延续 W2）：全项目正则常量定义一律不带 `g`/`u`（消除 lastIndex 残留），使用处按需 `new RegExp(source, flags)` 显式带；`/i` 单独使用无 lastIndex 陷阱可保留；复核覆盖 `/[gimy]` 全变体 | C 复核盲区教训：搜索 `/g` 结尾漏掉 `/gm` 变体（v3.3）；模式统一后搜索 `const X = /…/[gimy]` 即可全量兜底 | `classifier.ts` / `edit.ts` / `read.ts` / `tokenizer.ts` / `planner/deps.ts` |
| D53 | **插件权限模型：声明式拦截**（v4.0 M4 已落地 / ADR-033）：插件声明 read/write/network/shell/knowledge/mcp 六类权限 + constraints 白名单，安装时审批（展示权限清单）+ 运行时 enforce（未声明 → 拒绝 + 审计）；v4.0 进程内运行 + 权限拦截，子进程沙箱 v4.1 强化 | 与 fail-closed 审批基线一致；复用 audit.ts 可追踪；工时可控（无 IPC 开销）；风险：恶意插件可声明全部权限 → v4.1 沙箱 + 评分缓解 | `src/plugin/`（types/manager/loader/permissions） |
| D54 | **Provider 切换行为差异：文档标注 + 固定 Orchestrator Provider**（v4.0 规划 / ADR-034）：用户侧 `--provider`/config 自由切换（切换前显示成本对比）；Orchestrator/团队闭环内部固定默认 Provider 避免跨模型通信；fallback 仅失败重试（≤1 次）+ 状态条通知 | 用户自由度与系统确定性平衡；跨模型工具调用/输出格式差异不可控 → 团队协作固定模型；成本透明延续 peak-time/model-switcher 哲学 | `src/model/`（provider/registry/router）+ `src/cli/` |
| D55 | **工作流事务回滚边界：整体快照，任一步失败→全部回滚**（v4.0 M2 已落地 / ADR-035）：工作流开始前 SnapshotManager 登记全部待写文件（steps[].files 合并去重），任一步失败且用户放弃（abort）→ 回滚已写文件；失败恢复 UX（已完成/已回滚/待执行 + 重试/跳过/修复后重试/放弃）；用户显式跳过（skip）视为完成不触发回滚；嵌套工作流快照归属 v4.1 明确 | 工作流语义是「一次完整操作」，部分成功造成中间态混乱；复用既有 SnapshotManager 工时可控 | `src/workflow/`（types/templates/parser/nl-generator/executor）+ `src/cli/workflow.ts` + `src/cli/slash/workflow.ts` |
| D56 | **市场 schema plugins[] 向后兼容：installer 按 type 分派**（v4.0 M4 已落地 / ADR-036）：registry 增加 `plugins[]`（RegistryItemBase + type:'plugin' + manifest），与旧 `skills[]`/`agents[]` 共存；installer 按 type 分派（skill→SKILL.md / agent→AgentDef / plugin→PluginManifest）；版本比较与 sha256 校验复用 installer | 零破坏迁移（旧条目 schema 不变 + 全量回归兜底）；复用既有市场基础设施；插件是 skill/agent 超集，统一市场形态利于用户认知 | `src/market/`（types/installer/registry）+ `src/cli/plugin.ts` |
| D57 | **插件权限两层校验：门槛层粗粒度声明检查 + 运行时细粒度白名单**（v4.0 M4 落地）：工具调用门槛（ToolRegistry.permissionCheck）仅检查插件是否声明了该权限类型（fail-closed 于「未声明」），不做白名单匹配——白名单需要具体操作对象（URL/命令/服务），门槛层拿不到；插件运行时 `ctx.guard(type, detail)` 做白名单细粒度匹配（network allowedDomains / shell allowlist / mcp servers）；shell 权限 guard 通过后仍走宿主审批流（approvalCtx 取 mount 时闭包捕获，避免 run 时 ctx 缺失导致审批静默跳过） | 分层职责清晰：门槛层防「模型诱导插件工具调用未声明权限」，运行时防「插件内部越权白名单」；缺 detail 退化声明检查（不误杀）；shell 双保险（权限 + 审批）延续 D5 fail-closed 基线 | `src/plugin/permissions.ts`（guard 分层）+ `src/plugin/runtime.ts`（approvalCtx 闭包）+ `src/tools/registry.ts`（permissionCheck 钩子） |
| D58 | **team --parallel 并行安全：意图识别降级串行 + 冲突组整组串行化 + 每任务独立事务**（v4.0 M5 落地）：自然语言并行意图（同时/并行/分别/各自/并发/多线程强关键词）或显式 `--parallel` 进入并行分支；拆解任务按依赖分层（复用 topologicalSort wave 分层）；纯串行链 → 降级串行 + 提示「无法拆解为可并行任务」不产生副作用；组内文件冲突（复用 detectFileConflicts）→ 冲突组整组串行执行（避免并行写同一文件竞态）+ 汇总报告提示「A 和 B 都修改了 X，请检查保留哪个版本」；每任务独立 AgentContext/taskId（artifacts 隔离）+ 独立 SnapshotManager 事务（成功 commit / 失败 rollback）；审批 fail-closed 在并行分支前（拒绝不执行任何 Agent） | 并行 ≠ 无序：依赖约束严格分层；文件冲突宁可串行也不竞态；每任务事务可独立回滚互不污染；意图误报由降级串行兜底（不破坏正确性） | `src/orchestrator/parallel.ts` + `src/cli/team.ts`（并行分支）+ `tests/cli/team-parallel.test.ts` |
| D59 | **LSP 最小闭环 + 三来源诊断分级 + 服务端不直接改文件**（v4.0 M6 落地）：`concertoai lsp --stdio` 实现 LSP 3.17 最小子集（JSON-RPC 2.0 + Content-Length 帧，跨平台 CRLF/LF，零运行时依赖不引入 LSP SDK）；诊断三来源分级——biome lint → Warning / tsc type → Error / self-heal 静态规则（未使用 import、显式 any、console.log）→ Information；lint 修复用「临时副本跑 biome check --write 生成整文件替换 diff」（服务端不直接修改用户文件，客户端应用后 didChange 触发重新诊断 → 诊断消失闭环）；同 uri 诊断任务合并（进行中标记 pending，完成后用最新缓存再跑一次，避免高频 didChange 排队子进程）；diagnostics 子进程与 runner 接口解耦（测试注入 Fake） | 保存即诊断（T6.1）与一键修复（T6.2）的最小闭环；零依赖协议层可独立单测；修复 diff 而非直接写盘延续安全基线（D5）；异步诊断不阻塞帧主循环（慢 tsc 不阻塞 exit） | `src/lsp/{protocol,framing,diagnostics,server}.ts` + `src/cli/lsp.ts` + `tests/lsp/` |
| D60 | **TS7 评估 NO-GO：锁定 TS 5.9，v4.1 再评估**（v4.0 M7 / ADR-037）：收益趋近 0（构建走 esbuild 不依赖 tsc 产物，build 71ms/typecheck 秒级）；成本真实（1 enum `LspSeverity` + 11 参数属性 = 12 处不可擦除语法，erasableSyntaxOnly 默认化将强制改造）；风险未验证（tsup/vitest/biome 对 TS7 原生编译器适配声明缺失）。**渐进准备**：新代码避免 enum/参数属性/namespace，优先字面量联合 + 显式字段声明；v4.1 满足三触发条件（TS7 正式版 + 工具链适配 / 性能瓶颈 / Node ≥22.6 用户占比）任一即重新评估 | 收益/风险不对称：不盲迁；低成本前瞻约束（新代码可擦除语法友好）为未来迁移铺路 | `docs/10-技术评估/ts7-evaluation.md` + `DECISIONS.md ADR-037` |
| D61 | **失败先摘要后详情 + 输出截断**（v4.1 T1.1）：`extractErrorSummary` 按工具链提取关键行（tsc `error TS…` / biome `× Found N errors` / npm `npm error` / vitest `FAIL`，兜底首行非空）+ `truncateMiddle` 头尾保留中间省略标注；workflow 步骤 stdout/stderr 各 4000 字符上限（`MAX_WORKFLOW_OUTPUT_CHARS`），失败恢复界面先显示一行 💡 摘要再截断详情 | 用户失败时第一眼看到「可操作的那一行」而非 6 文件完整 diff 淹没；摘要只做展示（详情截断仍在），提取不准由兜底首行兜住 | `src/utils/{truncate,error-summary}.ts` + `src/cli/workflow.ts` + `tests/utils/error-summary.test.ts` |
| D62 | **失败恢复 F 等待态 + 内部重试归零 + retry 语义重定义**（v4.1 T1.2/T1.3）：`promptLine` 扩展可选 `timeoutMs`（AbortController 竞速，缺省不超时）；F 等待循环 Enter 重试 / a 放弃 / 60s 超时自动放弃回滚 / 非 TTY fail-closed；executor `TaskScheduler({ maxRetries: 0 })` 禁止内部静默重试（进度刷屏根因：内部重试与外部 R/S/F/A 架构冲突）；步骤 `retry` 字段 = 用户恢复后重试上限（缺省不限向后兼容 / 0 不允许 / N 第 N+1 次强制 abort） | 进度刷屏根因修复优先于表面修补；F 真等用户修完再跑；超时防挂起（fail-closed 安全）；retry 缺省不限 = 旧行为不变 | `src/cli/prompt.ts` + `src/cli/workflow.ts` + `src/workflow/{executor,types}.ts` + `tests/workflow/executor.test.ts` |
| D63 | **preflight 环境预检 + 自动初始化保守边界**（v4.1 T1.4）：`workflow run` 前三维预检（脚本缺失 / 依赖未装 `node_modules/.bin/<tool>` / 缺配置 biome.json）→ 报告 + 操作计划 → 一次 y/N 审批 → 只做事实标准（lint→biome、typecheck→tsc，test 无法猜框架仅提示）→ package.json JSON 读写 + 写入后校验失败不落盘；非 TTY fail-closed 报清单退出 | 「自动装依赖 + 改用户 package.json」有侵入性：只做事实标准 + 完整计划二次审批 + 写入失败回滚不落盘；杜绝「Missing script: lint」裸失败 | `src/workflow/preflight.ts` + `src/cli/workflow.ts` + `tests/workflow/preflight.test.ts` |
| D64 | **双档计价与切换时段解耦**（v5.0 T7 / ADR-038）：`core/peak-time.ts` 拆两套口径——`PRICING_PEAK_RANGES` + `isPricingPeakTime`（计价事实）与 `SWITCH_PEAK_RANGES` + `isPeakTime`（切 ollama 策略，`PEAK_TIME_RANGES` 保留为切换口径别名）；`model/models.ts` 用 `PriceSet{input,output,cacheHit}` 双档（`offPeak` / `peak`）+ `priceTierFor(at)` / `priceFor(model,tier)` / `tierLabel`；`costFor` / `cacheHitCostFor` / `costForProvider` / `costProfileFor` 统一接受 `at` 时间注入，Provider 层以 `now()` 构造注入；状态条与 `balance` 标注「高峰价 / 空闲价」 | 口径语义不同：切本地模型是**可被用户关闭的策略**，按哪个价档计费是**厂商定价事实**，混用会导致「用户关掉切换 → 顺带关掉正确计价」隐性 bug；独立常量保证 DeepSeek 日后公布官方时段时只改一处、不动用户习惯；时间注入消除「白天测高峰价、晚上测空闲价」的时间依赖 flaky。价格已由用户 2026-10-27 核对官方定价页（flash 缓存命中 0.02/0.04、输入 1/2 已订正；pro 无误），来源见 ADR-038 | `src/core/peak-time.ts` + `src/model/models.ts` + `src/model/cost.ts` + `src/model/providers/deepseek.ts` + `src/cli/balance.ts` + `src/ui/StatusBar.tsx` + `tests/model/models.test.ts` + `tests/core/peak-time.test.ts` |
| D65 | **`model auto` = 固定起始档 + 手动切换 + 升级必确认，无任何无监督自动升级**（v5.0 T6 / ADR-039）：`config.providers.<p>.model: "auto"` 与 `/model auto` 由 `src/model/auto.ts` 解析为默认档（flash）；`/model` 四个子命令（status / list / auto / `<id>`）由 `src/cli/slash/model.ts` 处理；切换按「成本方向」决策——**升级（变贵）→ 走审批框 `kind:'model'` 确认**（y/Enter 批准、n/Esc 拒绝、确认异常即 fail-closed），**降级（变便宜）→ 直接生效**（不增加省钱摩擦）；`quoteSwitch` 复用 `DEFAULT_SESSION_TOKENS` 与 doctor 月成本预估同口径；`normalizeModelValue(value)` 单参数签名，签名层面就传不进复杂度/时刻信号 | 成本风险不可外包给启发式猜测（复杂度判定会误判，用不可靠信号驱动花钱动作 = 默认替用户冒账单风险）；固定起始档让「这次会花多少钱」有确定答案（低成本定位核心）；不自动≠不便利——说明与状态行都直接给可复制命令 + 成本倍数；红线可测试（源码级护栏：`auto.ts` 禁复杂度判定标识、slash 层禁 `setInterval/setTimeout`、`App.tsx` 中 `setModel(` 仅 1 处且在 `/model` 块内） | `src/model/auto.ts`（新增）+ `src/cli/slash/model.ts`（新增）+ `src/cli/common.ts` + `src/store/config.ts` + `src/tools/registry.ts` + `src/ui/App.tsx` + `src/ui/modals.tsx` + `src/i18n/{zh,en}.ts` + `tests/model/auto.test.ts` + `tests/cli/slash-model.test.ts` + `tests/ui/app.test.tsx` |
| D66 | **计价高峰排除中国法定节假日 + 纳入调休上班日；节假日数据不内置推测值**（v5.0 T7 修订 / ADR-038）：新增 `core/holidays.ts`（`configureHolidayCalendar` / `isCnStatutoryHoliday` / `isCnMakeupWorkday` / `localDateKey` 本地时区补零）+ `peak-time.ts` 的 `isPricingWorkday`：`计价工作日 = (周一~周五 且 非法定节假日) 或 调休上班日`（节假日优先于调休，fail-safe 向便宜）；`BUILTIN_HOLIDAY_CALENDAR` **默认空**，由 `config.pricingHolidays: { holidays, makeupWorkdays }` 在 `loadConfig` 时装载（模块级状态，避免污染 8+ 个价格链签名）；未配置时 `balance` 显式提示「可能显示错误档位」；非法日期提示后忽略 | (a) 节假日按「周一~周五」判定会算错钱（国庆按高峰价收 = 多收费）；(b) **只排除不纳入是半个修复**——调休补班日是真实工作日，不纳入会少算高峰价；(c) 国务院逐年发布放假与调休安排，凭记忆内置 = 猜错一天算错钱，故默认空 + 显式配置 + 未配置时如实提示（不静默）；(d) 切换口径 `isPeakTime` 有意不改（用户可配置的切换策略，改它会静默改变既有行为） | `src/core/holidays.ts`（新增）+ `src/core/peak-time.ts` + `src/store/config.ts` + `src/cli/balance.ts` + `src/i18n/{zh,en}.ts` + `tests/core/holidays.test.ts` + `tests/model/models.test.ts` + `tests/store/config.test.ts` |
| D67 | **配置迁移 `legacy` 字段在读取层摊平（顶层优先）**（v5.0 T7 修订，修 v4.0 存量缺陷）：`loadConfig` 对 `schemaVersion === 2` 与「迁移成功后重读」两条路径统一走 `flattenLegacy`——`merged = { ...legacy, ...顶层非 undefined }`，不返回 `legacy` 键、不改写磁盘 | `migrateV3ToV4` 把 `allowlist` / `peakTimeStrategy` / `mcpServers` / `sessionDir` / `locale` 等收进 `legacy` 子对象，而**全仓零处读取** legacy（消费方全读顶层）→ 迁移「成功」（`_migrated` + 备份 + doctor 显示已迁移）但配置全失效：白名单要重批、MCP 不启动、高峰策略回落 ask。修复放读取层而非迁移层：已发布迁移逻辑改动风险大（用户盘上可能已是迁移后形态），读取层摊平对所有历史形态一次生效 | `src/store/config.ts` + `tests/store/config.test.ts` |
| D68 | **审批洞察纯本地化 + 分析失败永不阻断审批（fail-open）**（v5.0 T8 / ADR-040）：`core/approval-insight.ts` 的 `analyzeApproval` = `parseDiff`（剥 CRLF/BOM）→ 15 条规则逐行匹配 → 影响面扫描（仅 medium/high）→ 聚合 `level/changeNatures/focusLines`；**零模型调用 / 零网络 / 零 Token**；8 行降级矩阵（非 TTY / CI / diff>500 行 / impact 超时 / 抛错 / `config.approvalInsight='plain'` / 空命中 / 文件数>2000）逐行有单测，且**整体再包一层 try/catch（G2 铁律）**：抛错即返回 `degraded='error'` 的可渲染空 insight，审批流程照旧 | 与 D5 的 fail-closed 方向相反但不矛盾：fail-closed 管「批准动作」（不确定就不执行），fail-open 管「辅助信息」（不确定就不显示）；若分析失败阻断审批，等于让一个可选功能挟持核心流程——这是 v4.1 边缘路径教训的直接应用。纯本地还与低成本定位自洽：审批是高频动作，模型分析会让「省钱」和「安全」互相打脸（实测 P95 14.59ms vs 预算 150ms，与 Token 数无关） | `src/core/approval-insight.ts` + `src/core/impact-scan.ts` + `src/store/config.ts`（approvalInsight/riskRules）+ `tests/core/approval-insight.test.ts` + `tests/core/impact-scan.test.ts` |
| D69 | **风险规则表三条红线：宁漏不误 + prefilter/pattern 双向可达 + 正则禁用无界量词**（v5.0 T8）：① **宁漏不误**——误报稀释提示可信度（狼来了），每条规则必须带 `negativePatterns`（排除）+ `why`（为什么是风险）+ `suggestion`（该看什么），并用 26 条真实 git diff 的**人工标注**作发布门（no-risk 误报 ≤1 且 <5%、high 级误报必须 0、标注 risk 召回 100%）；② **prefilter 与 patterns 双向可达**——prefilter 是粗筛（命中才跑正则），必须覆盖每条 pattern 的字面特征，否则正则成死代码（实测 `dependency-change` 两条 pattern 曾因 prefilter 只写 `": "^` 而永远跑不到）；③ **正则禁用无界量词**——`\w+` / `.*` 在 10 万字符单行上退化 O(n²)（实测单规则 1766ms），键长一律收上界（`{1,40}`）并用字面量起点定位，护栏为「15 条规则 × 10 万字符长行逐条 <20ms」用例 | (a) 规则表的可信度是产品级资产：一次 high 级误报（如把 `import '../core/x'` 判成文件系统越界）会让用户此后忽略所有提示；(b) prefilter 与 pattern 是两份独立维护的字面特征，没有护栏必然漂移——同源坑在 `network-timeout` 上已重演过一次；(c) 性能红线只有落成用例才是红线，且 bench 脚本必须与预算表**一一对应**（原脚本漏 4 项预算 = 制造假绿） | `src/core/risk-rules.ts` + `tests/core/risk-rules.test.ts`（W8 防 ReDoS + 规则结构）+ `tests/fixtures/approval/`（26 样本 + manifest.json）+ `scripts/bench-approval.mjs` + `scripts/verify-false-positive.mjs` |
| D70 | **审批卡「纯字符串优先」，Ink 只做外壳 + 三条措辞/降级红线**（v5.0 T9 / ADR-041）：`src/ui/approval-text.ts` 的 `renderApprovalLines(opts)` 是**唯一文案来源**（零 Ink/React 依赖），返回带**语义角色**的行数组（title/intent/nature/impact/risk/attention/focus/diff-*/fold/buttons/help）；`modals.tsx` 的 `ApprovalModal` 只做「角色 → 颜色 + 边框」，非 TTY 走 `renderApprovalText` 直接输出同一套行。三条红线：① **medium 绝不出现「危险」**（`test-assertion-change` 等噪声规则一律「🟡 中风险审批」+「建议重点关注（中风险提示，非阻断）」，护栏测试遍历 15 条规则断言渲染结果无「危险」）② **未分析 ≠ 无影响**（`impact.status` 为 timeout/skipped/error 时只说「影响面未分析（超时 / 项目过大 / 读取失败）」，禁用「无影响」「0 个引用」；仅 `ok && count===0` 才允许「未发现其他文件引用（已扫描 N 个）」）③ **不吃掉 T8 性能**（默认 diff ≤12 行且保 ⚠️ 行 ±2 行、`[v]` ≤500 行、`[v]`/`[?]` 80ms 节流丢弃中间态，`y`/`n` **不节流**） | (a) 单一来源让「plain 与 rich 文案漂移」这类问题从结构上消失（`rich=false` 即 v4.1.1 三行，逐字节等价）；(b) 文案层是纯函数 → 全部分支可用纯单测覆盖（40+ 条），Ink 测试只验排版；(c) 措辞要求若没有集中的文案工厂，会散落到各组件被后人改回去——集中后一行断言即可守住；(d) 性能必须可归因：bench 把「分析/文案/Ink 首帧」分开计时（实测 16.05 / 0.17 / 14.90ms，端到端 P95 15.27ms vs 预算 150ms） | `src/ui/approval-text.ts`（新增）+ `src/ui/modals.tsx` + `src/ui/App.tsx` + `src/tools/registry.ts`（`ApprovalRequest.insightHint`）+ `src/tools/{edit,shell}.ts` + `src/i18n/{zh,en}.ts` + `tests/ui/approval-text.test.ts` + `tests/ui/approval-modal.test.tsx` + `tests/ui/approval-integration.test.tsx` + `scripts/bench-approval-ui.mjs` |
| D71 | **展示态切换 80ms 节流 + 意图用 ref 而非渲染快照**（v5.0 T9 / §8.9）：`src/ui/toggle-throttle.ts` 的 `createToggleThrottle(apply, opts)` 是纯逻辑（时钟/定时器可注入、无 `setInterval`、`dispose()` 清 pending）；语义为**丢弃中间态**（距上次应用 ≥80ms 立即应用，否则只记最后一次意图，到期 flush 一次）→ 连按 10 次最多 2 次渲染；`App.tsx` 用 `diffFullRef`/`helpOpenRef` 维护**逻辑真值**（ref 同步赋值），state 只负责渲染，`requestApproval`/`finishApproval` 双双归零 | 连按会把错误「合并」成看似合理的结果：若从渲染快照读 `diffFull` 再取反，同一批事件里 10 次算出的目标值全相同（实测 10 次连按最终停在展开态）。节流的正确性依赖**喂进去的意图是对的**，故「意图（ref）」与「节流（throttle）」分开测。安全红线：`y`/`n` 决议**绝不经过节流器**（按键必须即时响应，G1） | `src/ui/toggle-throttle.ts`（新增）+ `src/ui/App.tsx` + `tests/ui/toggle-throttle.test.ts` + `tests/ui/approval-integration.test.tsx` |
| D72 | **拒绝复盘本地化 + 写盘永不阻塞审批 + 未分析不冒充低风险**（v5.0 T10 / ADR-042）：`core/reflection-store.ts` 的 `appendReflection` 用 **O_APPEND** 单次追加（`appendFile`，不「读全文→拼接→覆写」，与会话存储同一范式），**内部全 try/catch 且永不抛错**（目录只读/磁盘满返 `{ok:false}`）；`App.finishApproval(false, …)` **先 `resolve(false)` 再 fire-and-forget 写盘**；`level` 字段用 `insight.degraded` 判定，未分析写 **`unknown`**（不是 `low`）；`reflect clear` 非 TTY 无 `--yes` **fail-closed**；关闭双轨 `config.reflections` / `CONCERTOAI_REFLECTIONS` | (a) 复盘是可选便利功能，**任何写盘失败都不该影响审批结果**——用户按 n 的目的是「别改」，不是「等我写完文件」；(b) `unknown ≠ low` 与 T9 措辞红线②同一价值观：把「没分析」记成「低风险」会让复盘表整体失真（实测踩到：非 TTY 下全是「✅ 低」）；(c) 复盘是**不可再生的判断历史**，脚本在管道里静默清空等于毁掉用户的记忆，故 clear 走 fail-closed；(d) 零网络（G8）：源码护栏断言无 `fetch`/`http`/`net`/`axios`，不做任何上报；(e) `（y/N）` 回车=取消 与审批框回车=批准**刻意不同**：后者是 v4.1.1 既有语义（G1 逐字节保留），前者是不可逆删除，默认必须最保守 | `src/core/reflection-store.ts`（新增）+ `src/cli/reflect.ts`（新增）+ `src/ui/App.tsx` + `src/store/paths.ts` + `src/store/config.ts` + `src/i18n/{zh,en}.ts` + `tests/core/reflection-store.test.ts` + `tests/cli/reflect.test.ts` + `tests/ui/approval-reflect.test.tsx` + `tests/setup.ts` |
| D73 | **配置项在解析层统一合并环境变量；降级判定单一来源；影响面第五态**（v5.0 T11 / ADR-043）：① `resolveConfig` 产出 `approvalInsight` / `reflections` 的**最终值**（环境变量 `CONCERTOAI_APPROVAL_INSIGHT` / `CONCERTOAI_REFLECTIONS` 在此合并），入口（chat.tsx / App）只读结果、不各自再读配置或环境；② `validateConfigValues` 对非法值**提示一次不抛错**（配错一个字不该让 CLI 起不来，但必须看得见）；③ `config set <enum>` 非法值则 **fail-closed 不写盘**（写入是用户明确表达意图的时刻，与读取时宽容刻意相反）；④ **降级判定唯一来源**仍是 `core/approval-insight.ts`（源码护栏：App 不得出现 `process.stdout.isTTY` / `process.env.CI`，只能透传 `insightEnv`）；⑤ `ImpactSummary.status` 新增第五态 **`not-needed`**（低风险不扫影响面），`emptyImpact()` 缺省值由 `skipped` 改为它 | (a) 优先级「CLI > 环境变量 > 配置 > 默认」若由各入口各自实现，必然出现「chat 生效、run 不生效」的分裂；(b) 非法环境变量**回落 config 而非回落默认**——否则 CI 里手滑 `=plian` 会静默推翻用户配置里的有效 `plain`（实测由测试报红捕获）；(c) 一个枚举承载两种事实时文案必然在某一侧说谎：`skipped` 同时表示「文件数超限」与「低风险没扫」，于是单文件项目也被渲染成「你的项目太大」（实测在 T11 对照组截图里看到）→ 拆出 `not-needed` 并给独立文案；(d) `plain` 模式必须与 v4.1.1 **逐字节一致**（快照断言），它是用户「想要原味审批」的逃生舱 | `src/store/config.ts` + `src/core/impact-scan.ts` + `src/core/approval-insight.ts` + `src/ui/approval-text.ts` + `src/i18n/{zh,en}.ts` + `src/cli/index.ts` + `tests/ui/approval-degrade.test.tsx` + `tests/store/config.test.ts` |
| D74 | **场景提示七条硬约束实现在引擎内、不靠调用方自觉**（v5.0 T12 / ADR-044）：`core/suggestion.ts` 的 `evaluateSuggestion` 一处判定 ① 同时 ≤1 条（priority 最高）② 同 id 每会话 1 次 ③ 同 id 全局 10min 冷却（`~/.concertoai/hint-state.json`）④ **每会话总计 ≤3 条**（跨 id）⑤ Esc/忽略即本会话全静默（`dismissed`，且**不清全局冷却**）⑥ `hints off` 恒 `null` ⑦ 时间必须注入 `now`（判定层禁 IO / 禁 `Date.now()`，源码护栏切片断言）；**只认确定性事实**（有无规则文件 / 连续失败轮数 / 同文件被拒次数），**禁止**耗时、Token 数、消息长度、模型自评等间接信号 | (a) v4.0 教训是「进度刷屏 / 输出淹没」——**任何会频繁触发的东西都是负资产**，一旦用户学会无视，功能等于不存在；所以上限必须由引擎而非 UI 兜住（调用方会有 TUI / run / 未来 IDE 多个，漏一个就破防）；(b) 打分状态机 = 噪音工厂，故不做 score / 权重 / 阈值调参；(c) Esc 立刻静默是**用户新增的硬需求**——「我不想再看到」必须一键生效且不可被后续规则绕过；(d) 冷却要**跨进程**（重启后 10 分钟内不再弹），但对「这次对话」的静默**不该**污染全局（关的是会话，不是「以后都别提醒」） | `src/core/suggestion.ts` + `src/store/config.ts` + `src/store/paths.ts` + `src/i18n/{zh,en}.ts` + `tests/core/suggestion.test.ts` + `tests/store/config.test.ts` + `tests/setup.ts` |
| D75 | **提示里的命令是承诺，禁止空头支票；占位符永不出门**（v5.0 T12 / ADR-044）：三条规则命令全部当场核实（`concertoai init` / `concertoai self-heal` / `/review <file>`）；护栏用例**实跑 `--help`** 断言动词真注册（不是断言文案字符串）+ 用**真实 `parseReviewCommand`** 断言斜杠命令可解析；拿不到可用文件路径（含空格会被 `/review` 按空格拆坏）时**降级**为不含 `{file}` 的文案 + `/review` auto 模式，用例断言终态文案与命令均无 `{}` / `<>` 残留；任务书原写的 `concertoai fix` / `concertoai review --fix` **至今未注册**（属 M4 T15-T19），已改掉并在任务书留修订说明——等 M4 落地后**下个版本**再加规则 | (a) T10 已吃过一次「文案承诺了当时还没实现的 `config set reflections off`」的亏；(b) 提示是**一行灰字**，用户会照抄执行——给一条跑不通的命令，比不给提示更伤信任；(c) 字符串断言挡不住这类事故（文案里当然有这个字符串），只有**跑一次**才能证明；(d) 半成品命令（`/review <file>` 占位符裸奔）会让用户以为功能坏了 | `src/core/suggestion.ts` + `tests/core/suggestion.test.ts` + `src/cli/slash/review.ts`（护栏复用） |
| D76 | **提示行「纯字符串排版优先」，Ink 只上色；宽度按容器可用列数而非终端列数**（v5.0 T13 / ADR-045）：`ui/hint-text.ts` 的 `renderHintLine` 是**唯一排版出口**（零 Ink/React 依赖，护栏扫源码），先给「命令 + 分隔符」留足宽度再截文案——**命令永不截断**，宽度不足时**整句丢文案只留命令**（半条命令 = 负价值）；`ui/HintBar.tsx` 只做 `<Text dimColor>`，不渲染时返回 `null`（空 `<Text>` 会白占一行下推输入框）；`HINT_CONTAINER_PADDING_X` 把**终端列数**换算成**容器内可用列数** | ① 与 D70 同一条铁律的延续：文案与排版在纯函数里，Ink 拿不到「拼装」权力就塞不进自己的换行/边框，提示永远是**单行**（这是「不许挤压输入框」的前提）；② 排版预算必须是**容器可用宽度**——实测 100 列终端里按终端列数排满 → `concertoai init` 被折行劈成两行（违反单行要求），而单测用 `columns={120}` 的宽松值永远是绿的（「参数取值把 bug 遮住」） | `src/ui/hint-text.ts` + `src/ui/HintBar.tsx` + `tests/ui/hint-text.test.ts` + `tests/ui/hint-bar.test.tsx` |
| D77 | **`awaiting` 阶段：等待期是「可交互、可提示」的时刻，不是锁死期**（v5.0 T13 / ADR-045）：`HintPhase` 新增 `awaiting`（判据 = `phase==='streaming' && streamed==='' && 无工具在跑`，**纯已有状态的组合，不引入计时器**）；提示判定**不看 phase**（信号源 = 用户已产生输入 + 规则文件存在性）；渲染门禁 `isHintVisiblePhase` 只放行 `idle` / `awaiting`；输入框 `inputActive = idle \|\| awaiting`；`/hints` 提到 `busy` 守卫**之前**处理；等待期提交的普通需求不排队但**必给可见回执** | ① 假 Key / 断网时 `runLoop` 挂着、`phase` 恒为 `streaming`，若两者都绑 `idle` → 提示永不出现 **且** `/hints off` 敲不进去（提示看得见却关不掉，只能 Ctrl+C 杀会话）——**入口不能小于出口**；② 不做超时猜测（避免阈值调参 + 慢网被误判为故障，承接 D74「只认确定性事实」）；③ 输入框可用却不给回执 = 假按钮（v4.0 客户投诉 F 选项同型）；④ 真流式输出期间仍禁用输入、不渲染提示，②不放松 | `src/ui/App.tsx` + `src/ui/hint-text.ts` + `tests/ui/hint-app.test.tsx` |
| D78 | **`--help` 首屏给动词不给命令清单；顺序表优先、查不到即不渲染**（v5.0 T14 / ADR-046）：`src/cli/index.ts` 的 `renderGroupedHelp` 是**唯一渲染出口**，四段固定顺序（快速开始 3 步 → 常用命令 → 交互斜杠 → 高级折叠一行），实测 33 行（预算 ≤ 40，防 v4.0「输出淹没」复发）；`COMMON_COMMAND_ORDER` 是**顺序表不是文案表**——命令名与描述一律从 `program.commands` 现取，改名/删除/改描述时首屏自动跟随（不存在第二份手写文案）；`findCommand` **查不到即不渲染**，把 D75「禁止空头支票」从人工核对升级为代码保证；`program.configureHelp({ visibleCommands })` 默认隐藏 commander 平铺清单、`--all` 时显示完整 21 条（`visibleCommands` 读 `process.argv`）：`--help` 被解析即打印退出，同批 `--all` 此刻可能尚未进 `opts`；**M4 落地进度**——`check`（T15）/ `fix`（T16）/ `commit`（T17）已注册并逐个插入 `COMMON_COMMAND_ORDER`（首屏随顺序表自动跟随，无需改文案），`review`（T18）未注册故首屏不出现 | `src/cli/index.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/help.test.ts`（**拿 `--help --all` 的 `Commands:` 段解析出注册表反查首屏**，非拿首屏自证首屏；含 M4 四动词双向不变量） |
| D79 | **工具循环轮数上限三层优先级只在唯一一处合并；非法值如实告知、绝不静默改值**（v5.0 架构修正）：优先级 = CLI `-t/--max-turns` > `config.maxTurns` > `MAX_LOOP_TURNS`（50），**唯一实现点**是 `resolveConfig()` → `ResolvedConfig.maxTurns`（chat / run / plan / App 只读该字段，不得各自再读 `config.maxTurns`——同一优先级被各入口实现成好几套，是 `approvalInsight` 已踩过的坑）。校验只有一份：`cli/common.ts` 的 `parseMaxTurnsOption`（纯函数无 I/O，`/^\+?\d+$/` 只认十进制——`1e3`=1000、`0x10`=16 这类 `Number()` 宽松解析会让用户拿到的上限和他写的不是一回事）；`0` / 负数 / 小数 / 非数字 / > `MAX_TURNS_CAP`（500）**一律非法**，处理方式是「**提示后继续跑（走下一层）**」而非中断命令（同 `reflect --limit` 口径：一次手滑不该让整条长任务跑不起来），且**绝不静默夹到 500**（写 3000 实跑 500 = 对用户的花费说假话）。达到上限的提示走 `errors.loopMaxTurnsTemplate` + `fmt({ turns })`，**报的是本次真实生效值**而不是默认值（`loopMaxTurns` 保留为「不掌握生效上限」的旧入口）；i18n 里帮助与报错的范围/默认值全部用常量拼（`MAX_TURNS_CAP` / `MAX_LOOP_TURNS`），改常量文案自动跟随 | `src/loop/loop.ts` + `src/store/config.ts` + `src/cli/common.ts` + `src/cli/{index,chat,run,plan}.ts(x)` + `src/ui/App.tsx` + `src/i18n/{zh,en}.ts` + `tests/cli/common.test.ts` + `tests/i18n/zh.test.ts` |
| D80 | **提交动作只做「本地、可审批、可断言」这三件事**（v5.0 T17 / 决策 D3-B）：`cli/commit.ts` 的 git 能力收在一份**可断言的子命令白名单** `ALLOWED_GIT_SUBCOMMANDS`（`rev-parse` / `symbolic-ref` / `status` / `ls-files` / `diff` / `add` / `commit`——全部本地、无一能影响远程或改写历史）；message 通过 **stdin** 传给 `git commit -F -`（spawn 不经 shell，引号/换行/`$` 不被解释，且**不落临时文件**，省掉一份清理义务）；`--yes` **只跳过 message 审批、绝不跳过体检**，且**不代答**「暂存区空是否自动 `add -A`」（暂存范围是「提交什么」的决定，CI 里一次误跑会把敏感文件卷进提交）；「暂存区空」的判定看 **`add -A` 之后真实的 `diff --staged`** 而不是退出码（`.gitignore` 吞掉全部改动时 `git add` 仍返回 0，此时必须停手不空提交）；detached HEAD **警告后允许**（用户可能就想试一版），合并冲突**拒绝**（否则会把冲突标记一起提交进去）；「git 未安装」与「不是仓库」**分开说**（把前者说成后者会让人去 `git init`，白忙一场） | (a) 提交是**不可逆**动作，安全性不能靠「开发者记得别 push」，只能靠**没有那条路径**——白名单 + 测试逐个核对真实调用，比代码评审更耐用；(b) 「体检可跳」= 把 T15 的意义作废，故 `--yes` 语义被切得极窄；(c) 退出码不等于效果（`add` 成功但零暂存），判据必须落在**结果**上，这是 T15「退出码权威 + 只看事实」的同源结论；(d) 用 shell 拼 message 会在 Windows/POSIX 双端引号与换行上分叉，且临时文件是又一处「进程被硬杀就残留」的资源（AGENTS 第 17 条） | `src/cli/commit.ts`（新增）+ `src/core/commit-message.ts`（新增）+ `src/cli/index.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/commit.test.ts` + `tests/core/commit-message.test.ts` |
| D81 | **CLI 动词与 TUI 共用同一个渲染器；「报告块逐行等于」是发布门**（v5.0 T18 / ADR-047）：`src/cli/review.ts` 只做三件事——① 范围提示（CLI 专属）② 调 `ReviewerEngine.formatReport` 输出**与 TUI `/review` 完全相同的报告块** ③ 9 维分级概览（A/B/C + 每维 ≤`MAX_EVIDENCE_PER_DIMENSION`(3) 条 `文件:行号` 证据）+ 退出码结论；`runReviewCommand` 的引擎/渲染/修复/交互**全部可注入**（`ReviewEngineLike`），本文件**零维度提示词、零问题解析、零第二套渲染器**（源码护栏断言 `formatReport`/`autoFix` 在、`createReviewAgents`/`parseReviewOutput`/`runAutoFix`/`dedupAndSort` 不在）；默认范围 = **git 改动文件三路合并**（工作区 `diff --name-only` + 暂存 `--staged` + 未跟踪 `ls-files --others`，去重后排除 `node_modules`/`dist`、跳过已删除、上限 `MAX_REVIEW_FILES`(30) 并明示截断）；退出码 `0 = 无 A 级`、`1 = 有 A 级或判不了`（非仓库 / 没装 git / 缺 Key 都不冒充通过）；`--fix` 只碰 `categorizeIssue === 'A'`（可自动修且能定位），写盘必审批、非 TTY 一个字节不写 | (a) 两套渲染器必然漂移（CLI 说 7 个问题、TUI 说 9 个），用户无法判断哪个算数——同一份 `ReviewReport` 只能有**一个出口**；(b) **两个「A」撞车**（严重程度 A 决定退出码 / 修复批次 A 决定修什么）必须用完整措辞区分，否则 `--fix` 会被理解成「修掉所有严重问题」；(c) 「判不了」不能算通过（承接 T15「退出码权威、解析只做归因」）；(d) 范围必须含**暂存区**——已 add 的改动正是要提交的那批，漏掉它等于审了个空 | `src/cli/review.ts`（新增）+ `src/cli/index.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/review.test.ts` |
| D82 | **动词一致性护栏是测试，不是文档口号；每条红线都配负面样本**（v5.0 T19 / ADR-047）：`tests/cli/verbs-guard.test.ts` 用纯函数 `findVerbViolations` 扫 `src/cli/**`（真实源码与合成负样本走**同一条判定**，所以「护栏有牙」可被直接证明）——① **不越权（D3-B）**：危险子命令（push/pull/fetch/rebase/merge/reset/checkout/switch/cherry-pick/revert/stash/remote/tag/clean/filter-branch）与危险开关（`--no-verify`/`--force-with-lease`/`--force`）一律违规；`--force` **唯一豁免**是 `init` 的文件覆盖开关（判定片段写死 + 「最近 `.command(` 归属必须是 `init`」双重断言，新增一个强制参数立刻红）；三种写法都扫：命令字符串 / `git([…])`、`listGit([…])` 参数数组 / `spawn('git',[…])`、`execFile('git',[…])` 绕过注入点的直连形态 ② **不重复（G6）**：`commit.ts` 必须 `from './check'` 且缺省实参是 `runCheck({ cwd: dir })`、消费 `formatCheckReport`；四个动词禁 `execSync` / `npm run verify`；`function parseVerify*` 全项目**只有** `agents/qa.ts` 与 `loop/self-heal/classifier.ts`、`src/cli` **零处** ③ **反向验证**：9 条故意违规样本必须被抓、8 条无害样本（数组 `push` / `fs.rm { force: true }` / 只读 git 调用 / 注释里提 git push）必须不误报 | (a) M4 的价值全在「薄包装 + 不越权」两条，而它们腐化的方式**极其安静**（顺手 `execSync('npm run verify')`、顺手加个 `--force`），文档拦不住，断言才拦得住；(b) **永远绿的护栏等于没有护栏**——没有负面样本的护栏无法证明自己会失败；(c) 判定前**先剥注释**，否则 JSDoc 里写「**不**推送」会被当成罪证（真实误报源）；(d) `spawn('git',['fetch'])` 漏扫与 `--force` 同行判定两处缺口，是「先写护栏、再自证」时暴露的（见 09-踩坑记录/2026-10-28-护栏测试自查暴露两处漏扫.md） | `tests/cli/verbs-guard.test.ts`（新增）+ `src/cli/index.ts`（`COMMON_COMMAND_ORDER`）+ `tests/cli/help.test.ts`（首屏真实进程断言） |
| D83 | **功能冻结：冻结的是「功能增量」，不是 bug 修复/文档/测试；三层清单 + 机械判定**（v5.0 T20 / ADR-048 / 决策 D5-B）：`docs/FEATURE_FREEZE.md` 写死三层——**冻结（停扩）** = 插件市场（`src/plugin/`、`src/market/`）+ Agent 市场（`src/agents/`）+ `team --parallel`；**只修不扩** = LSP（`src/lsp/`，不加新协议方法）；**活跃** = M2 审批 / M3 提示 / M4 动词 / M5 度量。**判据必须可机械执行**（命令数 / `src/` 新增一级功能目录 / 冻结层文件数），否则冻结只是口号；冻结层命令在 `--help` 标注「维护模式」；**测试策略：既有用例全保留，只允许删「冻结功能的深层边界用例」，边缘路径一个不动**（v4.1.1 两次事故都出在边缘路径） | 版本收敛必须有可判定边界：只写「不做什么」而没有判定方法，下个版本一定会长回来；「砍测试换速度」是负收益（用例是资产，跑一遍几十秒）；冻结层标注进 `--help` 让用户与贡献者在**入口处**就看到状态，而不是去翻文档 | `docs/FEATURE_FREEZE.md`（新增）+ `src/i18n/{zh,en}.ts`（`--help` 维护模式标注）+ `docs/02-架构设计/ARCHITECTURE.md`（全景图 + 目录树 + 冻结说明） |
| D84 | **本地体验指标：默认关、零上传、不记内容；开关在解析层统一判定**（v5.0 T21 / ADR-049 / 决策 D4-B）：`core/metrics-store.ts`（JSONL + `O_APPEND` 单次追加 + 轮转 + 读取端宽容跳过损坏行）与 `core/reflection-store.ts` 同范式；事件只有 `approval` / `suggestion` / `check` / `verb` 四类**结构化数字**（耗时、决策、计数、动词名），**不含路径 / 代码片段 / 提示词**；`config.metrics` 缺省 `off`（不开连文件都不创建），双轨开关 `config set metrics on\|off` + `CONCERTOAI_METRICS`（非法值 fail-closed）；`appendMetric` 全 `try/catch` 永不抛错，调用方 fire-and-forget | 没有指标，「体验变好」既无法证明也无法复盘；但指标一旦默认开会变成隐私风险与信任负担——所以 opt-in + 只存数字 + 可清空；开关必须在 `resolveConfig` 一处合并，否则环境变量与配置两套优先级（T11 教训），写盘失败绝不能拖累 `check` / 审批主流程 | `src/core/metrics-store.ts` + `src/cli/metrics.ts` + `src/cli/doctor.ts`（`--metrics`）+ `src/cli/slash/metrics.ts` + `src/store/config.ts` + `tests/core/metrics-store.test.ts` |
| D85 | **对外定位重写：把安全约束翻译成产品价值；`--help` 必须跟随 locale**（v5.0 T22 / ADR-050 / 决策 D6-5.0.0）：对外统一为「**ConcertoAI —— 敢让你用来改生产代码的个人超级 CLI**」，首屏 = 一句话定位 + 3 个真实场景（`init` 双文件 / 高风险审批 / `check`+`commit`）+ 30 秒上手，替掉功能清单长表与平台叙事；`package.json` description 与 `--help` 首段（zh/en）同句；**顺带修存量缺陷**——`--help` 原先完全不跟随 locale（`setLocale` 只在各命令 action 内调用，而 help 由 commander 在解析阶段打印退出），入口在 `new Command()` 前按 `LUMEN_LOCALE > LANG` 定一次语言 | 用户最在意的不是「有审批机制」，而是「敢不敢拿它改生产代码」——把 L3 约束转译成 L7 价值，比罗列能力名更能降低心理门槛；「文案改了但英文用户看不到」属可达性缺陷（`en.ts` 的 `cli.description` 没有任何路径能渲染），修它顺带补上 3 条 locale 护栏 | `README.md` + `package.json`（description）+ `src/i18n/{zh,en}.ts`（`cli.description`）+ `src/cli/index.ts`（locale 定一次）+ `tests/cli/help.test.ts`（3 条 locale 护栏） |
| D86 | **成本计量单点化：`usage` 在 `DeepSeekClient` 捕获并就地计价，熔断判据由「余额差」改为「本地累加成本」，且不可度量即 fail-closed**（v5.0 K15）：`model/usage-tally.ts` 的 `UsageTally` 是**唯一**累加器（`DeepSeekClient` 持有，覆盖 loop / reviewer autofix / core commit-message / loop self-heal 四条花钱链路——它们共用同一 client 实例，单点捕获就不需要每条链各自透传）；`add(sample, modelId, at)` 用**本次请求的模型与时刻**计价（复用 T7 `costFor`，不新增价格表，跨高峰/空闲档不串价）；`UsageTotals.measured` 把「花了 0」与「量不到」分开（量不到时三个动词说「未统计」，**绝不打印假 ¥0**），未知模型 `priced:false` 只当下限；`cli/usage-line.ts` 是三个花钱动词唯一的回执渲染入口；`scripts/lib/cost-gate.mjs` 把闸门抽成纯函数，判据 = CLI 自报的「本次消耗」行，**读不到 → stop**（不可度量不许继续花钱） | 旧口径「跑前余额 − 跑后余额」被自身击穿：余额只有 2 位小数 + 结算延迟，实测花 **¥0.1183** 时即时差只有 **¥0.02**（10 分钟后才追到 ¥0.09），早前 `--only=7` 真花 ¥2.11 更是打印「差 0」——「单场景超 ¥1 立刻停」在真正超支时**一次都没响**（纪律级失效，且不报错）。换成响应 `usage` × 单价后，读数不依赖结算窗口、精度到 6 位小数；闸门纯函数化让「闸门有没有牙」变成 `npm test` 每次都能复现的断言（含注入阈值正反自证），不花一分钱 | `src/model/usage-tally.ts`（新增）+ `src/model/client.ts` + `src/cli/usage-line.ts`（新增）+ `src/cli/{review,commit,fix}.ts` + `src/i18n/{zh,en}.ts` + `src/index.ts` + `scripts/lib/cost-gate.mjs`（新增）+ `scripts/{real-key-t233,t233-scenarios-67}.mjs` + `tests/model/{usage-tally,client}.test.ts` + `tests/cli/{usage-line,review,commit,fix}.test.ts` + `tests/scripts/cost-gate.test.ts` |
| D87 | **端点是「用户配置的事实」，不是「程序的默认值」：端点/模型/Key 只有一个解析入口，缺省兜底必须被断言穿透，成本口径随端点走**（v5.0 K14）：`cli/provider-runtime.ts` 的 `resolveVerbRuntime()` / `resolveVerbClient()` 是 `review` / `commit` / `fix` **三个花钱动词唯一的客户端构造入口**（复用既有 `resolveRuntimeProvider`，不写第二套优先级）；CLI 入口**只解析一次**并把 `runtime` 向下传（`loadConfig` 有副作用，读两次＝提示打两遍）；**只有 `deepseek` 走 `resolveModel()` 模型表校验**（`gpt-4o-mini` / `llama3` 不在 `MODEL_PROFILES` 里，走校验会被「未知模型」挡死）；`needsVerbApiKey()` 把入口的「缺 Key 引导」收窄到 `deepseek`（拿 DeepSeek 的引导去教 openai / 网关用户＝同一个病：把「我们默认的」当成「你配的」）；`isOfficialDeepSeekEndpoint()` 让成本回执在非官方端点下追加「按公开价估算，非账单」 | 病根：三个动词各自 `new DeepSeekClient({ apiKey })`，**不传 `baseUrl`**，而 `DeepSeekClient` 在 `baseUrl` 缺失时落回官方端点——「配置没生效」被缺省值伪装成「一切正常」：不报错、不崩、编译过、单测全绿，唯一证据在账单上。这是「同一事实多处各解析一次」（2026-10-29 踩坑 / K10）的第三次复发，这次的后果是**真花钱 + 假账单**（K15 的回执按模型 ID 乘 DeepSeek 价，端点是本地 Ollama 时真实成本 0 却报「≈¥0.06」）。三条修法纪律：① 端点解析单点化，动词源码里禁止再出现 `new DeepSeekClient`（`verbs-guard` 护栏四）；② 凡「缺失即取默认」的配置项，必须有断言证明**配置真被读到**（`runtime.baseUrl` + 假 fetch 收到 URL 双重断言）；③ 否定式护栏必须配反向样本（喂旧写法必须判违规），否则它会「永远绿」 | `src/cli/provider-runtime.ts` + `src/cli/{review,commit,fix,index,usage-line}.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/provider-runtime.test.ts`（新增）+ `tests/fixtures/provider-endpoint.ts`（新增）+ `tests/cli/{review,commit,fix,usage-line,verbs-guard}.test.ts` |
| D88 | **网络层失败必须先归一成「可归因的事实」，再由唯一渲染点决定「打不打堆栈」；入口 action 一律兜底**（v5.0 K17）：`model/client.ts` 的 `EndpointUnreachableError`（带 `url` / `baseUrl` / `detail`）+ `normalizeFetchError()` 是**网络层异常唯一的归一点**（`streamChat` 两处：首字节前失败、流中中断），`isNetworkFailure()` 三层判据（`cause` 链错误码 / 整条链的 message 特征 / 已是归一类型）**刻意不收裸 `TypeError`**；`cli/fatal-report.ts` 的 `describeFatalError()` 是**唯一措辞点**——可归因的外部失败（端点不可达 / 超时）→ 一句话 + 下一步、**不打堆栈也不提 crash.log**，其余（含 `ApiError`）→ 消息 + 堆栈 + crash.log；`safeAction` 只负责写 stderr 与退出码，前缀 `errors.commandFailed` 也走 i18n；`run` / `plan` 补包 `safeAction`（此前只有 5 处包了） |
| 同类病根：`fetch` 在 Node 里把所有网络层失败统一报成 `TypeError('fetch failed')`，真实原因藏在 `cause` 链——客户端原样上抛，上层拿不到任何可归因信息，于是「端点配错」被 crash-handler 渲染成「程序崩了 + undici 堆栈」（K17 实测：stdout 一个字都没有，只有 `未处理的 Promise 拒绝`）。三条纪律：① **归一不许靠类型猜**，要看 `cause` 链（判据错一次就会把真失败漏成「未知异常」——本轮第一版只认 `cause.code`，而 `127.0.0.1:9` 走的是 fetch 规范禁用端口的 `bad port` 分支、没有 code）；② **措辞与事实分离**：模型层只带事实字段，人话在 CLI 层按 locale 渲染；③ **别把未知异常也说成「你的配置问题」**——那会让用户白折腾配置并掩盖真缺陷，两个方向都要有断言（该归一的、不该归一的） |
| `src/model/client.ts` + `src/cli/fatal-report.ts`（新增）+ `src/cli/index.ts` + `src/i18n/{zh,en}.ts` + `tests/model/client-network-error.test.ts`（新增）+ `tests/cli/fatal-report.test.ts`（新增）+ `tests/e2e/endpoint-unreachable.test.ts`（新增） |

| D89 | **用户可见文案一律归 i18n 单一来源：价格层只谈「事实」，不谈「怎么说」**（v5.0 K18）：`tierLabel(tier)` 的**唯一实现**在 `i18n/index.ts`（读 `t().tierLabel.{peak,offpeak}`），`model/models.ts` 保持**零 i18n 依赖**（仅 `i18n` 侧 `import type { PriceTier }` 单向类型引用，编译期擦除、无运行时环）；4 个渲染点（`balance` / `/model` 状态 / `auto` 引导 / `StatusBar`）统一从 i18n 取，不写第二份 | 同病：**文案住在非呈现层**，于是「模板已切语言、唯独那个词不切」——不报错、单测还可能全绿（旧用例断言的正是那句写死的中文）。判据一句话：这个字符串是**给用户看的**还是**层内事实**？前者必须进字典，且断言要**双向**（zh 侧有 CJK + en 侧零 CJK，同用例内先自证 zh 侧真输出中文，否则空字符串也满足「无 CJK」） | `src/i18n/index.ts` + `src/i18n/{zh,en}.ts`（新增 `tierLabel` 段）+ `src/model/models.ts`（删实现）+ `src/cli/balance.ts` / `src/cli/slash/model.ts` / `src/model/auto.ts` / `src/ui/StatusBar.tsx`（改 import）+ `tests/i18n/tier-label.test.ts` |

| D90 | **CLI 参数解析错误也是「给用户看的文案」：commander 的英文原文一律不直接落地，归因与措辞收在 `cli-errors.ts` 单点；识别不了的 code 就回落原文（不吞事实）；`-V/-h` 说明随 locale**（v5.0 C1 + C2）：`src/cli/cli-errors.ts` 的 `renderCliError()` 是**唯一**渲染出口，`configureOutput` / `exitOverride` 只在 `src/cli/index.ts` 挂一次；判定顺序 = 先按 `err.code` 分类（未知命令 / 未知选项 / 参数过多 / 缺参数 / 选项冲突…），分类不了就原样透出 commander 的 message；`suggestSimilar()` **自己算** Damerau 距离（不复用 commander 内部实现），阈值「距离 ≤2 且相似度 >0.5」经真机校准（乱猜比不猜更坏）；`-V/-h` 两行说明入字典 `t().cli.{versionOption,helpOption}`，且 `.version()` / `.helpOption()` **必须在注册子命令之前**调用（`copyInheritedSettings` 只在建子命令时拷贝一次，挪到末尾子命令就不跟随；护栏用例断言 `plugin --help` 也是中文） | 同病根：**「工具默认文案」被当成了公共文案**——commander 的 `error: too many arguments. Expected 0 arguments but got 1: bogus-xyz.` 既不是中文，还把「命令名不存在」说成「参数太多」（归因反了），而这是新用户最高频的失败路径；同类病在 help 里表现为「模板中文、两个选项说明夹英文」。判据一句话：**这句话会出现在用户屏幕上吗？**答是就必须过字典（D89 同源）。附带一条测试纪律：**只有正例的测试对「距离恒 0」毫无牙**——`docter → doctor` 在漏 `+1` 的实现下照样通过，因此必须有**否定面**用例（乱敲词不得匹配任何真实命令）+ 变异探针自证（去掉 `+1` 必红） | `src/cli/cli-errors.ts`（新增）+ `src/cli/index.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/cli-errors.test.ts` + `tests/cli/commander-errors.test.ts`（新增）+ `tests/cli/help.test.ts` |
| D91 | **「先说什么」也是行为：前置判定（缺 Key / 前置条件）一律收在命令实现内、按「用户此刻真正的问题」排序；渲染的「空态/未完成态」必须三态分明；错误详情只留**有排查价值的那一句****（v5.0 C3 + C4 + C5）：① **顺序**——`review` 入口不再抢先判 Key（`getApiKey()` 缺 Key 会打印引导并 `exit 1`），判定顺序收敛到 `runReviewCommand` 一处：**范围（不是仓库 / 没有改动）→ Key**；入口只解析并下传 `runtime`（K14 单点化同源），源码护栏断言「review 注册块里出现 `getApiKey` 即红」，并用 `fix` 块作正例对照防护栏空转；② **三态**——`formatReport` 的「📊 汇总」按「有问题 → 出表 / 0 问题且审完 → `summaryEmpty` / 0 问题但没审完 → `summaryEmptyIncomplete`」三支渲染，**中间态不许写「9 维均无问题」**（那会把 K16 修好的「没看 ≠ 干净」改回假绿）；③ **压缩**——`extractJsonErrorSummary()` 是响应体 JSON 的唯一提炼点（只认「JSON 对象 + message 是字符串」，留 `message` + `request_id`），`condense()` **先压再截断**（`CONDENSE_LIMIT`=160），提炼失败**返回 `undefined` 由调用方回落原文**（绝不返回空串） | (a) 前置判定的**顺序就是用户体验**：「没用」（没东西可审）和「没配」（缺 Key）是两个问题，先说后者会让用户配完 Key 回来发现还是不能用——文案全对、顺序错，等于白跑一趟；而这类错**不报错、不崩、单测全绿**（旧用例只断言「缺 Key 时说 Key」，没有任何用例断言「非仓库时**不**说 Key」），只能靠「正例 + 否定面 + 顺序三项齐全」的用例盯住；(b) 空态是渲染的一种正常结果，**「只有表头」与「渲染坏了」在屏幕上无法区分**——凡「没有内容」的分支都必须显式表态，且要区分「真的没有」与「没看到」（K16 同源）；(c) 错误详情的目标是**让用户决定下一步**，`type`/`param`/`code` 对用户零价值却会吃掉 160 字预算，所以「先压 JSON 再截断」的顺序不可反；提炼失败宁可给原文，因为「解析失败」比「长十倍」更糟——**压缩的子类必须 fail-open，不能 fail-closed** | `src/cli/index.ts` + `src/cli/review.ts` + `src/reviewer/engine.ts` + `src/reviewer/dimensions.ts` + `src/reviewer/index.ts` + `src/i18n/{zh,en}.ts` + `tests/cli/review.test.ts` + `tests/reviewer/engine.test.ts` + **`tests/e2e/missing-key.test.ts`**（入口级：单测测不到「入口抢先判 Key」，必须真进程 + 换 cwd） |
| D92 | **依赖安全靠「版本底线护栏」而非「审计结论快照」：已知漏洞的最低已修复版本必须钉进仓库；传递依赖用 `overrides` 而非等上游升级；文档里关于「打包/分发」的陈述必须先探针实测再落笔**（v5.0 C6）：① **护栏**——`tests/cli/dependency-audit.test.ts` 把 zod 4.6.6 / vitest 4.1.12 / vite 8.2.4 / nanoid 3.3.18 / source-map-js 1.2.2 写成常量，**声明（`dependencies`/`devDependencies`）、`overrides`、`node_modules` 实装三处都查**，任何人降级 ⇒ `npm run verify` 立即红；② **传递依赖**——`vite` 的受影响范围 `>=8.2.0 <=8.2.3` 由 vitest 的宽松 peer `^6||^7||^8` 解析而来，**升 vitest 不会自动踩到 8.2.4**（实测升完仍剩 3 high），必须 `overrides` 显式钉；③ **文档纪律**——`THIRD_PARTY_NOTICES` 原写「运行时依赖会被打包进 `dist/`」，探针（临时改名 `node_modules/zod`）证明产物是 **external `import`**，据此两个相反结论都「有据」；分发方式的陈述属**可验证事实**，写之前必须实测 | (a) `npm audit` 只反映**当下 advisories 快照**：它对「现在有漏洞」有牙，对「以后有人写回旧版本」完全无牙，而后者才是回归的真实入口（与 AGENTS「度量类必须有否定面用例」同源——只报结论、不设底线的检查会在失效时安静通过）；(b) 传递依赖的修复权不在我们手里，**等上游发版 = 把安全问题外包给别人的发布节奏**，`overrides` 是我们唯一能自己按下的开关，且它有代价（可能装到上游未测过的组合），所以必须配全量 verify + 换环境复验；(c) 最危险的一类文档错误是「**前提假、结论合理**」：因为「会被打包」听起来合理，所以「漏洞随包到达用户」也显得合理，一整轮结论都建在假前提上却无人复核——判据一句话：**这句陈述能不能用一条命令证伪？能，就先跑那条命令** | `package.json`（`zod`/`vitest` 升级 + `overrides` 三条）+ `package-lock.json` + `tests/cli/dependency-audit.test.ts`（新增）+ `tests/cli/third-party-notices.test.ts`（+1 条：否定面 + dist 实测双查，含探针通电）+ `scripts/gen-third-party-notices.mjs` + `THIRD_PARTY_NOTICES.md` + `LICENSES/zod-4.6.7.txt`（`zod-4.4.3.txt` 移除）+ `README.md` |
| D93 | **「低风险自动放行」放行的是「未命中已知风险规则」，不是「安全」：判据必须同时满足 `degraded === false && level === 'low'`，且只对 `edit` 生效；shell 永不纳入，走 allowlist**（v5.1 T1.1–T1.4）：① **唯一实现处** `src/core/auto-approve.ts` 的纯函数 `decideAutoLow`，判定顺序 = 未启用 → 非 edit → 无分析结果 → **degraded** → high/medium → low → 末尾 `default ⇒ ask`（将来新增等级默认拒绝）；任何异常/解析失败一律 `ask`（fail-closed）；② **命门**：降级路径（非 TTY / CI / `config.approvalInsight=plain` / 超大 diff）产出的 `level` 恰好也是 `low`，与真实低风险**同名同形不可比**，唯一能区分的是 `insight.degraded`，故 `degraded !== false ⇒ ask`；③ **源码护栏** `scripts/check-auto-low-guard.mjs` 剥注释后断言「degraded 判断与 `level === 'low'` 判断都在，且 degraded 在放行分支之前」（只认 `return { action: 'allow'` 分支形态，不认类型声明里出现过的同名 token）；④ **文案纪律**：帮助与留痕只说「未命中已知风险规则」，**不许出现「安全」二字**（有用例钉住）；⑤ **开关状态是会话级记录而非配置**（T1.4）：`instruction-state update --set-flag autoLow=on\|off` 写进 `.git/` 下的状态记录，白名单键 + 只写不读，**不进 config** | (a) **「零命中」是否定证据**：15 类规则没认出问题，只说明这套规则没覆盖到，不说明改动无害；把否定证据说成「安全」，用户就会把 y 键当免责按钮，而真正危险的那次恰好在规则之外；(b) **降级与低风险必须区分**：两者 `level` 都是 `low`，若不看 `degraded` 就放行，等于实现「分析越失败越放行」——这是本特性唯一一处会反向的安全逻辑；(c) **shell 不进自动化**：风险规则表是为源码行设计的，命令行的语义覆盖严重不足（`rm -rf` 藏在 `&&` 链尾、变量拼接、`npx --yes` 拉远端包、agent 再启动 agent 的递归风险），对 shell 来说唯一站得住的是显式 allowlist；两条策略混用会变成「既拒绝不了也问不了」；(d) **开关状态进 config 会变成永久默认**：换机器、换项目都跟着走，且事后说不清「那次是谁放开的」；进 `.git/` 记录则「会话级 + 可查」，而「只写不读」保证它不会有否决权（与 ADR-049「指标不得有否决权」同源） | `src/core/auto-approve.ts`（新增）+ `scripts/check-auto-low-guard.mjs`（新增）+ `src/cli/index.ts`（双入口 `addAutoLowOption`）+ `src/cli/chat.tsx` + `src/ui/App.tsx`（`autoLowApprove` 包装 + 步号重置）+ `src/ui/tool-step-label.ts`（新增，步号文案纯函数）+ `scripts/instruction-state.mjs`（`--set-flag`）+ `tests/core/auto-approve.test.ts` + `tests/ui/auto-low-approval.test.tsx` + `tests/cli/auto-low-option.test.ts` + `tests/loop/loop-step-index.test.ts` + `tests/ui/tool-step.test.tsx` + `tests/scripts/instruction-state.test.ts` |

| D94 | **审批结论必须可事后回溯：记在**消息**上（`ChatMessage.approval?`），不写独立会话事件行**（v5.2 N2）：① **落点**——`approval?: 'auto-low'` 只加在 `role === 'tool'` 的消息上，**只记 `'auto-low'`、不记 `'user'`**；结论沿 `autoLowApprove → ApprovalRequest.autoLow → ToolResult.approval → loop 条件展开盖戳` 传递；② **查询入口**——`/approvals` 纯函数汇总（`src/cli/slash/approvals.ts`），读 `messages` 而非重读磁盘（避免两条真相路径），零记录时给明确文案；③ **不泄漏**——`toApiMessages` 是**白名单投影**（只取 role/content/toolCallId/toolCalls），`approval` 不可能进 API；有**行为 + 源码双护栏**钉住（禁止改成 `{ ...m }` 展开）；④ **兼容**——字段 optional + 纯增量，旧 JSONL 读回零迁移、零报错 | (a) **记在消息上而不是事件行**：`SessionStore.read()` 把 JSONL **每一行原样**当 `ChatMessage`（不校验 `role`），写一条 `{ type: 'auto-approval' }` 会变成 `{ role: undefined }` 混进 messages，而 messages 正是 `toApiMessages` 的输入 ⇒ 直接污染 API 请求；事件方案还要改读取端过滤 + 所有消费方，「两条真相路径」的长期复杂度换不来任何收益；(b) **只记 auto-low 不记 user**：记 user 会让默认路径每条 tool 消息多一个字段，现有精确形状用例大面积红；而 N2 要回答的恰是「**是不是自动放的**」——缺省即可回答。代价是缺省有轻微歧义（也涵盖「该工具无需审批」），已知并写进字段注释；(c) **必须条件展开**：`approval: result.approval` 会给每条 tool 消息写入**值为 undefined 的键**，`JSON.stringify` 丢掉它（落盘看不出差异）但内存里 `hasOwnProperty` 为 true ⇒ 否定面用例失真，故一律 `...(cond ? {k:v} : {})`；(d) **盖章在 loop 层**：工具在 `run()` 内部不知道自己被哪个 `call.id` 调起，而 loop 的 `executeGroup` 手里正握着 `call` —— 给 `ApprovalRequest` 加 toolCallId 要穿透三层，白增风险 | `src/loop/types.ts`（`ChatMessage.approval?`）+ `src/tools/registry.ts`（`ApprovalRequest.autoLow?` / `ToolResult.approval?`）+ `src/ui/App.tsx`（`autoLowApprove` 写 `request.autoLow = true`）+ `src/tools/edit.ts` + `src/tools/shell.ts` + `src/loop/loop.ts`（条件展开盖戳）+ `src/cli/slash/approvals.ts`（新增）+ `src/i18n/zh.ts`/`en.ts` + `src/cli/index.ts`（`SLASH_COMMAND_ENTRIES`）+ `tests/loop/approval-stamp.test.ts` + `tests/cli/slash-approvals.test.ts` + `tests/ui/auto-low-approval.test.tsx`（+5 端到端） |
| D95 | **「配置不存在」与「配置是 v3 待迁移」是两个事实，不许合并成一个 bool**（v5.2 N1）：`MigrationIntegrity` 增 `configExists`，`migrated` 语义**保持不变**（「现在是 v4 形状」）；`doctor` 的迁移完整性分支按**存在性优先**输出三种状态（无配置 / v3 待迁移 / v4），无配置时**不打印任何备份相关行** | (a) 旧实现的真实症状是**同屏自我打脸**：「配置仍为 v3 格式，启动时将自动迁移」+「config 一开始就是 v4 格式」——两句都出现在新用户第一天的屏幕上，而真相是**根本没有配置文件**；(b) 根因是把「`readFile` 抛错」压成一个 bool：抛错的成因不止「不存在」（还有 JSON 坏、权限不足），靠 `catch` 推断存在性必然误读；(c) 与 2026-11-11 假 HOME 那条踩坑同源：都是把「不是 v4」直接等同于「是 v3」。判据一句话：**一个 bool 只能回答一个问题，语义有三个就拆三个** | `src/store/migration.ts`（`configExists`）+ `src/cli/doctor.ts`（三分支）+ `src/i18n/zh.ts`/`en.ts`（`migrationNoConfig`）+ `tests/cli/doctor.test.ts`（+2 条，含「无 config 时不得出现『配置仍为 v3 格式』」否定面） |
| D95 补 | **同一屏里的「备份行」必须与本状态的结论一致**（v5.2 N1 补完，2026-11-13 手工验收发现）：`v3 待迁移` 分支**不得**复用 `migrationBackupNotNeeded`（那句写的是「config 一开始就是 v4 格式」），改用新增的 `migrationBackupPlanned` 并带上真实路径 `<configPath>.v3.bak` | (a) 三种状态里只修了「无配置」一支，v3 分支的第二行仍与第一行互相否认——**修自相矛盾类缺陷，判据是整段自洽，不是被点名那句改了**；(b) 依据是代码事实而非措辞偏好：`migrateV3ToV4` 写盘前一定先 `copyFile` 到 `config.v3.bak`，备份失败即 fail-closed 不迁移 ⇒ 「会备份到哪」是真相，「不需要备份」是假话；(c) 该缺陷早于 N1 存在（v5.0 K1 写 `migrationBackupNotNeeded` 时是为 v4 分支，后来被顺手复制到 v3 分支）；单测当时是纯正例（`toContain('配置仍为 v3 格式')`）+ 零否定面，故双环境 verify 全绿也漏 | `src/cli/doctor.ts`（v3 分支换 key）+ `src/i18n/zh.ts`/`en.ts`（`migrationBackupPlanned`）+ `tests/cli/doctor.test.ts`（+1 条双向：正例给 `.v3.bak` 路径 / 否定面不得含「无需备份」「一开始就是 v4 格式」）；变异探针 M7 使之精确变红 |
| D96 | **`chat -r` 读不到会话时，三种失败必须说三种人话；堆栈只进 `crash.log`**（v5.2 边缘路径修复）：新增纯函数层 `src/cli/resume-error.ts`（`classifyResumeError` → `invalid-id`/`not-found`/`unreadable`；`describeResumeFailure` → 要打印的行），`chat.tsx` 只负责「读 → 打印 → exit 1」 | (a) 实测症状是**退出码对、屏幕上是 Node 堆栈**（`ENOENT … at async SessionStore.read`）——所有既有用例都断言了退出码，所以全绿；(b) 这条路径是 `/approvals` 的**唯一入口**（先 `chat -r` 才能查昨天的自动放行），而 id 形如 `20261113-024243-266` **手抄必错**，命中率不低；新功能会改变老路径的权重，上线前必须按新权重重过它的失败形态；(c) 与 D95 同源：`ENOENT`（记错 id）/ `EACCES`（权限/磁盘）/ 非法输入是**三件不同的事**，一个 bool 或一句文案覆盖必然对其二撒谎；(d) `not-found` 必须附带**最近 5 个真实 id**（用户此刻要的是「正确的那个长什么样」），一条都没有时明说「暂无历史会话」而不是让用户以为记录丢了 | `src/cli/resume-error.ts`（新增）+ `src/cli/chat.tsx`（`readSessionOrExit`）+ `src/store/session.ts`（导出 `isValidSessionId` 作唯一判定源）+ `src/i18n/zh.ts`/`en.ts`（6 个 key）+ `tests/cli/resume-error.test.ts`（+11 条，含否定面「EACCES 不得说成不存在」「不含 `at async`」）；变异探针 M8 使之精确红 2 条 |
| D98 | **CI 容量补跑（macOS）—— 只对「cancelled + `runner_name` 空 + `steps` 空」的 verify job 自动 `rerun-failed-jobs`，上限 2 次，真红永不重跑**（v5.6.3 / CI 候选 #7，用户 2026-12-19 裁决「选 B，要专业的、彻底的」）：真因是 GitHub hosted macOS arm64 资源池（15 次 run 实测 `success 7 / cancelled 8 / failure 0`，annotation `The job was not acquired by Runner of type hosted …` + `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`）。落地：`.github/workflows/macos-rerun.yml`（`workflow_run` / `workflows: ["CI"]` / `types: [completed]` + `if:` 限 `push` → `main` 且 `run_attempt == 1` 的 `failure`）+ `scripts/lib/macos-rerun.mjs`（**判据唯一实现**：`decideRerun` 纯函数 + `driveReruns` 可注入 fetch/sleep/now）+ `scripts/macos-rerun.mjs`（入口：只读/动作靠 `--apply` 签名分开，退出码 0/1/2/3 分档）+ `tests/scripts/macos-rerun.test.ts`（38 条，含 G 组 CLI 离线回放与 F 组 YAML 接线护栏）。**上限按 `run_attempt` 节流**（`reranSoFar = run_attempt - 1`，不自己记账）；**`--watch` 在本 job 内等新 attempt 出结论再判**（不依赖「rerun 后是否再发 `workflow_run`」这个未定行为）；**必须 repo secret `MACOS_RERUN_PAT`**（fine-grained：Actions=Read and write + Metadata=Read）——`workflow_run` 上下文的 `GITHUB_TOKEN` 没有 `actions: write`，缺失/过期 ⇒ job 红（fail-closed）。**不改 macOS 覆盖、不用 `continue-on-error`**（用例 F2 钉死）。为什么能重跑 cancelled（实测 run `50109165017` per-attempt）：attempt 2 里 ubuntu/windows 的 `started_at` 仍是 attempt 1 的时间 ⇒ `rerun-failed-jobs` 只重跑未分配 runner 的 macOS。设置步骤见 [`16-CI容量补跑-macOS.md`](../16-CI容量补跑-macOS.md) |
| D99 | **Ctrl+C 的语义按三层裁决：审批框 = 拒绝（不退出）/ 流式中 = 中断并保留内容 / 空闲 = 退出码 130；生产 `render()` 必须显式 `exitOnCtrlC: false`，否则 `useInput` 永远看不到 `\x03`**（v5.8 M1，闸门 A 全选 A；改码 `58bf613` + 护栏与否定面 `76fc6b1`）：① **根因是「上游先 return」**——`ink/build/components/App.js:151` 遇 `\x03` 且 `exitOnCtrlC: true` 先 `handleExit(); return;` ⇒ `App.tsx` 里审批 / 流式中 / 空闲三处 Ctrl+C 分支在真机上是死代码；而 `ink-testing-library` 硬编码 `exitOnCtrlC: false`（**与生产默认相反**）⇒ 单测绿不能当生产可达；② `chat.tsx` **两处** `render()`（App 与 SessionPicker）加 `{ exitOnCtrlC: false }`，并连带 `PromptInput` 的 `if (key.ctrl) return;` 守卫（否则 Ctrl+C 变成往输入框塞字符 `c`）；③ 空闲 Ctrl+C 改 `process.exit(130)`（`key.escape` 空闲支**未动**，仍 `exit()` 退出码 0）；④ `SessionPicker` 认 `input === 'c' && key.ctrl` ⇒ `onCancel()`；取消路径 `pickSession` 取消改 `resolve(null)` + 一行可读 + `process.exit(0)`（原先 reject 落成未捕获拒绝 + 退出码 1）；⑤ `DeepSeekClient.fetchWithTimeout` 返回 `{ response, release }`，`onAbort` 的摘除挪到整条流读完（原实现拿到响应头即摘 ⇒ 流式半途 Ctrl+C 打断不了 `reader.read()`）；⑥ 可达性由源码护栏 `tests/scripts/chat-ctrl-c-wiring.test.ts`（W1–W4）+ 变异探针 M1–M4 + 真 PTY 三场景读数钉住 | `src/cli/chat.tsx` + `src/ui/{App,PromptInput,SessionPicker}.tsx` + `src/model/client.ts` + `src/i18n/{zh,en}.ts` + `tests/scripts/chat-ctrl-c-wiring.test.ts`（新）+ `tests/ui/{app,prompt-input,session-picker}.test.tsx` + `tests/model/client.test.ts` |
| D97 | **诊断命令永不写盘——只读读取走独立分支，且不得把只读做成全局默认；退场四出口共用一个收尾函数**（v5.3 N1 + N4）：① **只读分支**——`ReadConfigOptions.migrate`（`undefined` / `true` = 今天的行为，**只给诊断路径**传 `false`）；`readConfigFile` 的 `migrate === false` 分支直接返回 `{ schemaVersion: CONFIG_SCHEMA_VERSION, ...parsed }`，与「迁移失败」分支**同形**（不新造第三种形态，否则同一事实会有两处判定）；诊断路径统一走 `loadConfigReadOnly()`，它**额外不装载 `pricingHolidays`**（`configureHolidayCalendar` 改的是**模块级状态**，只堵写盘不堵状态等于只修一半）；`common.ts` / `metrics.ts` 只做参数透传、不新增判断。**入口要数清**：`index.ts` 的 doctor action 与 `doctor.ts` 的 `diagnoseMetrics` **两处都要切**——`--metrics` 的配置读取藏在诊断项内部，只修 action 时「无 Key ⇒ 不写盘」会绿，而 `--metrics` 照样写。② **四出口共用收尾**——正常收尾 / 撞轮数上限 / Ctrl+C 与 Esc（含 TUI 收不到按键时的 `SIGINT` 兜底）/ 崩溃，全部只经 `finalizeSession()`；`App.tsx` / `run.ts` / `crash-handler.ts` 只调它，`writeHandoff(` 在 `src/` 里**只允许**出现在 `handoff.ts`（源码护栏）。③ **落点与消费**——`handoffPath()` = `~/.concertoai/handoffs/<项目名安全化>-<路径 sha256 前 12 位>/handoff.md`，**不写用户工程目录**（因此天然不进 `git status`，无需 `.git/info/exclude`）；消费端 `readHandoff` / `consumeHandoff` 三段判定：无文件 ⇒ **一句话都不打印**（「未找到交接单」是噪音）；同项目且 < 24h ⇒ 打印一行「上次交接：<短标签>」并把内容注入上下文（上限 4000 字符）；异项目 / ≥ 24h ⇒ 明说「已忽略」且**不注入**（否定面）。 | (a) 旧行为的真实症状是**同一条命令、同一台机器，配置改不改取决于有没有配 Key**：缺 Key 时 `doctor` 经 `loadConfig` 顺带把 v3 迁移成 v4（改写 `config.json` + 多出 `config.v3.bak`），配了 Key 时文件一动不动 ⇒ 用户视角无法预期。判据一句话：**跑一次只读命令，用户机器上的文件不该变——变没变不能取决于环境里有没有某个变量**。(b) **为什么不许「全局关掉迁移」**：启动期 v3→v4 迁移是 v4.0 起的必需行为，翻转默认值等于让所有非诊断路径都不再迁移；只读能力必须是「新增分支 + 默认行为一字不改」。(c) **判据只认磁盘**（`config.json` 的 sha256 + 是否出现 `config.v3.bak`），**不认退出码、不认屏幕文案**——没配 Key 时 `doctor` 本来就 `exit 1`（余额项缺 Key），拿退出码当判据必然误判；且必须配**正例自证**（默认路径确实会迁移，否则「不写盘」恒真）+ **探针通电**（子进程自己打印 `configPath()` 并断言落在隔离 home 内：`DEFAULT_CONFIG_PATH` 是**模块加载期**常量，进程内改 `USERPROFILE` 得到的是假绿）+ **按入口分条的变异探针**（去掉 `--metrics` 那处开关，只该红 `--metrics` 一条）。(d) **交接单为什么不调模型、为什么不共用一句话**：「总得写点什么」就是编内容的起点，取不到数据就写「无记录」；四种退场回答的是**四个不同问题**（做完了 / 被闸门截断 / 你按了键 / 程序崩了），共用模板会让用户分不清「我自己退的」还是「它出事了」。(e) **幂等按「退出事件」而非「会话」**：按会话去重会让第一轮 `completed` 把记录锁死，之后 Ctrl+C 退出仍显示「上次正常收尾」——**过期记录比没有记录更糟**。(f) 只读分支与写盘分支各配一条**源码护栏**（只读分支内不得出现 `migrateV3ToV4(` / `writeConfig(` / `copyFile(`），把「有意为之」和「以后有人顺手加回来」分开 | `src/store/config.ts`（`ReadConfigOptions` / `loadConfigReadOnly` / `readConfigFile` 只读分支）+ `src/cli/{common,metrics}.ts`（透传）+ `src/cli/index.ts`（doctor action）+ `src/cli/doctor.ts`（`diagnoseMetrics`）+ `src/cli/handoff.ts`（新增：`buildHandoff` / `finalizeSession` / `readHandoff` / `consumeHandoff`）+ `src/loop/messages.ts`（`isToolErrorContent` 与 `formatToolResult` 同源常量）+ `src/ui/App.tsx` + `src/cli/{run,crash-handler}.ts` + `src/cli/{chat,run}.ts`（消费端）+ `src/store/paths.ts`（`handoffsDir`）+ `tests/cli/{doctor-readonly,handoff,handoff-wiring}.test.ts` / `tests/store/config-readonly.test.ts` |
| D100 | **plain 审批卡的大 detail 也折叠（阈值复用既有 `COLLAPSED_DIFF_LINES` = 12，不新增常量），且 plain 认 `fullDiff`（闸门 B1）**（v5.9 M2 T2.2，**可读性修改**，`7b65749`）：新增纯函数 `renderPlainDetailLines(options, dict)`，`const raw = options.detail.split('\n')`（**不走 `parseDiff`**：逐字、不归一化、不上色、不挂 ⚠️）—— ① `raw.length <= 12 && fullDiff !== true` ⇒ **仍单行** `{ role: 'detail', text: options.detail }`（逐字节与 v4.1.1 一致）；② 超阈值且未展开 ⇒ 前 12 行各一行 `{ role: 'detail' }` ＋ 一行 `{ role: 'fold', text: fmt(dict.diffFold, { count: raw.length - 12 }) }`；③ `fullDiff === true` ⇒ 前 `MAX_FULL_DIFF_LINES`(500) 行 ＋（超出时）一行 `dict.diffTruncated`。**不新增词典键**（复用 `diffFold` / `diffTruncated`，zh/en 已有）、**不动** `renderDetailLines` / `parseDiff` / `selectCollapsedIndices` / `modals.tsx` / `App.tsx` | **为什么 plain 也要折叠**：审批框刚弹出的初始帧 `pendingInsight === null` 走 plain，原先把整段 detail 塞进**一个** ApprovalLine（text 内嵌 N 个换行）⇒ Ink 折成 850 行、把「批准 (y / Enter)」顶出屏幕（T2.1 实测 3 行 ApprovalLine / **帧 859 行 / 86 546 字符 / 首帧 37.22ms**；折叠后 **15 行 / 帧 19 行 / 1 694 字符 / 首帧 8.63ms**）。**为什么 plain 也认 `fullDiff`**：`renderPlainLines` 原先忽略它 ⇒ 折叠行文案「按 v 查看完整 diff」是**假话**（闸门 B1：提示语不许是假话）。**为什么按行数不按字符数**：顶出屏幕的是行数（500 字符的单行不刷屏，850 个换行才刷）。**原貌承诺的边界**：只对 ≤ 12 行的 detail 成立（7 条既有断言不改写；`tests/ui/approval-text.test.ts` 原「21 行 plain 三行」那条按新口径改、不删断言）。**不是 #11 的修复**（#11 仍 ⏸ 挂起） | `src/ui/approval-text.ts`（+ `tests/ui/approval-text.test.ts` / `tests/ui/approval-degrade.test.tsx`） |

> **D88 注（v5.0 K18 用户裁决）**：`src/model/auto.ts` 是 model 层**唯一的呈现型模块例外**——它本来就在给用户拼中文句子（`buildAutoPolicyGuide` / `buildUpgradeHint`），所以允许它 `import '../i18n'`（档位词随 locale），其**整段中文入字典另挂账**（`TASKS.md`）。即 D88 的「模型层只带事实、人话在 CLI 层按 locale 渲染」对它是**待收敛目标**，不是已达成状态。

---

## 5. 目录结构说明
```
concertoai/
├── package.json          ESM；scripts: dev/build/test/test:watch/lint/lint:fix/typecheck/verify
├── tsconfig.json         strict 全开；verbatimModuleSyntax；jsx: react-jsx；noEmit（tsup 负责产物）
├── biome.json            Biome 2.5；lint 范围 src tests
├── vitest.config.ts      include tests/**/*.test.{ts,tsx}（注意：必须含 tsx，否则 UI 测试被静默跳过）+ setupFiles: tests/setup.ts（v5.0 T10 全局隔离：CONCERTOAI_REFLECTIONS=off，防止测试污染开发者真实复盘记录）
├── tsup.config.ts        entry：src/index.ts（库）+ src/cli/index.ts（CLI）+ src/ui/modals.tsx（v5.0 T9：仅供基准脚本 import 真实 Ink 组件，不进库 barrel，避免 import 库的人白加载 Ink）→ dist/（ESM + d.ts + sourcemap）
├── CHANGELOG.md          变更日志（npm version 发布流程）
├── scripts/
│   ├── sync-version.mjs（npm version 钩子）/ smoke-install.mjs（全局安装冒烟：`--registry <v>` 装线上包或默认本地 tarball，验 `concertoai`/`ccai` 两 bin 可执行，退出码 0/1；`npm run smoke:global`）
│   ├── gen-third-party-notices.mjs  THIRD_PARTY_NOTICES 脚本化生成（v5.0 T4）
│   ├── bench-approval.mjs           T8 发布门：analyzeDiff / 单规则 ReDoS / analyzeImpact 六项性能预算
│   ├── verify-false-positive.mjs    T8 发布门：26 条人工标注 diff 的误报率/召回率
│   ├── lib/cost-gate.mjs            K15 成本闸门纯函数（parseCostLine / gateDecision / totalGateDecision）：判据 = CLI 自报「本次消耗」行，**读不到就停**（fail-closed）+ cost-gate.d.mts 类型声明供 tests/scripts/ 直测
│   ├── agent-lock.mjs               会话写作锁（`.git/concertoai-agent.lock` + 心跳）：管「谁在写」
│   ├── instruction-state.mjs        ADR-051 指令进度记录（`write` / `update` / `check`）：管「做到哪 + 到底做完没有」。**只认子进程 `exitCode === 0` + `expectContains` 逐条命中**；判据全文落 `.git/concertoai-instruction-evidence/`，JSON 只存 ≤300 字符摘要 + 路径；状态文件不得被 git 跟踪（`git ls-files --error-unmatch` 命中即拒写）；写操作原子 rename + `lastUpdated` 比对防覆盖别人的进度
│   ├── macos-rerun.mjs              v5.6.3：macOS 容量 cancelled 时自动 rerun（入口：只读/动作靠 `--apply` 分开；退出码 0/1/2/3）；判据唯一实现在 `lib/macos-rerun.mjs`（`decideRerun` / `driveReruns`，fetch 可注入）
│   └── bench-approval-ui.mjs        T9 发布门：分析 / 文案 / Ink 首帧三段分别计时（端到端 P95 预算 150ms）
├── docs/
│   ├── 01-产品定位与范围.md
│   ├── 02-架构设计/ARCHITECTURE.md   ← 本文档
│   ├── 03-开发计划与任务/            v0.1/v1.0 计划与任务书 + 任务看板
│   ├── 04-发布流程.md
│   ├── 05-用户与开发指南/user-guide.md
│   ├── 06-会议与决策记录/DECISIONS.md（ADR）
│   └── 16-CI容量补跑-macOS.md          CI 候选 #7 方案（判据 / PAT 设置 / 上限 / 失败面，v5.6.3）
├── .github/workflows/     ci.yml（push/PR verify + 手动冒烟）/ publish.yml（Trusted Publishing）/ macos-rerun.yml（v5.6.3：workflow_run 触发，只在 macOS 容量 cancelled 时自动 rerun，上限 2 次；见 docs/16）
├── src/
│   ├── index.ts          barrel：导出公共 API（VERSION / agent / loop / model / tools / store / i18n 等）
│   ├── version.ts        VERSION 常量（轻量 --version，独立于 barrel，v2.1）
│   ├── agent/            子代理系统（v2.0，详见 §4 D25 / D29）
│   │   ├── spawner.ts    子代理隔离执行（独立 runLoop + 受限 registry + allowedMcpServers）
│   │   ├── types.ts      SubagentDef / SubagentResult / SubagentTask 类型
│   │   ├── index.ts      barrel
│   │   └── builtin/      内置子代理注册
│   │       ├── explore.ts  只读探索子代理（read/search/list，结论 ≤200 字）
│   │       ├── research.ts 研究型子代理（多角度对比分析，结论 ≤500 字）
│   │       └── index.ts    registerBuiltinSubagents
│   ├── cli/
│   │   ├── index.ts      commander 入口：concertoai（默认 chat）/ chat / run / plan / snapshot / balance / doctor / project / self-heal / team / audit / login / logout / whoami / account / workflow / provider / plugin / lsp / config / check（v5.0 T15 提交前只读体检）/ fix（v5.0 T16 报错自动修，self-heal 薄入口）/ commit（v5.0 T17 体检→message 审批→本地提交，绝不 push）；DEEPSEEK_API_KEY 检查（resolveApiKey 链）
│   │   ├── chat.tsx      chat 装配：TTY 检查、配置加载、注册表、规则加载、项目探测（resolveProjectForCwd）、MCP 启动、resume、render(App)；--provider 临时切换 + 启动 fallback 探测（v4.0 M3）
│   │   ├── provider.ts   concertoai provider list/auth/switch（v4.0 M3）：状态列表（🟢/🔴/🟡）+ Key 交互验证（0600 存储）+ 持久化切换 defaultProvider
│   │   ├── provider-runtime.ts Provider 运行时解析（v4.0 M3）：CLI --provider > config defaultProvider > deepseek；-m 映射 defaultProvider.model；三 Provider 统一复用 DeepSeekClient（baseUrl 可配）
│   │   ├── run.ts        run 装配：非交互、stdout 流式、--auto-approve 显式开启、存档
│   │   ├── plan.ts       plan 装配：计划轮 → 终端 y/n → 执行轮（含依赖检测/进度/回滚）
│   │   ├── snapshot.ts   concertoai snapshot [list|clean]：快照残留列出/清理（v3.0 M3）
│   │   ├── balance.ts    concertoai balance：余额查询（fetchBalance，v3.1）
│   │   ├── reflect.ts    concertoai reflect list/clear（v5.0 T10）：list 倒序表格（按显示宽度对齐，未分析显示「— 未分析」）/ clear 非 TTY 无 --yes **fail-closed**；formatReflectionTime / levelLabel / parseReflectLimit 纯函数可单测
│   │   ├── check.ts      concertoai check（v5.0 T15）：提交前**只读**体检（零写入、不调 lint:fix、不建快照）——四段分类复用 `loop/self-heal` 的 `parseVerifyReport` + 摘要复用 `utils/error-summary`（G6 薄包装，无第二套解析）；**退出码权威、解析只做归因**；无 package.json / 无检测脚本 / 解析不出原因三态一律 exit 1（不静默成功）；`&&` 链未跑到的段标「未执行」；无 verify 脚本 → 分项 build→lint→type→test；每段输出 ≤40 行；`--json` 供 T17 commit 复用
│   │   ├── fix.ts        concertoai fix（v5.0 T16）：**报错自动修 = self-heal 的薄入口**——`runFixCommand`（全依赖注入）+ `buildFixDiagnosis`（纯函数：错误→策略）+ `formatFixPlan`（纯字符串渲染）；**G6 薄包装**：分类复用 `parseVerifyReport`、执行复用 `runSelfHeal`、报告复用 `formatSelfHealReport`，动作优先级抽成 **`strategyFor`**（`loop/self-heal/repair.ts`）由真修与诊断**共用同一份判定**（本文件无第二套解析/第二套 if-else 优先级）；**`--dry-run` 零写入且不需要 API Key**（不调模型、不 lint:fix、不建快照）；**退出码权威**（非 0 但解析不出错误 → 明说「没能定位」，不冒充无需修复）；**两道审批门**（开跑前确认兜住 `lint:fix`、模型修复逐次写盘审批，非 TTY 无 `--auto-approve` fail-closed）；超限 2 次转人工 + 现场保留（只给真实存在的 `snapshot list/clean`）
│   │   ├── commit.ts     concertoai commit（v5.0 T17）：**写完代码一条命令本地提交**——`runCommitCommand`（git / 体检 / 模型 / 交互全部可注入）+ `createGitRunner`（`spawn('git')`，message 走 **stdin** `commit -F -`，不拼命令行、不落临时文件）+ `ALLOWED_GIT_SUBCOMMANDS`（白名单可断言）；**G6 薄包装**：体检只调 `./check` 的 `runCheck` + `formatCheckReport`，本文件**零 verify 解析、零自起检测进程**；**安全边界（D3-B）**：只做本地只读/本地写入子命令，**无 push/pull/rebase/checkout/merge/reset、无 `--force`、无 `--no-verify`**；**`--yes` 只跳过 message 审批、绝不跳过体检**；**暂存区空默认 N、`--yes` 也不代答自动 `add -A`**（CI 里一次误跑会把敏感文件卷进提交）；冲突中拒绝、detached HEAD 警告后允许、git 未安装与「不是仓库」分开说；无 Key / 模型失败如实说「未调用模型」并用真实文件名兜底
│   │   ├── review.ts     concertoai review（v5.0 T18）：**CLI 层直达 9 维审查**——`runReviewCommand`（引擎/渲染/修复/交互全部可注入，`ReviewEngineLike`）+ `resolveReviewScope`（默认范围 = 工作区 `diff --name-only` + 暂存 `--staged` + 未跟踪 `ls-files --others` 三路合并去重、排除 `node_modules`/`dist`、跳过已删除、上限 `MAX_REVIEW_FILES`(30) 并明示截断）+ `countGrades` / `reviewExitCode`（0 = 无 A 级，1 = 有 A 级或判不了）+ `formatDimensionOverview`（每维 ≤`MAX_EVIDENCE_PER_DIMENSION`(3) 条 `文件:行号` 证据）+ `formatReviewVerdict` + `parseReviewSeverity`；**G6 薄包装 + 一致性门**：只调 `ReviewerEngine.review` / `formatReport` / `autoFix`，本文件零维度提示词、零问题解析、零第二套渲染器（报告块逐行等于 TUI `/review`，源码护栏盯着）；`--fix` 只修 `categorizeIssue === 'A'`，写盘必审批、非 TTY 一个字节不写
│   │   ├── init.ts       concertoai init（v5.0 T5）：**一次分析、双文件输出**——`AGENTS.md`（给 AI：定位/技术栈/命令/守护要点/技术债）+ `PROJECT_GUIDE.md`（给人：最脆弱的地方/连锁反应区/跑通本地环境，每条结论带 `文件:行号`，无证据写「未检测到」）；已存在文件默认**不覆盖**（fail-closed），非项目目录友好退出；分析走 `core/project-scan.ts` + `core/guide-render.ts` 纯函数
│   │   ├── update.ts     concertoai update（v5.0 T2）：npm 最新版对比（fetch 可注入）→ 确认升级 / `--yes` 跳过；**npx 场景明确拒绝误升级**（提示先 `npm install -g`）；网络 / 权限失败给可操作下一步，非崩溃
│   │   ├── api-key-guide.ts 缺 API Key 中文引导（v5.0 T1）：**纯函数返回行数组**（三种真实生效的配置方式 + 获取链接），stderr / doctor / 测试共用同一份文案
│   │   ├── metrics.ts    指标 CLI 胶水层（v5.0 T21）：`recordVerbMetric` / `recordCheckMetric`（开关由 `resolveConfig` 统一判定，本层不读 env）+ `formatMetricsSummary`（`doctor --metrics` 渲染）；写失败一律静默，不干扰主流程
│   │   ├── node-version.ts Node 版本检查（v5.0 T1）：engines ≥22 但 Node 20 仍可运行——**只提示不阻断**，仅交互终端提示（CI / 管道静默），`CONCERTOAI_NO_NODE_WARN=1` 可关闭
│   │   ├── doctor.ts     concertoai doctor：环境诊断（Node/Key/配置/会话/模型/余额/账号完整性，v3.1 + v3.2 M4；--vscode 追加 VS Code 四维，v3.4 M3；模型推荐 + 配置迁移完整性四检测，v4.0 M3）
│   ├── vscode-health.ts VS Code 健康诊断（v3.4 M3）：进程数（tasklist/ps）/ 崩溃转储（Crashpad *.dmp）/ AI 扩展（code --list-extensions + argv.json 核对）/ argv.json 字段名单数与值格式校验（disable-extension）；纯解析函数 + 依赖注入（exec/readFile/scanDir），检测失败降级不崩溃
│   │   ├── project.ts    concertoai project add/list/remove/info/switch（v3.1 M2；list 三列表格 + 当前项目 ★ 高亮，v3.2 M4）
│   │   ├── self-heal.ts  concertoai self-heal：verify 失败自动分类→修复→验证→回滚（v3.1 M1）
│   │   ├── team.ts       concertoai team "<任务>"：Orchestrator 全链路（拆解→对抗性闭环→回滚兜底，v3.1 M5；onProgress 进度推送，v3.2 M4；--parallel 并行 v4.0 M5）
│   │   ├── lsp.ts        concertoai lsp --stdio：启动 LSP 服务器（阻塞；locale 解析 + ChildProcessDiagnosticRunner 注入，v4.0 M6）
│   │   ├── audit.ts      concertoai audit export [--out]：审计日志保序 JSON 导出（v3.1 M5；损坏行统计 v3.2 M3）
│   │   ├── account.ts    多账号命令 login/logout/whoami/account（v3.1 M3；whoami 修复提示 + active 高亮，v3.2 M4）+ account-types.ts
│   │   ├── workflow.ts   concertoai workflow list/init/run/export/import/create（v4.0 M2：模板生成 / DAG 执行 + 进度推送 + 失败恢复 R/S/F/A / YAML 导出导入 / NL 生成 + 依赖推断提示确认）
│   │   ├── plugin.ts     concertoai plugin install/search/list/remove/browse/recommend/popular（v4.0 M4：注册表匹配→下载/builtin 直装→sha256→权限清单确认→落盘；browse 分类含下载量+评分；recommend 项目特征启发式；popular Top 10；makePermissionConfirm TTY 交互 + --yes 自动通过，非 TTY 拒绝 fail-closed）
│   │   ├── crash-handler.ts 进程级崩溃日志（uncaughtException/unhandledRejection → ~/.concertoai/crash.log，v3.1 M3；v4.0.1 AbortError（用户 Ctrl+C）不写 crash.log、退出码 130 兜底）；v5.3 N4 起**崩溃/中断前先同步写交接单**（`finalizeActiveSession`，读 App 登记的会话快照，不 await、失败静默）
│   │   ├── handoff.ts    退出交接单（v5.3 N4，D97）：`buildHandoff`（**纯函数**，四栏 ①做到哪一步 ②验收 ✅/❌/⏳ ③下一步 ④为什么退出；`now` 由调用方注入）+ `writeHandoff` / `finalizeSession`（四出口唯一收尾入口，`terminal: true` 时**按退出事件**幂等）+ `readHandoff` / `consumeHandoff`（消费端三段判定：无文件 / <24h 同项目 ⇒ 注入 / 异项目或 ≥24h ⇒ 「已忽略」不注入）；落点 `~/.concertoai/handoffs/<项目>-<sha256前12>/handoff.md`，**不写用户工程目录**
│   │   ├── prompt.ts    共享行输入（v4.0.1 + v4.1 T1.2）：promptLine 捕获 AbortError → undefined（Ctrl+C 视为正常取消），非 TTY → undefined，其他错误原样上抛；可选 timeoutMs（AbortController 竞速，缺省不超时）供 F 等待态 60s 超时；workflow/plugin/provider 三处统一
│   │   ├── usage-line.ts 成本回执行（v5.0 K15）：`formatUsageLine` 是 review / commit / fix 三个花钱动词**唯一**的渲染入口——「量到了给金额（6 位小数）/ 量不到说未统计」，绝不用 ¥0 冒充「没花钱」
│   │   ├── fatal-report.ts 顶层致命错误渲染（v5.0 K17）：`describeFatalError()` 把异常分成「可归因的外部失败（端点不可达 / 连接超时）→ 一句话 + 下一步、不打堆栈」与「未知异常 → 消息 + 堆栈 + crash.log 路径」两类，是 `safeAction` 唯一的措辞来源（前缀 `errors.commandFailed` 也走 i18n）
│   │   ├── cli-errors.ts commander 参数解析错误的本地化渲染（v5.0 C1/C2）：`renderCliError()` 是唯一出口（先按 `err.code` 分类，认不出就回落原文），`suggestSimilar()` 自己算 Damerau 距离（阈值「≤2 且相似度 >0.5」经真机校准，乱猜比不猜更坏）；`-V/-h` 说明入字典 `cli.{versionOption,helpOption}`，故 `.version()` / `.helpOption()` 必须在注册子命令之前调用
│   │   ├── common.ts     CLI 共享：白名单 / 注册表构建 / OS 提示 / resolveProjectForCwd / mergeAllowlist / resolveApiKey / maskApiKey（轻量加载）；resolveApiKeyCached / loadProjectRegistryCached 启动期缓存（v3.2 M4）
│   │   └── slash/        斜杠命令处理器
│   │       ├── agent.ts  /agent list / install / remove / promote / update（v3.0 M4 + v3.1 M5）
│   │       ├── memory.ts /remember /forget /memories
│   │       ├── mcp.ts    /mcp status / connect / disconnect（v2.0）
│   │       ├── skill.ts  /skill list / use / install / search / update（v2.0/v2.1）
│   │       ├── review.ts /review [path|--pr|--severity strict|normal|lenient]（v2.1 + v3.1 M5）
│   │       ├── self-heal.ts /self-heal 斜杠命令（v3.1 M1；onPhase 阶段进度 + selfHealPhaseLabel，v3.2 M4）
│   │       ├── orchestrate.ts /orchestrate <任务>：chat 内 team 全链路（v3.1 M5）
│   │       ├── workflow.ts /workflow list|init|run|export|import：chat 内工作流执行（v4.0 M2，进度推送消息 + 审批走统一弹窗）
│   │       ├── plugin.ts   /plugin list|install|remove：chat 内插件管理（v4.0 M4，复用 CLI 实现 + 权限确认）
│   │       ├── model.ts    /model [list|auto|<id>]：模型查看与切换（v5.0 T6；升级方向走审批框确认、降级直接生效，无自动切换路径）
│   │       └── hints.ts    /hints [on|off|status]：场景提示**会话级**静音（v5.0 T13；不写配置，回执必带恢复方式 `/hints on`）
│   ├── ui/
│   │   ├── App.tsx       状态机组件：send/sendPlan/executePlan/审批挂起/消息渲染/错误显示；长任务进度消息推送 + activeTool 阶段更新（v3.2 M4）；**审批流（v5.0 T9）**：先弹 plain 框再异步补 insight（G2，approvalSeq 丢弃迟到结果）+ `[v]`/`[?]` 展示态经 80ms 节流（意图走 ref）+ `y`/`n` 决议不节流（G1）
│   │   ├── PromptInput.tsx  光标移动 + 历史浏览 + 多行输入
│   │   ├── StreamingView.tsx 流式 markdown→ANSI（空文本显示 spinner）
│   │   ├── markdown.tsx   markdown 解析 + cli-highlight 高亮（纯 ANSI 字符串）
│   │   ├── approval-text.ts  审批卡**唯一文案来源**（v5.0 T9，ADR-041）：renderApprovalLines → 带语义角色的行；renderApprovalText（非 TTY 出口，与 TTY 同源）/ isPlainApproval / describeImpact（影响面四态）/ fileLineNumbers（hunk 头还原文件行号）/ analyzableDetail（shell 命令按新增行参与规则）；**零 Ink/React 依赖**（护栏测试扫源码）
│   │   ├── toggle-throttle.ts 展示态切换节流（v5.0 T9.3c）：createToggleThrottle 80ms / 丢弃中间态 / 时钟与定时器可注入 / dispose 清 pending；**只用于 `[v]`/`[?]`，绝不用于 `y`/`n`**
│   │   ├── hint-signals.ts  场景提示**状态信号采集**（v5.0 T13）：hasProjectRulesFile（只看 AGENTS.md/CARBON.md 存在性）/ countUserTurns / isVerifyClassCommand（字面量前缀白名单，不构造动态正则）/ nextFailureStreak（passed 必须归零）/ nextRejectStreak（换文件从 1 起、批准即归零、无文件不计数）；**只认数出来的事实**
│   │   ├── hint-text.ts     提示行**纯字符串排版**（v5.0 T13，ADR-045 / D76）：renderHintLine（先给「命令+分隔符」留足宽度再截文案，**命令永不截断**，宽度不够时丢文案保命令）/ resolveHintLine（阶段门禁 + 排版）/ isHintVisiblePhase（放行 idle 与 awaiting，**新增阶段默认不放行**）；**零 Ink/React 依赖**（护栏测试扫源码）
│   │   ├── HintBar.tsx      提示行外壳（v5.0 T13）：只把算好的字符串染成 `<Text dimColor>`，**不做排版、不加边框、不换行**；不渲染时返回 `null` 而非空 `<Text>`（空 Text 会白占一行下推输入框）；HINT_CONTAINER_PADDING_X 把**终端列数**换算成**容器内可用列数**（否则排满整行被终端折行劈开命令）
│   │   ├── modals.tsx    ApprovalModal（v5.0 T9：高风险教学卡外壳——只按「角色 → 颜色」着色 + 画边框，**组件内零用户可见文案字面量**）+ EditConfirm/ShellConfirm/PlanConfirm + PlanProgressView（文案走 i18n `plan.progress*`）
│   │   ├── SessionPicker.tsx 会话列表交互选择（-r 无 ID）
│   │   ├── ObservabilityPanel.tsx Agent 协作流程树面板（v3.0 M5，可展开/收起）
│   │   ├── ReviewReport.tsx /review 审查报告组件（v2.1，问题分级渲染）
│   │   ├── Spinner.tsx   Braille 进度指示
│   │   └── StatusBar.tsx 模型名/token（真实 usage/估算）/成本（costFor 实时计算）
│   ├── utils/            跨层纯工具（无 IO、无 UI 依赖）
│   │   ├── truncate.ts   输出截断（v4.1 T1.1）：truncateMiddle 头尾保留
│   │   ├── error-summary.ts 错误摘要（v4.1 T1.1）：extractErrorSummary 识别 tsc/biome/npm/vitest 关键行
│   │   └── text-width.ts 终端显示宽度（v5.0 T9）：displayWidth / truncateToWidth / wrapToWidth / stripAnsi——CJK 与全角算 2、emoji 与 VS16 算 2、组合符/零宽/ANSI 算 0；**禁止用 .length 判宽度**；diff 行截断、散文折行两把尺子
│   ├── loop/
│   │   ├── loop.ts       runLoop / MAX_LOOP_TURNS=50 / MAX_TURNS_CAP=500 / MAX_REPAIRS=2 / LoopEvent（chunk/tool_call/tool_result/usage/error）
│   │   ├── self-heal/    AI 自我修复闭环（v3.1 M1，v3.2 M2 拆分为 5 模块，详见 §4 D42 / §8）：
│   │   │   ├── classifier.ts    四段分类器（build/lint/type/test）+ parseVerifyReport + mergeLintPassed（311 行）
│   │   │   ├── model.ts         模型修复计划生成（isSimpleTypeError / parseModelFixOutput / generateModelFixPlan）
│   │   │   ├── snapshot-guard.ts 快照守卫 applyModelFix（审批 → 快照 → 写盘 → 判定 → 回滚/提交 + snapshotWarning）
│   │   │   ├── repair.ts        修复执行器 repairVerifyReport + 增量 verify（T2.3）+ onPhase 阶段回调（v3.2 M4）+ 常量
│   │   │   ├── types.ts         公共类型（避免循环依赖）；SelfHealPhase 阶段联合类型（v3.2 M4）
│   │   │   └── index.ts         barrel + runSelfHeal 入口 + 生产辅助（runVerifyCommand / runLintFixCommand）
│   │   ├── context.ts    上下文窗口管理（trimContext：80% 预算、整轮保留、日志）
│   │   ├── messages.ts   消息构造 + toApiMessages + formatToolResult（20k 截断）
│   │   ├── types.ts      ChatMessage / ToolCall / Role
│   │   ├── local-memory.ts  本地记忆检索与注入（v1.1）
│   │   └── memory-injector.ts MCP memory 检索与注入（v1.1）
│   ├── model/
│   │   ├── client.ts     DeepSeekClient（implements ModelClient）+ readSseEvents + ApiError/TimeoutError + Usage；`recordUsage` 在 yield 前捕获 usage（v5.0 K15 记账单点）+ `now` 注入决定计价档位
│   │   ├── usage-tally.ts usage 累加 + 就地计价（v5.0 K15）：`UsageTally` 覆盖 loop / autofix / commit-message / self-heal 四条花钱链路（共用同一 client 实例）；`measured` 区分「花了 0」与「量不到」，未知模型 `priced:false` 不冒充全款
│   │   ├── models.ts     MODEL_PROFILES（flash 默认/pro，官方定价 2026-08 核实）+ costFor
│   │   ├── tokenizer.ts  estimateTokens（CJK 加权）/ estimateMessageListTokens
│   │   ├── provider.ts   Provider 接口四能力（chat/tokenize/cost/healthCheck）+ costFromProfile（v4.0 M3，详见 §4 D54）
│   │   ├── registry.ts   ProviderRegistry（注册/发现/默认）
│   │   ├── router.ts     ProviderRouter（选择/切换/启动 fallback ≤1 次 + statusAll）
│   │   ├── cost.ts       跨 Provider 成本对比（compareCost/estimateMonthlyCost）+ OpenAI 定价表
│   │   ├── recommend.ts  模型推荐（detectComplexity + recommendProvider：预算×复杂度×本地）
│   │   ├── auto.ts       `auto` 预设（v5.0 T6，保守方案）：固定起始档 flash + 升级目标/方向判定 + 切换成本对比（quoteSwitch，与 doctor 同口径）+ 策略说明；**无任何自动切换路径**（ADR-039）
│   │   └── providers/    三 Provider 实现（v4.0 M3）
│   │       ├── deepseek.ts 包装 DeepSeekClient + 余额 healthCheck
│   │       ├── openai.ts   OpenAI 兼容（baseUrl 可配 + /models healthCheck + 定价表）
│   │       ├── ollama.ts   本地（/api/tags 探测 + /v1 兼容端点 + 成本 0）
│   │       └── index.ts    barrel
│   ├── balance/          余额查询（v3.1）
│   │   ├── balance.ts    fetchBalance（GET /user/balance）+ BalanceError + 超时
│   │   └── index.ts      barrel（fetchBalance / BalanceInfo / DeepSeekBalance / FetchBalanceOptions）
│   ├── core/             智能成本控制 + 审批洞察 + 拒绝复盘（v2.2 / v5.0 T8-T10，详见 §4 D41 / D68-D69 / D72）
│   │   ├── peak-time.ts  工作日/高峰小时判断（isWorkday / isPeakHour / isPeakTime 切换口径；isPricingWorkday / isPricingPeakTime 计价口径，v5.0 T7）
│   │   ├── holidays.ts   中国法定节假日日历（v5.0 T7 修订：config.pricingHolidays 装载 / 节假日排除 + 调休纳入；内置表默认空，不内置推测值）
│   │   ├── model-switcher.ts 高峰时段模型切换（applyPeakStrategy / maybeSwitchModel，ask/switch/ignore）
│   │   ├── approval-insight.ts 审批洞察主入口（v5.0 T8，ADR-040）：analyzeApproval / analyzeDiff / parseDiff / levelOf / focusLinesFrom / changeNaturesFrom；降级矩阵 8 行 + G2 铁律（抛错返回可渲染空 insight）
│   │   ├── risk-rules.ts  风险规则表（v5.0 T8）：RISK_RULES 15 条（dangerous-delete / destructive-write / state-deletion / db-mutation / auth-change / secret-hardcode / network-timeout / silent-catch / error-branch-removal / concurrency / config-env / fs-boundary / dependency-change / test-assertion-change / process-exit）+ prefilter 粗筛 + negativePatterns 排除 + activeRiskRules(disabled)
│   │   ├── impact-scan.ts 影响面扫描（v5.0 T8，唯一 IO 环节）：scanImpact「谁 import 了我」+ extractExportedSymbols / lineReferencesTarget / normalizePath / runWithConcurrency(并发 32) + 300ms 硬超时 + 5s TTL 缓存（key=路径|mtime）；**status 五态**（v5.0 T11 新增 `not-needed`：低风险不扫 ≠ 项目过大，见 D73）
│   │   ├── commit-message.ts commit message 生成（v5.0 T17 / D80）：`parseCommitMessage`（去围栏/去列表符号/**先删 `**` 再剥行首符号**、标题按**显示宽度**截断 72 列、body ≤3 点去重）+ `buildLocalCommitMessage`（无 Key 兜底：只引用真实文件名）+ `clampDiff`（`MAX_DIFF_CHARS` 12000 字符，按字符切不按行切）+ `estimateCommitTokens`（BPE 算输入 token）+ `generateCommitMessage`（模型**独立可注入**，三条降级路径 `no-client` / `model-failed` / `model-empty` 都带 `fallbackReason`，绝不假装模型写过）
│   │   ├── reflection-store.ts 拒绝复盘存储（v5.0 T10，ADR-042 / D72）：buildReflection（纯函数：类别/关注行去重截断，**未分析写 unknown 非 low**）+ appendReflection（**O_APPEND** 单次追加，**永不抛错**，失败返 {ok:false}）+ readReflections（时间倒序、同毫秒后写的在上、损坏行跳过计数、limit）+ clearReflections（幂等）+ isReflectionsEnabled（环境变量 > config 双轨，非法值回落下一层）；**零网络**（护栏测试扫源码）
│   │   ├── metrics-store.ts 本地体验指标（v5.0 T21，与 reflection-store 同范式）：JSONL + **O_APPEND** 单次追加、读取端宽容跳过损坏行并计数、轮转防无限膨胀；导出 isMetricsEnabled / defaultMetricsPath / buildApprovalMetric / buildSuggestionMetric / buildCheckMetric / buildVerbMetric / appendMetric / readMetrics / clearMetrics / summarizeMetrics（**构建是纯函数，IO 集中在 append/read/clear**）。四条铁律：**默认关**（缺省 off，不开就一个字节都不写、连文件都不创建）+ **零网络** + **不干扰主流程**（全 try/catch 永不抛错，调用方 fire-and-forget）+ **不记内容**（无文件路径/代码片段/提示词，只有耗时·决策·计数·动词名）
│   │   ├── project-scan.ts 项目扫描器（v5.0 T5，G7 **证据优先**）：**一次分析 `scanProject`**，抽取类逻辑（TODO / 风险调用 / import 统计）全为**不碰 IO 的纯函数**；每条结论必须带 `文件:行号` 证据，无证据写「未检测到（扫描范围：N 个文件）」**禁止编造**；**有界扫描**（文件数上限 + 单文件大小上限 + 跳过构建产物）+ **失败不中断**（单文件读失败只计入 skipped）
│   │   ├── guide-render.ts 双输出渲染器（v5.0 T5）：`renderAgentsMd` → AGENTS.md（给 AI：项目是什么 + 怎么改不踩坑）/ `renderProjectGuide` → PROJECT_GUIDE.md（给人：哪里最脆弱 / 改哪易连锁 / 怎么跑通）——同一份 `ProjectProfile` 出两份指南，是「AI 与人的双向守护」定位落点；G7 硬约束同 project-scan
│   │   └── suggestion.ts  场景提示引擎（v5.0 T12，ADR-044 / D74-D75）：**纯判定层**（SUGGESTION_RULES 三条确定性规则 missing-project-rules 10 / repeated-verify-failure 20 / repeated-edit-rejection 30 + evaluateSuggestion({state,history,now}) + recordSuggestionShown + dismissHints + pruneCooldowns + isCoolingDown + isHintsEnabled）**+ IO 层**（readHintCooldowns / writeHintCooldowns → `~/.concertoai/hint-state.json` 原子写、永不抛错）；7 条硬约束在引擎内实现（同时 ≤1 / 同 id 每会话 1 次 / 全局 10min 冷却 / 每会话总计 ≤3 / Esc 即全静默 / hints off 恒 null / 时间必须注入）；文案走 i18n `hints.*`，命令护栏用例**实跑 `--help`** 断言真注册
│   ├── tools/
│   │   ├── registry.ts   ToolSpec/ToolContext/ToolRegistry/ApprovalRequest/ToolResult（repairable/parallelSafe/code/suggestion 字段）
│   │   ├── error-codes.ts 结构化错误码（v3.1 M4）：ToolErrorCode 15 码 + TOOL_ERROR_SUGGESTIONS 中文建议 + toolError 构造器 + SandboxError + inferErrorCode 兜底
│   │   ├── read.ts       read_file/search_content/list_directory + resolveSafe（BOM 剥离）
│   │   ├── edit.ts       edit_file：SEARCH 规范化匹配（CRLF）、保留换行风格、审批后落盘、快照（v1.1）
│   │   ├── shell.ts      run_command：白名单免审、每次审批、超时杀进程树、输出截断
│   │   ├── knowledge.ts knowledge_* 5 工具（知识图谱，v2.1 详见 §4 D28）
│   │   └── spawn.ts      spawn_subagent 工具工厂（子代理调用，v2.0）
│   ├── mcp/              MCP 协议客户端（v1.1 新增，详见 §4 D20）
│   │   ├── client.ts     stdio transport（握手/请求/响应/超时）
│   │   ├── manager.ts    多服务生命周期管理、工具聚合与路由
│   │   ├── types.ts      JSON-RPC 2.0 消息 + tools/list/tools/call 类型
│   │   ├── zod-adapter.ts JSON Schema → Zod schema 转换
│   │   ├── builtin-servers.ts filesystem/memory/github 预配置
│   │   └── index.ts      barrel
│   ├── planner/          任务规划增强（v1.1 新增，详见 §4 D21-D22）
│   │   ├── deps.ts       步骤依赖解析 + 拓扑排序 + 循环检测
│   │   ├── progress.ts   进度状态机（pending→in_progress→completed/failed/skipped）
│   │   ├── rollback.ts   文件快照存储与回滚恢复
│   │   └── types.ts      计划步骤、依赖关系类型定义
│   ├── knowledge/        知识图谱存储（v2.1，详见 §4 D28）
│   │   ├── store.ts      JSONL 持久化 + 内存邻接表索引 + LRU 淘汰 + 懒加载
│   │   ├── search.ts     关键词检索（name/type/observation 评分）
│   │   ├── types.ts      实体/关系/图类型
│   │   └── index.ts      barrel（v2.1）
│   ├── reviewer/         Reviewer Agent（v2.1，详见 §4 D31）
│   │   ├── engine.ts     6 步审查工作流（5 并行子代理 + 自动测试 npm run verify；autoFix 委托 autofix.runAutoFix + formatReport 修复结果区块）
│   │   ├── dimensions.ts 9 维审查定义与 5 子代理分组
│   │   ├── knowledge.ts  知识库上下文加载
│   │   ├── autofix.ts    autoFix 修复流水线（v4.0 M1：A/B 分批 → 批量审批 fail-closed → 快照 → 写盘 → verify → commit/rollback）
│   │   ├── types.ts      审查报告/问题/严重程度类型（含 fixResult 修复结果区块）
│   │   └── index.ts      barrel（v2.1）
│   ├── skill/            技能系统（v2.0/v2.1，详见 §4 D26 / D30）
│   │   ├── loader.ts     SKILL.md 加载 + @skill 递归展开（≤3 层）/ @agent 引用
│   │   ├── installer.ts  技能市场安装器（v4.0 M4 抽取，/skill install 与 installByType 单一来源，详见 §4 D56）
│   │   ├── types.ts      SkillDef / SkillFrontmatter / AgentRef 类型
│   │   └── index.ts      barrel
│   ├── plugin/           插件系统（v4.0 M4，详见 §4 D53 / D57）
│   │   ├── types.ts      plugin.json zod schema + Plugin / PluginContext（t 注入/logger/cwd/requestApproval/guard）
│   │   ├── loader.ts     PluginLoader 双路径扫描（全局 ~/.concertoai/plugins/ + 项目 .concertoai/plugins/）+ ESM 强制（.mjs 或 .js+package.json type=module，非 ESM 拒绝并明确报错）+ 目录名与 name 一致性校验
│   │   ├── manager.ts    PluginManager 生命周期（register/registerAll/unregister/list/get）+ 每插件 PermissionEnforcer 权限强制器
│   │   ├── permissions.ts 六类权限（read/write/network/shell/knowledge/mcp）+ PERMISSION_ICONS 彩色图标 + describePermission/formatPermissionList + isDomainAllowed/isShellAllowed/isMcpAllowed 白名单 + PermissionEnforcer.guard（无 detail 退化声明检查，有 detail 白名单细粒度）
│   │   ├── runtime.ts    PluginRuntime.mount：loadAll → registerAll → 动态 import entry（ESM）→ create(ctx) 提取工具（单工具/多工具兼容）→ 注册 ToolRegistry（pluginSource/pluginPermission）→ setPermissionCheck 钩子（调用前拦截 fail-closed）+ shell 审批闭包（approvalCtx 取 mount 时注入，避免 run ctx 缺失）
│   │   ├── installer.ts  PluginInstaller：注册表匹配 → 下载/builtin 直装 → sha256 → 权限确认（confirm 回调，拒绝 CANCELED 不落盘）→ 写 plugin.json + ESM 入口；listInstalled/remove/readInstalled + parsePluginPackage
│   │   └── builtin.ts    4 内置示例插件（git-status/api-docs/todo-tracker/release-helper）内容 + getBuiltinPluginContent
│   ├── lsp/              语言服务器（v4.0 M6，详见 §4 D59）
│   │   ├── protocol.ts   LSP 3.17 最小协议子集：JSON-RPC 2.0 消息 + LSP_METHOD 常量 + Diagnostic/CodeAction/WorkspaceEdit/Range + LspSeverity 枚举 + DIAGNOSTIC_SOURCE 三来源 + InitializeResult 能力声明
│   │   ├── framing.ts    Content-Length 帧编解码：encodeMessage（utf8 字节数）+ FrameReader 流状态机（半包/粘包/CRLF 与 LF 变体/非法帧防御）
│   │   ├── diagnostics.ts 三来源诊断纯函数 + 子进程 runner：uriToPath/pathToUri（Windows 盘符+POSIX）/ selfHealStaticDiagnostics（未使用 import、显式 any、console.log → Information）/ parseBiomeLintOutput（→ Warning）/ parseTscOutput（→ Error，std+pretty 双格式）/ applyTextEdits / selfHealCodeActions（行删除）/ biomeFixEdits（副本 --write 整文件替换 diff）/ ChildProcessDiagnosticRunner（npx.cmd 跨平台）
│   │   ├── server.ts     LspServer 主循环：帧分派 → initialize/didOpen/didChange/didSave/codeAction/shutdown/exit；文档缓存 + 诊断合并（同 uri 进行中标记 pending）+ 异步不阻塞 + 注入 input/output/runner/lintFix 测试友好
│   │   └── index.ts      barrel
│   ├── workflow/         工作流引擎（v4.0 M2 + v4.1 T1.3/T1.4，详见 §4 D55/D62/D63）
│   │   ├── types.ts      Workflow / WorkflowStep（run/depends/retry=恢复后重试上限（缺省不限）/require:approval/files）/ StepRunState / WorkflowRunResult / InferredDependency
│   │   ├── templates.ts  4 内置模板：init-ts / upgrade-deps / release（含审批节点）/ precommit（WORKFLOW_TEMPLATES + getWorkflowTemplate 深拷贝）
│   │   ├── parser.ts     轻量 YAML 子集解析（无 yaml 依赖，行号报错 + 注释剥离 + 引号转义）+ zod schema 校验 + serializeWorkflowYaml roundtrip + inferDependencies 命令语义依赖推断（T2.4）
│   │   ├── nl-generator.ts 自然语言 → 工作流 YAML（调模型 + ```yaml 围栏剥离 + 校验失败降级人工编辑，T2.2）
│   │   ├── executor.ts   runWorkflow 执行引擎（复用 TaskScheduler 拓扑/并行；v4.1 maxRetries: 0 禁止内部静默重试 + SnapshotManager 整体回滚；审批节点暂停；失败恢复 R/S/F/A 按步骤 retry 上限；onProgress 进度推送）
│   │   └── preflight.ts  run 前环境预检（v4.1 T1.4）：checkPrerequisites 三维（脚本缺失/依赖未装/缺配置）+ summarizeAutoInit 去重 + applyAutoInitWrites 原子写 + binExists Windows 兼容；y/N 审批 + 非 TTY fail-closed
│   ├── orchestrator/     多 Agent 编排核心（v3.0 M1-M3，详见 §4 D33/D35）
│   │   ├── types.ts      AgentMessage / AgentContext / AgentDef / AgentState / Artifact（T1.1）
│   │   ├── context.ts    显式上下文：serialize/deserialize/extractSubset/mergeContexts（≤64KB，T1.3）
│   │   ├── state-machine.ts 任务状态机：转换守卫 + onTransition 事件（T2.1）
│   │   ├── scheduler.ts  DAG 调度：拓扑排序 + 并发池（默认 3）+ 重试 + 冲突检测（T2.2）
│   │   ├── loop.ts       对抗性闭环编排：runTeamLoop（Coder→Reviewer→QA ≤5 次，T3.5）
│   │   ├── parallel.ts   多 Agent 并行执行（v4.0 M5）：意图识别/分层/冲突串行化/独立上下文（T5.1~T5.3）
│   │   ├── transaction.ts SnapshotManager 多文件事务快照/回滚/提交 + registerWrite 动态登记（T3.6 / T6.5）
│   │   └── index.ts      barrel
│   ├── agents/           专业 Agent（v3.0 M3，详见 §4 D33/D34）
│   │   ├── protocol.ts   Agent 接口契约：execute/send/receive + AgentDef schema（T1.2）
│   │   ├── registry.ts   InMemoryAgentRegistry：register/get/list/unregister/permissionsOf（T1.2）
│   │   ├── orchestrator.ts Orchestrator：需求拆解 Task[] + 按调度器分配 + 聚合（T2.3）；OrchestratorDecomposeError（parse/network 诊断，v3.2 M3）
│   │   ├── architect.ts  架构师：需求 → ArchitectSpec（T3.1）
│   │   ├── coder.ts      编码 Agent：spec 实现 + 反馈修复 + 事务登记（T3.2）
│   │   ├── reviewer.ts   Team Reviewer：ReviewResult（approve/reject 打回，T3.3）
│   │   ├── qa.ts         QA：子代理沙箱执行 npm run verify + 结构化报告（T3.4）
│   │   └── index.ts      barrel
│   ├── market/           Agent 市场（v3.0 M4，v4.0 M4 扩展 plugins[]，详见 §4 D36 / D56）
│   │   ├── types.ts      MarketRegistry / AgentRegistryItem / PluginRegistryItem（type 判别联合 + category/downloads/rating/permissions）+ BUILTIN_PLUGIN_ITEMS 4 内置插件条目
│   │   ├── registry.ts   市场注册表读写（skillItemSchema/agentItemSchema/pluginItemSchema 校验）+ findPluginItem/listPluginItems/searchPluginItems + loadBuiltinRegistry（T4.1 / T4.3）
│   │   ├── installer.ts  AgentInstaller：下载 → sha256 → 接口合规 → 注册（T4.2）+ installByType 按 type 分派（skill/agent/plugin，v4.0 M4 / ADR-036 / D56）
│   │   ├── promote.ts    技能 → Agent 脚手架生成器（T4.4）
│   │   ├── download.ts   共享下载函数（fetchVerifiedContent，T4.2 抽取）
│   │   └── index.ts      barrel
│   ├── observable/       可观测性（v3.0 M5，详见 §4 D37）
│   │   ├── trace.ts      TraceStore 调用链追踪（LRU 5000 + 状态机订阅，T5.1）
│   │   ├── audit.ts      AuditLogger JSONL 审计日志（异步追加，T5.2；exportJson 返回 { entries, skipped } 损坏行计数，v3.2 M3）
│   │   └── index.ts      barrel
│   ├── store/
│   │   ├── paths.ts      全局路径单一来源（~/.concertoai/）+ migrateLegacyHome 旧目录迁移 + projectSessionsDir/projectKeyFor/accountsDir（v3.1）+ hintStatePath 提示冷却状态文件（v5.0 T12）+ handoffsDir 交接单根目录（v5.3 N4）
│   │   ├── session.ts    SessionStore：create/append/appendAll/read/list；锁 + 原子写 + 冲突检测
│   │   ├── projects.ts   项目注册表（v3.1 M2）：~/.concertoai/projects.json CRUD + 重名/嵌套拒绝 + 路径规范化 + updateConfig（详见 §4 D43）
│   │   ├── accounts.ts   多账号存储（v3.1 M3）：accounts/<name>/config.json 0600 + active-account 指针（详见 §4 D44）
│   │   ├── project-rules.ts  loadProjectRules：AGENTS→CARBON 优先级、8k 截断
│   │   ├── config.ts      loadConfig/writeConfig/resolveConfig（CLI > env > 配置 > 默认；含 mcpServers）+ `maxTurns` 三层合并在此一处（`-t` > `config.maxTurns` > 默认 50，详见 §4 D79）+ `loadConfigReadOnly` 只读加载（`ReadConfigOptions.migrate:false`，诊断路径专用，**不迁移、不装载节假日**，详见 §4 D97）
│   │   ├── migration.ts   config v3→v4 自动迁移器（M0 T0.2 骨架：isV3Config/V4Config/migrateV3ToV4；M3 T3.5 实现，见 10-技术评估/v3-v4-migration-design.md）
│   │   └── memory-store.ts   MemoryStore：JSONL CRUD + 标签/关键词检索 + 项目隔离（v1.1）
│   └── i18n/
│       ├── zh.ts         中文字典 + fmt()（v5.0 T12 新增 hints.* 场景提示文案）
│       ├── en.ts         英文字典（键与 zh 同构）
│       └── index.ts      resolveLocale / setLocale / t() / tierLabel(tier)（v5.0 K18 从 model/models.ts 迁入）/ DICTS
└── tests/                镜像 src 结构（**210 个文件 / 3129 用例**（2026-12-25 三环境实跑同数），v3.4 基线 + M0 迁移器骨架 + M1 autoFix + M2 workflow + M3 Provider 体系 + M4 插件体系 + M5 team-parallel + M6 lsp + v4.0.1 Ctrl+C 崩溃链路 10 用例 + v4.1 体验打磨轮 35 用例 + v5.0 T8 审批洞察（approval-insight / risk-rules / impact-scan / fixtures 标注回归）+ v5.0 T12 场景提示（core/suggestion.test.ts 40 用例：七条硬约束逐条 + 命令护栏实跑 `--help` + IO 层边缘）+ v5.0 T13 提示 UI（ui/hint-text.test.ts 排版截断与阶段门禁 + ui/hint-bar.test.tsx 源码护栏与**卡满边界宽度** + ui/hint-signals.test.ts 信号口径 + ui/hint-app.test.tsx 挂起模型集成 + cli/slash-hints.test.ts + v5.0 T15 提交前体检（cli/check.test.ts 25 用例：假通过三态防线 + 零写入（脚本轨迹 + 真实落盘 mtime）+ Ctrl+C 中断 + 超长截断 + 变异测试自证护栏有牙）+ v5.0 T16 报错自动修（cli/fix.test.ts 20 用例：`--dry-run` 零写入（脚本轨迹）+ 无 Key 也能诊断（不构造模型客户端）+ 退出码非 0 却解析不出错误时**不冒充通过** + 两道审批门（拒绝则文件原样未改 / 批准则恰好 1 次）+ 非 TTY fail-closed（verify 一次都没跑）+ Ctrl+C（undefined）取消 + 修不好转人工只给真实存在的 snapshot 命令 + **薄包装源码护栏**（不许自带 verify 解析、不许直接起子进程））+ v5.0 T17 一条命令提交（cli/commit.test.ts 29 用例：全流程 message 走 stdin / 无 Key 与模型失败如实说「未调用模型」/ `--yes` 不跳过体检 / 回答 n 与 Ctrl+C 与非 TTY 一律零提交 / 非仓库与 git 未安装分开说 / 冲突拒绝 / detached 警告后允许 / 暂存区空默认 N（`--yes` 也不代答 `add -A`）/ `add -A` 失败与「加了等于没加」不空提交 / 超长清单与超长 diff 截断 / en 全英文 / **git 子命令白名单逐个核对 + 源码字面量护栏（无 push/pull/rebase/force/no-verify）**）+ core/commit-message.test.ts 29 用例（标题按显示宽度 ≤72 + body ≤3 点去重 + 围栏/列表符号/`**` 残留 + clampDiff 与成本有界 + 三条降级路径 fallbackReason）+ v5.0 T18 CLI 直达 9 维审查（cli/review.test.ts 34 用例：三块输出结构与内容 / 报告块逐行等于 `formatReport` / 默认范围三路合并去重（工作区 + 暂存 + 未跟踪）/ 排除目录与已删除文件 / 文件数与证据双截断 / `--fix` 只修 A 类且写盘必审批、非 TTY 零写入 / 非仓库与没装 git 与无改动与非法 severity 四态不冒充通过 / Ctrl+C 判否）+ v5.0 T19 动词一致性护栏（cli/verbs-guard.test.ts 12 用例：`findVerbViolations` 扫 `src/cli/**` 零违规 + 扫描范围自证 / 9 条故意违规必须被抓 + 8 条无害样本不误报 / `--force` 唯一豁免是 init 且所在命令块必须是 init / `commit.ts` 必须 `from './check'` 且缺省实参 `runCheck({ cwd: dir })` / 四动词禁 `execSync` 与 `npm run verify` / `parseVerify*` 全项目只有 2 处 / 四动词注册齐全 + `COMMON_COMMAND_ORDER` 无空头支票）），含 tests/agent/、tests/agents/、tests/balance/、tests/cli/（含 check.test.ts 只读体检 + fix.test.ts 报错自动修 + commit.test.ts 一条命令提交 + review.test.ts CLI 直达 9 维审查 34 用例 + verbs-guard.test.ts 动词护栏 12 用例 + common.test.ts 启动缓存 + `parseMaxTurnsOption` 6 用例（v5.0 架构修正：十进制严格解析 / 0 与负数 / 超上限不夹取 / off-by-one）+ workflow.test.ts / slash-workflow.test.ts + provider.test.ts + plugin.test.ts + team-parallel.test.ts + prompt.test.ts / crash-handler.test.ts / help.test.ts）、tests/core/、tests/e2e/（team-cli/self-heal/project-isolation/platform-e2e）、tests/fixtures/（platform-samples 跨平台样本库 + approval/ 26 条真实 git diff 样本与人工标注 manifest.json）、tests/i18n/、tests/knowledge/、tests/loop/（self-heal/error-reporting）、tests/lsp/（framing/diagnostics/server）、tests/market/、tests/mcp/、tests/model/（client/models/tokenizer/providers/registry/router/recommend）、tests/observable/、tests/orchestrator/、tests/planner/、tests/plugin/（permissions/loader/installer/runtime）、tests/reviewer/（含 autofix.test.ts）、tests/skill/、tests/store/（projects/accounts/accounts-exdev/migration/config）、tests/tools/、tests/ui/（含 review-report.test.tsx）、tests/utils/（error-summary.test.ts）、tests/workflow/（templates/parser/nl-generator/executor/preflight） 等
```

## 6. 5分钟快速体验

> 目标：从零跑通第一次真实对话，立刻获得正反馈。

### 6.1 开发环境准备

- **Node.js ≥ 22**（npm 随附；`node --version` 确认）
- 无其他全局依赖（vitest / Biome / tsup 均为项目内 devDependencies）
- `DEEPSEEK_API_KEY` 环境变量（不写入任何配置文件）

**Windows 注意事项**：

- `npm run dev`（chat 模式）需在**真实终端**（PowerShell / cmd / Windows Terminal）运行；管道或脚本调用会因 TTY 检查失败并提示「需要交互式终端」——此时改用系统终端，或 `npm run dev -- run "任务"` 走非交互路径。
- 设置环境变量：cmd 用 `set DEEPSEEK_API_KEY=sk-xxx`，PowerShell 用 `$env:DEEPSEEK_API_KEY="sk-xxx"`。
- 仓库当前未配置远程（origin 未推送），从本地目录进入即可；发布后把下面第 1 步换成 `git clone <url>`。

### 6.2 完整命令链（约 5 分钟）

```bash
# 1. 进入项目（当前未发布远程；发布后为 git clone <url>）
cd F:\developer\2026\concertoai

# 2. 安装依赖（仅首次）
npm install

# 3. 设置 API Key（cmd 语法）
set DEEPSEEK_API_KEY=sk-你的密钥

# 4. 第一次体验：非交互执行，立刻看到成果
npm run dev -- run "列出这个项目的文件结构"

# 5. 进阶：进入交互式对话（需真实终端）
npm run dev
#    → 输入「读一下 package.json 并总结」+ Enter
#    → 输入「运行 npm run test 看看结果」→ npm test 命中白名单，免审批直跑
#    → 尝试编辑类指令 → 弹出审批框，y / Enter 批准，n / Esc 拒绝
#    → Esc 退出，会话自动保存到 ~/.concertoai/sessions/
```

**预期输出**（第 4 步）：模型流式回复 + 结尾 `会话已保存: <会话ID>`。

## 7. 开发调试指南

### 7.1 环境与命令

```bash
npm install        # Node ≥22
npm run dev        # 开发运行（= concertoai，默认进 chat，需真实 TTY）
npm run verify     # 验收：build + lint + typecheck + test（--silent）
```

| 命令 | 说明 |
| --- | --- |
| `npm run dev -- run "任务"` | 非交互执行（真实 API） |
| `npm run dev -- chat -m deepseek-v4-pro` | 指定模型 |
| `npm run dev -- chat -r <会话ID>` | 恢复会话 |
| `npm run test:watch` | 测试监听 |
| `npm run lint:fix` | Biome 自动修复 |

### 7.2 测试策略（三层）

| 层 | 方式 | 推荐阅读（文件 → 具体用例） |
| --- | --- | --- |
| 单元 | mock SSE 字节流（逐字节切分）、临时目录夹具、真实子进程（node -e） | `tests/model/client.test.ts` → 「跨 chunk 逐字节切分」；`tests/tools/read.test.ts` → 「路径越界被拒绝」；`tests/tools/shell.test.ts` → 「超时自动终止」 |
| 集成 | FakeModel 脚本驱动 runLoop 全链路（含审批拒绝、分片拼接、轮数上限） | `tests/loop/loop.test.ts` → 「工具调用 → 执行 → 结果回填」与「审批拒绝」 |
| UI | ink-testing-library 渲染断言（状态条/审批框/App 全流程） | `tests/ui/app.test.tsx` → 「审批流：y 批准后落盘并继续」与「n 拒绝不落盘」 |

### 7.3 关键调试经验（踩坑记录）

1. **Ink 7 按键注入**：普通文本块会整体作为 `input` 传入（多字符一次事件）；`\r` 必须**单独 `stdin.write('\r')`** 才会被识别为 Enter（混在文本里会被当普通字符）。
2. **UI 测试时序**：`stdin.write('文本')` 与 `write('\r')` 之间必须 `await sleep(50)`——React 重渲染未完成时回车回调读到旧 value 闭包。
3. **vitest include**：`tests/**/*.test.{ts,tsx}` ——漏掉 `tsx` 会导致 UI 测试被静默跳过（verify 仍绿，极具迷惑性）。
4. **含 JSX 的装配文件必须 `.tsx`**（如 `chat.tsx`），`.ts` 下 JSX 是解析错误。
5. **超时杀进程树**：Windows 下 `child.kill()` 只杀 cmd.exe 壳，残留子进程会锁目录（EBUSY）——用 `taskkill /T /F` / POSIX 进程组 SIGKILL。
6. **毫秒级 id 碰撞**：连续 create 可能同毫秒覆盖文件——`wx` 排他创建 + EEXIST 重试（曾导致 list 测试间歇性失败）。
7. **真实 API 冒烟**：机器上有 `DEEPSEEK_API_KEY` 时 `npm run dev -- run "任务"` 可端到端验证（SSE→loop→回复→存档）。
8. **`npm run dev` 需真实 TTY**：管道/编辑器内嵌终端会触发"需要交互式终端"提示（by design）。

## 8. 已知问题与规划

### 8.1 已知问题（v1.0 状态）

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| 模型 ID 与定价为开发期暂定值 | ✅ T1.1 已按官方定价页核实（2026-08） | `models.ts` |
| StreamingView 纯文本 | ✅ T2.1 markdown→ANSI + cli-highlight 高亮 | `ui/markdown.tsx` |
| PromptInput 无光标/历史 | ✅ T2.2 光标 + Home/End + ↑/↓ 历史（去重） | `ui/PromptInput.tsx` |
| 成本条无真实 usage | ✅ T1.2 透传 API usage（真实标记） | `loop/loop.ts` + `ui/StatusBar.tsx` |
| 工具顺序执行 | ✅ T3.1 并行调度（parallelSafe 组内并行） | `loop/loop.ts` |
| 白名单硬编码 | ✅ T3.4 配置化（config/environment 覆盖） | `store/config.ts` |
| resume 手输 ID | ✅ T2.3 交互式会话列表（-r 无 ID / -l） | `ui/SessionPicker.tsx` |
| PlanConfirm 未实现 | ✅ T3.3 plan 模式（CLI + 对话内 /plan） | `ui/modals.tsx` |
| audit 告警（1 critical） | ✅ T4.4 依赖升级 + esbuild overrides → 0 漏洞 | package.json |
| `run` 模式非 `--auto-approve` 时危险操作全被拒 | 保留（安全优先，by design） | `cli/run.ts` |

### 8.2 v1.1 已解决

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| 仅有内置工具，无法扩展 | ✅ MCP 协议接入（stdio client + 多服务管理 + 聚合路由） | `mcp/` |
| 计划无依赖感知 | ✅ 依赖检测（显式/文件/隐式 + 拓扑排序 + 循环检测） | `planner/deps.ts` |
| 计划执行无进度反馈 | ✅ 进度状态机 + PlanProgressView TUI 组件 | `planner/progress.ts` |
| 计划失败无法回滚 | ✅ 文件快照 + 逐步骤回滚恢复 | `planner/rollback.ts` |
| 记忆仅限当前会话 | ✅ 本地 JSONL 记忆（`/remember` `/forget` `/memories`）+ MCP memory 注入 | `store/memory-store.ts` + `cli/slash/memory.ts` |

### 8.3 v2.0 已解决

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| Token 估算误差大（±40%） | ✅ BPE 精确计数（tiktoken o200k_base），误差 <5% | `model/tokenizer.ts` |
| 缓存命中 token 未展示 | ✅ 状态条缓存命中行 + 分价计费 | `ui/StatusBar.tsx` + `model/models.ts` |
| 上下文超预算直接丢弃 | ✅ 智能摘要压缩（>5 条调模型，失败回退裁剪） | `loop/context.ts` |
| 探索/研究污染主上下文 | ✅ 子代理系统（explore/research 隔离子代理） | `agent/` |
| 无可复用技能指令 | ✅ 技能系统（SKILL.md + /skill 命令 + 3 内置技能） | `skill/` + `cli/slash/skill.ts` |
| MCP 启动后不可管 | ✅ /mcp 动态管理（connect/disconnect/status） | `cli/slash/mcp.ts` + `mcp/manager.ts` |

### 8.4 v2.1 已解决

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| 子代理仅内置只读工具 | ✅ allowedMcpServers 声明加载 MCP 工具（explore→filesystem、research→filesystem/github；服务不可用降级） | `agent/spawner.ts` |
| 技能不可组合、无市场 | ✅ @skill 递归展开（≤3 层 + 循环检测）+ @agent 引用 + /skill install/search/update | `skill/loader.ts` + `cli/slash/skill.ts` |
| 无项目级结构化记忆 | ✅ 轻量知识图谱（JSONL + 内存邻接表索引 + LRU，按项目隔离），knowledge_* 5 工具 + 双源记忆注入 | `knowledge/` + `tools/knowledge.ts` + `loop/memory-injector.ts` |
| 无自动化代码评审 | ✅ Reviewer Agent（/review）：9 维审查聚合 5 并行子代理 → 聚合排序 → 自动测试 | `reviewer/` + `cli/slash/review.ts` + `ui/ReviewReport.tsx` |
| 长会话/长回复性能退化 | ✅ 系统性 O(n²)→O(n) 优化（O_APPEND / chunk join / registry 缓存 / 邻接表 / 懒加载 / 流式节流） | session/loop/tools/knowledge/ui |

### 8.5 v3.0 已解决

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| 单 Agent 无法胜任复杂任务 | ✅ 多 Agent 团队：Orchestrator 拆解 + DAG 调度（拓扑排序/并行/重试/冲突检测）+ 聚合交付 | `orchestrator/` + `agents/orchestrator.ts` |
| Coder↔Reviewer 无闭环 | ✅ 对抗性闭环：Coder 实现 → Reviewer 审查（approve/reject）→ QA 验证 → 修复循环 ≤ 5 次，超限回滚 | `orchestrator/loop.ts` |
| 多文件修改无法原子回滚 | ✅ 任务级事务快照（SnapshotManager）+ `concertoai snapshot clean` + 外部修改检测 + registerWrite 动态登记（Agent 写盘路径未知时兜底快照） | `orchestrator/transaction.ts` + `cli/snapshot.ts` + `cli/team.ts` |
| 无可复用的 Agent 分发机制 | ✅ Agent 市场：/agent install/remove/list + 技能 promote（sha256 + 接口合规检查，复用技能市场架构） | `market/` + `cli/slash/agent.ts` |
| 多 Agent 协作不可观测 | ✅ 调用链追踪（TraceStore LRU）+ 审计日志（AuditLogger JSONL <10ms）+ 流程树面板 | `observable/` + `ui/ObservabilityPanel.tsx` |

### 8.6 v2.2 已解决

| 问题 | 状态 | 位置 |
| --- | --- | --- |
| 高峰时段 API 成本高且无法干预 | ✅ 高峰时段检测（工作日 9-12 / 14-18）+ 模型自动切换：peakTimeStrategy=ask/switch/ignore，可切到本地 ollama 模型（成本按 0 展示） | `core/` + `store/config.ts` + `cli/index.ts` + `cli/chat.tsx` + `ui/App.tsx` |

### 8.7 v3.1 已解决

- AI 自我修复闭环（verify 失败 → 分类 → lint 直修 / 简单类型模型修复 → 快照回滚，仅修自身）
- 多项目管理（注册表 + 会话/白名单/MCP 隔离矩阵 + `-p` 切换）
- 多租户登录（多账号 git-credential 模式 + API Key 解析链 + doctor 账号标注）
- 结构化错误增强（ToolResult code+suggestion + ToolRepairError 渲染兼容）
- Orchestrator CLI 入口（team / /orchestrate / audit export）+ /agent update + /review --severity
- trace 查询 O(n²) → O(n)（S4 优化）

### 8.8 v5.0 T8 已知局限（审批风险评估引擎）

| 局限 | 影响 | 处理 |
| --- | --- | --- |
| 规则**逐行**匹配，不做跨行上下文（W6 也不做列偏移） | `test-assertion-change` 在真实 git 历史 40 段 hunk 上的 7 次命中，全部是「断言随文案/价格改动一起重写」这类**非弱化**改动 | 保留为 medium 级提示；T9 UI 必须以「建议重点关注」而非「危险」措辞呈现；**不因为这条噪声就整条降级规则**（宁漏不误的另一面代价要如实保留） |
| 影响面只回答「谁 import 了我」（无 AST、无全库语义分析） | 间接引用（A→B→C）与动态拼接路径看不到 | `ImpactSummary.status` 明确 `ok / timeout / skipped / error`，T9 UI 硬约束：**不得把「未分析」呈现为「无影响」** |
| 规则表 15 条只覆盖常见模式，不追求完备 | 罕见风险形态（自定义 DSL / 领域专用写法）不会命中 | `config.riskRules.disabled` 可关闭单条规则（未知 id 静默忽略）；后续按真实误报/漏报迭代，**不靠堆规则**（堆规则的代价是误报与耗时双增） |
| ReDoS 防护依赖「规则作者收敛量词」这一人工纪律 | 新增规则若写 `\w+` / `.*` 会重新引入 O(n²) | 护栏用例「15 条规则 × 10 万字符长行逐条 <20ms」会把新增规则的退化立刻打红（全员遍历规则表，不是抽样） |

> 上表两条「T9 UI 硬约束」已由 T9 落地并加护栏：medium 措辞遍历 15 条规则断言全文无「危险」（`tests/ui/approval-text.test.ts`）；影响面四态文案互斥、`timeout/skipped/error` 下断言不含「无影响 / 0 个引用」。

### 8.8b v5.0 T9 已知局限（审批卡渲染，ADR-041 / §4 D70-D71）

| 局限 | 影响 | 处理 |
| --- | --- | --- |
| 折叠视图只保「⚠️ 行 ± 2 行」（`DIFF_CONTEXT_LINES`） | 多 hunk 的大改动默认看不到全貌 | 性能红线的**刻意代价**（默认 ≤12 行 `COLLAPSED_DIFF_LINES`）；`[v]` 一键展开（≤500 行 `MAX_FULL_DIFF_LINES` + 截断提示），折叠行尾明确写「还有 N 行未显示，按 v 查看」 |
| 「建议重点关注」行号由 hunk 头推算（`fileLineNumbers`） | hunk 头非标准 / 被截断时回退为 diff 下标，行号可能与真实文件有偏差 | 已如实授予兜底（不静默消失）；`focusLines` 与 hits 对不上时回退「距离最近命中」的文案，避免整块提示消失 |
| 散文折行 `maxLines` 有上限（说明区 6 行 / 其他 3 行） | 极端长文案末尾会被 `…` 收尾 | 上限只用于防异常输入撑爆卡片；正常文案（实测 76 格宽下中文 1-2 行）远达不到 |
| 影响面「不适用」与「未分析」是两种事实（`impactApplies=false`） | shell / 模型切换没有文件引用面 | 显示「不适用（该操作不涉及文件引用）」，**不冒充** `skipped`（「项目过大」会是假话），也不扫全库再说「0 个引用」 |

### 8.8c v5.0 T13 已知局限（场景提示 UI，ADR-045 / §4 D76-D77）

| 局限 | 影响 | 处理 |
| --- | --- | --- |
| `awaiting` 无法区分「正在连通」与「已静默失败」 | 提示可能与真实网络状态有一段时间差 | **有意为之**：提示内容是确定性事实（「你没有规则文件」），不假装知道网络状态；不做超时猜测（无阈值调参、无误判慢网） |
| 等待期用户补的需求**不排队**，只给回执 | 用户敲的第二句不会自动执行 | 回执明确写「正在等待模型回复…（Ctrl+C 中断；/hints off 可静音提示）」；若做消息队列，「哪句先执行」将不可预期，故不做 |
| `awaiting` 期间模型迟迟不回，仍需用户自行 Ctrl+C | 不会自动中断慢请求 | 不新增自动超时中断（会误杀合法慢请求）；用户已可随时 Ctrl+C 且会话已保存 |
| 提示行在**极窄终端**（宽度 < 命令 + 分隔符）下只剩命令 | 文案整句被丢弃，只剩可执行命令 | `renderHintLine` 的**刻意**取舍：宁可只说命令，也不给被截断/挤坏的「半条命令」（提示价值全在可复制执行） |
| 真流式输出期间提示不渲染（`streaming` 有字 / 有工具在跑） | 长输出过程中看不到提示 | 用户点名的硬要求②（不许与输出抢行）；提示会在回到 `idle` / 下一次 `awaiting` 时出现，且「每会话 1 次」不因此消耗 |

> 发布门：`scripts/pty-drive-t13.mjs` 四条断言（提示出现 / 灰字 dim / 单行不折行 / `/hints off` 生效含恢复方式）必须全 PASS，且跑后自证清理（PTY 全杀 + 临时目录删除 + 残留 0）。**单测全绿不算通过**——本任务三个真缺陷（永不提示 / 命令敲不进 / 折行劈开命令）全部是单测绿、真实终端红。

### 8.9 规划（v3.1+，详见 [v3.1-dev-plan-ai.md](../03-开发计划与任务/v3.1-dev-plan-ai.md)）

- **P0 AI 自我修复闭环（M1）**：`src/loop/self-heal/`（v3.2 M2 拆分）—— verify 四段（build/lint/typecheck/test）统一分类（`classifier.ts`，复用 `agents/qa.ts` `parseVerifyOutput`）→ lint 确定性 `lint:fix` / 简单类型错误模型修复（审批，`snapshot-guard.ts` applyModelFix 快照状态机）→ 增量 verify（`repair.ts`，lint 修复后仅 rerun lint 段）→ `/self-heal` + `concertoai self-heal`（`index.ts` runSelfHeal）
- **P1 多项目管理（M2）**：`concertoai project add/switch/list/remove/info` + 隔离矩阵（会话目录 / 审批白名单 / MCP 服务按项目隔离，全局配置/技能/Agent 共享）
- **P1 Orchestrator CLI 入口（M5）**：`concertoai team "<任务>"`（--dry-run 拆解预览）+ `/orchestrate` + `concertoai audit export` + `/agent update` + `/review --severity`
- **P2 多租户登录（M3）**：`~/.concertoai/accounts/<name>/config.json`（多 API Key，git credential 模式）+ `login/logout/whoami/account switch`
- **P2 结构化错误增强（M4）**：各工具错误带 `code` + `suggestion`（复用 M1 分类器）
- **评估项（E1~E4）**：点对点通信 / Docker 沙箱 / 评分系统 → 否决（维持 ADR-015/020）；TS7 → 延后 v3.2；S1（外部 Agent zod→JSON Schema）→ v3.2 可选
- **工程**：S4 trace 查询索引优化（parentTaskId → 子任务索引，消除 O(n²)）；版本归位（v2.2 + v3.1 预留功能随 v3.1.0 一并发布）

---

## 9. 术语表

| 术语 | 说明 |
| --- | --- |
| SSE | Server-Sent Events：服务器单向推送的事件流协议；DeepSeek 流式响应按 `data: {...}` 行下发，`[DONE]` 收尾 |
| JSONL | JSON Lines：每行一条 JSON 的文本格式；会话存档采用它，支持逐行追加与宽松续读 |
| fail-closed | 默认拒绝：审批回调未配置时，危险操作（编辑/命令）一律拒绝——宁可误拒，不可漏放 |
| 路径沙箱 | 所有工具路径基于项目根（ctx.cwd）解析，`..` 逃逸 / 绝对路径越界一律拒绝 |
| TTY | 交互式终端设备；chat 模式的 raw mode 输入依赖它，非 TTY 环境会友好报错 |
| token | 模型文本的最小计价单位；ConcertoAI 用 CJK 加权估算（中文 1 字 ≈ 1 token，其余 4 字符 ≈ 1 token） |
| BPE | Byte-Pair Encoding：主流 tokenizer 算法，v0.2 计划替换估算 |
| barrel | 汇总导出文件（src/index.ts），对外暴露统一的公共 API 入口 |
| hunk | diff 中一个连续变更块，形如 `@@ -a,b +c,d @@`（编辑工具的审批详情即 hunk 列表） |
| 白名单 | 用户提前授权的命令前缀（如 npm test），命中（词边界匹配）可免审批执行 |
| parallelSafe | ToolSpec 上的字段位，标记工具可否并行执行（T3.1 起由 loop 调度消费：组内并行、审批类串行） |
| active account | 当前生效的 API Key 账号指针（`~/.concertoai/accounts/active-account`），`whoami` 读取展示（v3.1） |
| 项目隔离 | 多项目管理下会话/审批白名单/MCP 服务按项目分目录存储，全局配置/技能/Agent 共享（v3.1） |
| self-heal | AI 自我修复闭环：`npm run verify` 失败 → 分类（lint/type）→ 自动修复 → 验证 → 回滚（v3.1） |
| check（只读体检） | `concertoai check`：跑既有检测（verify 或分项 build/lint/type/test）后给一句「能不能提交」的结论——**只看退出码判定通过与否**（解析只做失败归因）、**零写入**（不修、不建快照）、判不了就如实说判不了（v5.0 T15） |
| fix（报错自动修） | `concertoai fix`：`self-heal` 的**薄入口**——分类→修复→复验→回滚，最多 2 次超限转人工并保留现场；**动作优先级只有一份判定**（`strategyFor`，诊断与真修同源）、`--dry-run` 零写入且不需要 API Key、**每次写盘都要确认**（开跑前一道 + 模型写盘前逐道）、修不好只说真实存在的命令（v5.0 T16） |
| commit（一条命令提交） | `concertoai commit`：写完代码一条命令**本地**提交——体检（复用 `check`）→ 按真实暂存 diff 生成 message（无 Key 就用真实文件名兜底并如实说「未调用模型」）→ 展示 message + 文件清单 → **审批 y/N（默认 N）** → `git commit -F -`；**绝不 push/pull/rebase/force/no-verify**（子命令白名单 + 源码字面量双护栏）、`--yes` 只跳审批不跳体检、暂存区空默认不 `add -A`、冲突中拒绝、detached HEAD 警告后允许（v5.0 T17） |

---

*本文档与代码同步维护：修改架构/数据流/常量后请同步更新，并保持引用（文件/函数/常量名）与实现一致。*
