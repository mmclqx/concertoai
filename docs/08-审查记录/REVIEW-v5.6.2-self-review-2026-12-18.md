# REVIEW v5.6.2 自我审查报告（用户视角）

> 审查版本：**5.6.2**（候选 #6：`src/ui/ObservabilityPanel.tsx` 头注释对齐现行渲染判据）· 审查日期：2026-12-18
> 审查人：AI 自我审查（独立完成，不参考其他审查者；按 `AGENTS.md` 提交前自查第 12 条方法论：i18n 文案层沿数据流追踪 / 全项目同类模式扫描 / 追问控制流语义 / 区分当前正确 vs 模式脆弱）
> 审查视角：**用户视角四问**（`AGENTS.md` 版本强制工作流第 6 步）——① 第一次就跑通？② 失败怎么办？③ 退出是否体面？④ 新手能否上手？
> 方法论：**读数只认盘上实测**，不读代码推断。每条结论附出处——要么能在 [`11-手工测试结果/v5.6.2-test-result.md`](../11-手工测试结果/v5.6.2-test-result.md) 的原文里对拍，要么是一条本机可复跑的只读命令。
> 关联：[`07.14-手工测试报告-v5.6.2.md`](../07.14-手工测试报告-v5.6.2.md) · [`TASKS.md`](../03-开发计划与任务/TASKS.md) · 执行日志 [`execution-log-20261218-2309.md`](../execution-log-20261218-2309.md) · 上一份自审 [`REVIEW-v5.7-self-review-2026-12-18.md`](REVIEW-v5.7-self-review-2026-12-18.md)

---

## 〇、审什么：**本版无用户可见行为改动**

盘上事实（本机实测）：

- `git diff --stat 20bb66c..HEAD -- src/`（发版提交前）⇒ 只有 `src/version.ts | 2 +-`；再加本轮那一笔 ⇒ `src/ui/ObservabilityPanel.tsx | 4 +++-` 与 `src/version.ts`
- `CHANGELOG.md` 新增 `## [5.6.2] — 2026-12-18`，开篇明写「**本版无用户可见行为改动**」
- tarball 逐文件比对（对 registry 上的 5.6.1）：**183 文件同数**，`dist/` chunk 只因 `VERSION` 入包改名，归一化后 101/102 逐字一致，唯一不匹配的 `chat-*.js.map` 差的是内嵌源码里那段注释
- 三环境 verify **206 文件 / 3046 用例**同数（默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en`）

⇒ 本报告不假装演示新功能。四问按「用户敲的命令 + 本轮真正改到的那些文件」逐条复述，并把自审新发现单列在 §五。

---

## 一、第一次就跑通？—— **是**

- `--version` ⇒ `5.6.2`（exit 0）· `--help` ⇒ 33 行首屏（exit 0）（探针 1 原文）
- `chat` / `run` / 裸跑（无 Key，空目录，隔离 HOME）⇒ exit 1 + 第一句就是「⚠️ 未检测到 DeepSeek API Key —— ConcertoAI 需要它来调用模型」+ 三种配置方式（PowerShell / cmd / bash 各一行）
- `node scripts/smoke-install.mjs`（离线全局安装，装到临时前缀）⇒ **6/6**：两个 bin 垫片都非空且可执行、`concertoai --version` = `ccai --version` = `5.6.2`
- 真 PTY 首次运行（`pty-drive-v51 --only=s4`）⇒ **7/7 PASS**，`mock 命中 0 次｜exitCode=0`（缺 Key 不发请求 = 反向探针通电）
- `doctor` 零写盘（四种输入各连跑 2 次）⇒ **10/10**，`config.json` sha 恒 `128e06136eadf800`，无 `.v3.bak`；正例自证 sha → `065e10ba7429422a`

## 二、失败怎么办？—— **三问齐全，无堆栈**

| 命令（空目录 / 无 Key） | exit | 屏幕上有什么 | 三问 |
|---|---|---|---|
| `bogus-xyz` | 1 | `没有这个命令：bogus-xyz` / `查看全部命令：concertoai --help --all` | 错在哪 + 下一步 ✅ |
| `--bogus-opt` | 1 | `没有这个选项：--bogus-opt` / `查看用法：concertoai --help` | ✅ |
| `commit` | 1 | `❌ 当前目录不是 git 仓库（找不到 .git）。` / `💡 先初始化仓库：git init，然后 git add 你的改动，再运行 concertoai commit。` | ✅ |
| `check` | 1 | `⚠️ 当前目录没有可读取的 package.json —— 这里不是 Node 项目，无法体检。` / `💡 请在项目根目录运行；非 Node 项目请用对应生态的工具（如 pytest / cargo test）。` | ✅ |
| `review` | 1 | `❌ 当前目录不是 git 仓库，无法自动确定改动文件。` / `💡 请显式指定要审查的路径：concertoai review src/。` | ✅ |
| 拼错参数 `chat --auto-lo` | 1 | 给建议 `--auto-low`（smoke ④a）；`--bogus` 则给兜底且不瞎猜（④b） | ✅ |

- 13 条探针里 `exit 1` 的每一条首屏都是人话，**零 `at Object.<anonymous>` / 零 Node 堆栈**（探针 1 原文逐字）。
- 未测 / 已知：无 Key 时 `chat -r <不存在 id>` 先报缺 Key，看不到 v5.2 那句「没有这个会话 + 最近 5 个 id」（既有顺序，同 [`07.13`](../07.13-手工测试报告-v5.6.1.md) §六 C2）。

## 三、退出是否体面？—— **是**

- 真 PTY chat → Ctrl+C ⇒ 写交接单，四栏齐全，`> 退出原因: interrupted`，落点在 `~/.concertoai/handoffs/<hash>/handoff.md`（不在工程目录内 ⇒ `git status` 看不到）；再启动首屏出现「上次交接：用户中断（1 小时前）· <完整路径>」（探针 4 原文：**12/12 通过**）。
- 首次运行 Ctrl+C ⇒ 自己退出（`exitCode=0`，不是被超时杀），且**没擅自创建 `config.json`**（探针 3 原文）。

## 四、新手能否上手？—— **是**

- 无 Key 时屏幕给三种配置方式（PowerShell / cmd / bash 各一行）+ `concertoai login myname --key sk-...`；
- en 屏（`LUMEN_LOCALE=en`）：`--help` / `doctor` / `chat` 的 CJK 计数 **0 / 0 / 0**；
- 隔离自证：跑完 13 探针后 `cwd listing = []`（没往工程目录写东西）、`home listing = [".concertoai",".concertoai\\\\sessions"]`。

---

## 五、自审新发现（逐条）与处置

| # | 发现 | 依据 | 处置 |
|---|---|---|---|
| **1** | **本版 `src/` 只改注释 —— 「改注释不改行为」必须用打包产物证明，不能只说**（否则发个 patch 版就是把「注释」说成「行为修复」） | tarball 逐文件 sha256（探针 6b）：`dist/` 无 JS 逻辑差异，归一化后 101/102 一致；唯一不匹配 `chat-*.js.map` 的 `sourcesContent` 差的就是 `src/ui/ObservabilityPanel.tsx` 9–11 行注释（106 → 108 行） | ✅ 已写进 [`07.14`](../07.14-手工测试报告-v5.6.2.md) §一 第 5 条与 CHANGELOG 开篇 |
| **2** | **5.6.1 tarball 的 README 写「3044 用例 / 206 测试文件」**，而 5.6.1 之后同轮两笔测试改动把用例数推到 3046 ⇒ 线上 5.6.1 包里的这句话**当时就旧了** | 逐文件比对输出 `package/README.md: changed line numbers: 35`（`3044 用例` → `3046 用例`） | ✅ 本版 README 回填 3046 并进包；**历史 tarball 不可改**，按「不重建既有记录」如实记在 07.14 §五 C2 |
| **3** | **`chat-*.js.map` 里内嵌的是发版时的源码注释** ⇒ 注释改动会让一个 `.map` 文件内容变化（chunk 名也随之改，`.map` 内 `file`/`sources` 引用跟着变） | 归一化比对 `101/102`，唯一不匹配的就是它不仅 `sourcesContent` 变、`mappings` 指针也整体位移（源码行数 +2） | ✅ 如实记在 07.14 §3.3；**不是缺陷**，是 sourcemap 的正常行为 |
| **4** | **旧串 `< 100ms` 在 `src/` 仍有 4 处命中**（tokenizer WASM 预加载注释）——扫「同类过期读数」时会撞上，容易误判成漏改 | `git grep -n "< 100ms" -- src`：`cli/chat.tsx:288` / `cli/plan.ts:81` / `cli/run.ts:70` / `model/tokenizer.ts:139` | ✅ 逐条读过后确认与渲染判据无关（谈 WASM 加载约 100ms），**不动**；已在 07.14 §一 第 2 条写清「只剩无关处」 |
| **5** | `src/observable/audit.ts:9` 的「性能基准（§6.1）单条 < 10ms」与候选 #6 那一句**同族** ⇒ 一批改时会想一起改 | 读 `tests/observable/audit.test.ts`：仍断言 < 10ms ⇒ 注释**仍为真** | ✅ 按候选 #6 登记范围**不动**（不是漏改）；已在 07.14 §一 与 CHANGELOG 写明 |
| **6** | **本版写成时还没有 push 后的 CI run 读数**（`5.6.2` 未推） | 本轮开工时 `HEAD = 20bb66c`、`origin/main = 20bb66c`；push 在本提交之后 | ✅ 如实记在 07.14 §五 C4，读数另记 |

## 六、方法论四问（`AGENTS.md` 第 12 条）

| 问 | 答 |
|---|---|
| i18n 文案层沿数据流追踪 | 本版**零文案改动**（注释不含用户可见输出；`ObservabilityPanel` 渲染文本未动）⇒ en 屏 CJK 0/0/0 复测过（探针 1） |
| 全项目同类模式扫描 | `git grep "< 100ms" -- src` 得 4 处（均无关）+ `git grep "性能基准（§6.1）" ` 得 `ObservabilityPanel.tsx`（已改）+ `audit.ts:9`（仍为真，不改）⇒ 见 §五 #4 #5 |
| 追问控制流语义 | 本版**未改任何控制流**（唯一 `src/` 逻辑文件 `version.ts` 只改常量字符串；`ObservabilityPanel.tsx` 只改注释） |
| 区分当前正确 vs 模式脆弱 | 模式脆弱点已记：**「注释里写判据数字」天然会漂**（候选 #3 改测试时漏了这句，才有本候选）。本轮**没有**把它变成机械判据（如「注释里的数字必须与常量一致」的源码护栏）⇒ 如实记为未做的加固，不夹带 |

## 七、结论

**PASS（可发版）**：无用户可见行为改动、三环境 verify 同数全绿、打包产物逐文件可对拍、用户侧 13 探针 + 3 组真机探针 + 6/6 安装冒烟全绿；
五条遗留（`07.14` §五）全部已如实登记。**唯一没做到的是把「注释数字漂移」变成机械护栏**——记为下一步建议，不夹带本版。
