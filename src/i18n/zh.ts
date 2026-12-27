/**
 * 中文文案表：全项目唯一的用户可见文案来源（提示语/错误/审批框/状态条）。
 * 占位符格式 {key}，运行时用 fmt() 替换。
 */

import { MAX_LOOP_TURNS, MAX_TURNS_CAP } from '../loop/loop';

/**
 * 达到轮数上限的提示模板（`{turns}` = 本次**真实生效**的上限）。
 *
 * 为什么是模板而不是写死数字：上限可被 CLI `-t/--max-turns` 或 `config.maxTurns` 覆盖，
 * 文案若写死默认 50，用户设了 `-t 5` 却看到「已达 50 轮上限」——等于对用户说假话。
 * 调用方用 `fmt(t().errors.loopMaxTurnsTemplate, { turns })` 填入实际值。
 */
const LOOP_MAX_TURNS_TEMPLATE =
  '工具调用已达 {turns} 轮上限，进度已保留。你可以继续输入以让助手继续工作。';

export const zh = {
  cli: {
    // v5.0 T22：定位重写（用户定稿文案，勿改写）——把「安全约束」翻译成「你敢用」的产品价值
    description:
      'ConcertoAI —— 敢让你用来改生产代码的个人超级 CLI（终端 AI 开发助手，自带风险审批与一键治愈）',
    chat: {
      description: '进入交互式对话',
      // v5.1：低风险自动放行（默认关）
      // ⚠️ 文案纪律：只说「未命中已知风险规则」，**不许说「安全」**——low 的定义就是零命中，
      // 说成安全等于给安全错觉（见 src/core/auto-approve.ts 文件头）。
      //
      // v5.2 N3/N4 修的两处：
      // - N3：「不扫影响面」是维护者术语（对应实现 skipImpact: true），换成用户能懂的说法；
      // - N4：刻意不持久化这件事此前零指引，用户第二天还得重敲，且以为是自己用错了。
      //   补一句指向 config.allowlist（那条命令已存在且有用例，不是空头支票）。
      autoLow:
        '自动放行未命中已知风险规则的编辑（默认关；high/medium 与所有命令仍逐个确认；判定很快，不额外扫描影响范围）。本开关刻意不持久化，想长期免审批 shell 用 config.allowlist',
    },
    run: {
      description: '一次性执行任务',
      argument: '任务描述',
      autoApprove: '自动批准编辑与命令执行（谨慎使用；默认全部拒绝）',
    },
    resume: {
      description: '继续上次会话',
      argument: '会话 ID（省略时列出全部会话）',
    },
    list: {
      description: '仅列出历史会话，不进入对话',
    },
    plan: {
      description: '先生成执行计划，批准后自动执行',
      autoApprove: '自动批准计划与编辑/命令执行（谨慎使用）',
    },
    model: {
      description: '指定模型（默认 deepseek-v4-flash）',
    },
    // v5.0 架构修正：工具循环轮数上限（优先级 -t > config.maxTurns > 默认 MAX_LOOP_TURNS）
    // 范围与默认值都用常量拼（不写死数字）：改 `MAX_TURNS_CAP` / `MAX_LOOP_TURNS` 时
    // 帮助与报错自动跟随，不会出现「代码收 1-500、帮助说过 1-100」这种自相矛盾。
    maxTurns: {
      description: `工具循环轮数上限（1-${MAX_TURNS_CAP}；优先级：本次传参 > config.maxTurns > 默认 ${MAX_LOOP_TURNS}）`,
      invalid: `⚠️  -t/--max-turns 只接受 1-${MAX_TURNS_CAP} 的正整数（收到 {value}），已忽略本次传参，按配置或默认值执行。`,
    },
    balance: {
      description: '查询 DeepSeek 账户余额',
    },
    update: {
      description: '检查并升级到最新版本（--yes 跳过确认）',
      yes: '跳过确认直接升级',
    },
    init: {
      description: '分析项目并生成两份指南（AGENTS.md 给 AI + PROJECT_GUIDE.md 给人）',
      force: '覆盖已存在的文件（默认不覆盖，交互询问）',
    },
    // v5.0 T15：check 命令（提交前只读体检）
    check: {
      description: '提交前一条命令体检（只读，不修任何东西）',
      json: '输出结构化 JSON（供脚本/自动化消费）',
    },
    // v5.0 T16：fix 命令（报错自动修，self-heal 的推荐入口）
    fix: {
      description: '报错自动修（self-heal 薄入口：分类 → 修复 → 复验 → 回滚，每次写盘都审批）',
      dryRun: '只诊断并给出修复策略，不写盘（零写入，不需要 API Key）',
      autoApprove: '自动批准全部修复（谨慎；默认开跑前与每次写盘都要确认）',
    },
    // v5.0 T17：commit 命令（先体检 → 生成 message → 审批 → 本地提交）
    commit: {
      description: '一条命令提交（先体检，再生成 message 供你审批；只做本地提交，不推送到远程）',
      yes: '跳过 message 审批直接提交（CI 用；不会跳过体检）',
    },
    // v5.0 T18：review 命令（CLI 直达 9 维审查，与 TUI /review 同一引擎同一输出）
    review: {
      description: '按 9 个维度审查代码（默认审 git 改动的文件；与 /review 同一引擎）',
      fix: '审查后自动修可自动修的问题（建议级；每次写盘都会审批）',
      severity: '审查阈值：strict / normal / lenient（默认 normal）',
    },
    doctor: {
      description: '环境诊断（含 DeepSeek 账户余额）',
      // v5.0 T21：本地指标汇总开关（默认关闭时不记录，也不冒充有数据）
      metrics: '追加本地体验指标汇总（近 100 条：审批耗时/拒绝率、提示采纳、体检通过率、动词分布）',
      vscode: '追加 VS Code 健康诊断（进程数 / 崩溃转储 / AI 扩展 / argv.json）',
    },
    workflow: {
      description: '工作流管理（init/run/export/import，DAG 执行）',
    },
    lsp: {
      // v5.0 T20：功能冻结标注（FEATURE_FREEZE.md）——「只修不扩」在用户可见处说清楚
      description:
        '启动 Language Server（--stdio：保存即诊断 + CodeAction 一键修复）· 维护模式（只修不扩）',
      stdioRequired: 'lsp 命令需要 --stdio 参数（当前仅支持 stdio 传输）',
      stdio: 'stdio 模式（Content-Length 帧，供 VS Code 等客户端连接）',
    },
    plugin: {
      // v5.0 T20：功能冻结标注——插件市场停扩（新功能 PR 默认拒绝，见 FEATURE_FREEZE.md）
      description:
        '插件市场（install/search/list/remove/browse/recommend/popular）· 维护模式（停扩，只修 bug）',
      yes: '自动批准权限（非交互安装；默认逐项确认，fail-closed）',
    },
    reflect: {
      description: '拒绝复盘记录（list 查看 / clear 清空；本地 JSONL，零上传）',
      limit: '展示条数（默认 20）',
      yes: '清空时跳过确认（非交互环境必需）',
    },
    handoff: {
      description: '退出交接单（list 查看 / prune 清理；清理**默认只看不动**，加 --yes 才真删）',
      yes: '真删（不加则只列清单与判据，一个目录都不动）',
    },
    // ═══ v5.0 T22：以下文案此前**硬编码中文写在 cli/index.ts 里** ═══
    // 后果：修好 locale 之后，英文 help 只剩分段标题是英文、命令与选项描述仍中文，
    // 呈现「英中混排」——比全中文更难看。全部搬进字典后 zh/en 才有机会一致。
    snapshot: {
      description: '管理多文件事务快照（T3.6）',
      argument: 'list | clean（默认 list）',
    },
    project: {
      description: '多项目管理（v3.1 M2）：project add/list/remove/info',
    },
    team: {
      description:
        'Orchestrator 团队执行（v3.1 M5）：拆解需求 → 对抗性闭环（Architect/Coder/Reviewer/QA）→ 事务回滚兜底 · 维护模式（停扩，只修 bug）',
      dryRun: '仅输出拆解清单，不执行任何 Agent',
      autoApprove: '自动批准拆解方案与代码写盘（谨慎使用；默认全部审批）',
      parallel: '并行模式：拆解出的独立任务同时执行（也可自然语言触发）· 维护模式（停扩）',
    },
    selfHeal: {
      description: 'AI 自我修复闭环（v3.1 M1）：执行 npm run verify，失败自动分类→修复→验证→回滚',
      autoApprove: '自动批准模型修复（谨慎使用；默认全部拒绝）',
    },
    audit: {
      description: '审计日志（v3.1 M5）：audit export [--out <file>] 导出保序 JSON',
      out: '导出目标文件（缺省打印 stdout）',
    },
    login: {
      description: '登录账号（v3.1 M3）：交互输入 API Key 不回显；--key 非交互注入',
      key: '非交互注入 API Key（CI 场景）',
    },
    logout: {
      description: '登出账号（v3.1 M3）：清除 active 指针；--purge 删除账号文件',
      purge: '同时删除账号目录（含 Key 配置）',
    },
    whoami: {
      description: '显示当前账号（v3.1 M3）：账号名 + Key 后 4 位（打码）',
    },
    account: {
      description: '账号管理（v3.1 M3）：account list / switch <name>',
    },
    provider: {
      description:
        'Provider 管理（v4.0 M3）：provider list / auth <name> [--verify] / switch <name>',
      key: '非交互注入 API Key（auth 场景；CI 使用）',
      verify: '仅验证 Key 不保存（auth 场景）',
    },
    config: {
      description:
        '配置管理：config set provider <name> | config set approvalInsight <rich|plain> | config set reflections <on|off> | config set hints <on|off> | config set metrics <on|off> | config restore',
    },
    /** 跨命令共享选项：`--lang`（十几个命令都带）。 */
    lang: {
      description: '界面语言',
    },
    /** 全局（顶层）选项：`concertoai --project` / `--provider`。 */
    globalOptions: {
      project: '按已注册项目启动（等价 cd 到项目目录）',
      provider: '临时切换 Provider（本次进程生效；不写 config）',
    },
    // v5.0 C2：`-V` / `-h` 是 commander 自动注册的**默认选项**，说明文字默认英文。
    // 显式传文案后 `--help` 的选项表才不会有「两行英文夹在一堆中文里」。
    versionOption: '输出版本号',
    helpOption: '显示帮助',
  },
  errors: {
    noApiKey: '未找到 DEEPSEEK_API_KEY 环境变量，请先设置后再启动。',
    noTty:
      'chat 模式需要交互式终端。请直接运行 `concertoai chat`（不要通过管道/脚本调用），或使用 `concertoai run "<任务>"` 一次性执行。',
    modelCallFailed: '模型调用失败：{message}',
    /** 轮数上限提示模板（调用方用 fmt 填入本次生效上限，见 LOOP_MAX_TURNS_TEMPLATE）。 */
    loopMaxTurnsTemplate: LOOP_MAX_TURNS_TEMPLATE,
    /** 不掌握生效上限时的旧入口（等价「默认 MAX_LOOP_TURNS」）。 */
    get loopMaxTurns() {
      return fmt(LOOP_MAX_TURNS_TEMPLATE, { turns: MAX_LOOP_TURNS });
    },
    streamAborted: '生成已中断，已保留已生成内容。可重新输入继续。',
    streamInterrupted: '网络中断：{message}。已保留已生成内容，请重试。',
    planNeedsTty: 'plan 模式需要交互式终端来批准计划（或使用 --auto-approve）',
    unknownTool: '未知工具: {name}',
    invalidSessionId: '非法的会话 id: {id}',
    sessionNotFound: '会话不存在: {id}',
    projectRulesReadFailed: '项目规则读取失败',
    // v4.1 T2.1：未知异常「下一步」指引（safeAction 兜底）
    fatalNextStep:
      '💡 下一步：运行 `concertoai doctor` 检查环境；若为软件缺陷请附带上方错误报告反馈。',
    /**
     * 顶层兜底出口的前缀（`safeAction`）：`[ConcertoAI] 命令执行失败: <消息>`。
     *
     * K17 收尾时发现它一直硬编码中文——于是 `LUMEN_LOCALE=en` 的用户拿到的是
     * 「命令执行失败: Cannot reach the model endpoint…」这种中英混排。前缀与消息分开，
     * 才能保证「同一句话与用户选的语言一致」。
     */
    commandFailed: '命令执行失败',
    // ═══ v5.0 C1：commander 参数解析错误的本地化文案 ═══
    // 渲染点是 `src/cli/cli-errors.ts`（唯一出口）：它把 commander 的英文 message
    // 解析成**事实**（哪个 flag / 缺什么 / 期望几个），再从这里取措辞。
    // 因此这里的模板只负责「怎么说」，不许写死任何具体 flag 名（那会变成第二份事实源）。
    cliArgs: {
      unknownCommand: '没有这个命令：{name}',
      unknownOption: '没有这个选项：{flag}',
      tooManyArguments: '{command} 只接受 {expected} 个参数，收到 {received} 个：{details}',
      missingArgument: '缺少必需参数：{name}',
      optionMissingValue: '选项 {flag} 缺少参数值',
      missingRequiredOption: '缺少必需选项：{flag}',
      conflictingOption: '选项冲突：{flag} 不能与 {other} 同时使用',
      invalidArgument: '参数不合法：{message}',
      didYouMean: '你是不是想输入 {candidates}？',
      seeAllCommands: '查看全部命令：concertoai --help --all',
      seeHelp: '查看用法：concertoai --help',
      /** commander 换了措辞 / 未知 code 的回落模板：**保住原始事实**，不许空白。 */
      unknown: '参数解析失败：{message}',
    },
    // ═══ v5.0 K17：端点点不通 → 说清「哪个端点 + 怎么办」，而不是堆栈砸屏 ═══
    // 由 `src/cli/fatal-report.ts` 渲染（唯一出口）：message 是「事实」（打到哪、底层原因），
    // hint 是「下一步」。两者都由这里出，别再在命令里各写一份。
    endpointUnreachable: '连不上模型端点：{url}（{detail}）',
    endpointTimeout: '连接模型端点超时：{message}',
    endpointUnreachableHint:
      '💡 下一步：核对配置文件里的 providers.<provider>.baseUrl 是否写对，并确认网络 / 代理能到达该端点；本地模型（ollama / 自建网关）请确认服务已启动。',
  },
  // v5.0 T1：缺 API Key 中文引导（命令片段见 src/cli/api-key-guide.ts，跨语言一致故不入字典）
  missingApiKey: {
    title: '⚠️  未检测到 DeepSeek API Key —— ConcertoAI 需要它来调用模型',
    intro: '任选一种方式配置（推荐方式 1，当前终端立即生效）：',
    envTitle: '1. 设置环境变量',
    accountTitle: '2. 登录账号（保存到本地，之后无需重复配置）',
    accountHint: '（交互式输入不回显：concertoai login myname）',
    configTitle: '3. 写入配置文件（目录不存在时需先创建）',
    getKeyLabel: '获取 API Key：',
    nextStep: '💡 配置完成后运行 `concertoai doctor` 验证环境。',
  },
  // v5.0 T5：init 命令（双输出）
  init: {
    scanning: '🔍 正在分析项目（package.json / 源码 / 配置 / TODO）…',
    truncated: '⚠️  已达扫描上限 {count} 个文件，结果可能不完整',
    skippedFiles: 'ℹ️  跳过 {count} 个文件（超大或读取失败）',
    overwritePrompt: '{file} 已存在，是否覆盖？[y/N] ',
    existsNonTty: 'ℹ️  {file} 已存在，非交互环境不覆盖（如需覆盖用 --force）',
    writeFailed: '❌ 写入 {file} 失败：{error}',
    nothingWritten: '未写入任何文件（已存在且未覆盖）。如需重新生成请加 --force。',
    partiallySkipped: 'ℹ️  已跳过（保持原文件）：{files}',
    notAProject:
      '⚠️  当前目录看起来不是项目根目录（未找到 package.json / src / pyproject.toml / Cargo.toml / go.mod）',
    notAProjectHint: '💡 请在项目根目录运行 `concertoai init`，不会生成空文件污染目录。',
  },
  // v5.0 T15：check 命令（提交前只读体检：只读、零写入、不静默成功）
  check: {
    title: '🔍 提交前体检',
    modeVerify: '🔍 提交前体检（npm run verify）',
    modePerStage: '🔍 提交前体检（分项检测：{scripts}）',
    stagePass: '通过',
    stageFail: '{count} 个问题：{summary}',
    stageFailNoCount: '失败：{summary}',
    stageSkipped: '未执行（前一段失败）',
    stageUnknown: '结果无法判定（请查看原始输出）',
    stageNoScript: '未配置检测脚本',
    outputTruncated: '（该段输出共 {total} 行，已显示前 {limit} 行）',
    allPass: '✅ 可以提交（{stages} 全部通过，耗时 {seconds}s）',
    failed: '❌ {count} 项待修（{stages}）',
    conclusionHintSelfHeal:
      '💡 体检只读、不修任何东西；要自动修可以跑 `concertoai self-heal`（失败会自动回滚）。',
    nextTitle: '💡 下一步：',
    nextItem: '{index}. {command} — {why}',
    whySelfHeal: '跑 verify，失败自动分类修复（失败自动回滚）',
    whyLintFix: '自动修可自动修的格式与 lint 问题',
    noPackageJson: '⚠️  当前目录没有可读取的 package.json —— 这里不是 Node 项目，无法体检。',
    noPackageJsonHint:
      '💡 请在项目根目录运行；非 Node 项目请用对应生态的工具（如 pytest / cargo test）。',
    noScripts:
      '⚠️  未找到任何检测脚本（build / lint / typecheck / test 都缺）——没做检测就不算通过。',
    noScriptsHint:
      '💡 在 package.json 补上 lint / typecheck / test 脚本后重试，或运行 `concertoai init` 生成项目指南（含常用命令）。',
    runFailed: '❌ 执行 {script} 失败：{error}',
    timedOut: '⏱ {script} 超时（>{seconds}s），视为失败',
  },
  // v5.0 T16：fix 命令（报错自动修：self-heal 薄入口 + --dry-run 只诊断）
  fix: {
    title: '🔧 修复诊断（npm run verify）',
    passed: '✅ verify 全部通过，无需修复。',
    unattributed:
      '⚠️ verify 退出码非 0，但输出里没能定位到具体错误（修不修得先看清楚，请运行 `concertoai check` 看分段结论或人工查看原始输出）。',
    summaryLine:
      '共 {count} 个问题：可 lint 直修 {lint} 个 / 需要模型修复（写盘前审批）{model} 个 / 需人工 {manual} 个',
    planTitle: '💡 修复策略（最多尝试 {attempts} 次，超限转人工并保留现场）：',
    planLine: '{index}. [{stage}] {location}{code} — {action}{why}：{message}',
    moreErrors: '… 另有 {count} 条未显示（先跑 `concertoai check` 看分段结论，避免刷屏）',
    dryRunNotice: 'ℹ️  --dry-run：只诊断，未写任何文件、未执行 lint:fix、未建快照、未调用模型。',
    dryRunNext: '💡 去掉 --dry-run 即执行修复：`concertoai fix`（每次写盘都会单独征求你的同意）。',
    dryRunRunning: '[fix] 执行 npm run verify（只读诊断）…',
    verifyRunFailed: '❌ 无法执行 verify：{error}（请确认当前目录是项目根目录）',
    needsTty:
      '❌ 需要交互式终端来确认修复（编辑与命令一律审批）。先用 `concertoai fix --dry-run` 看诊断，或在 CI 中显式加 --auto-approve。',
    confirmStart:
      '即将运行 npm run verify 并尝试自动修复（最多 {attempts} 次；每次写盘都会单独确认）。继续？[y/N] ',
    cancelled: '已取消，未做任何修改。',
    approvalTitle: '🔧 即将写入：{summary}',
    approvalPrompt: '批准这次修复写盘？[y/N] ',
    noApiKey:
      'ℹ️  未提供 API Key：只执行 lint 直修，模型修复已跳过（配好 Key 后可自动修类型错误）。',
    failedHint: '❌ 已尝试 {attempts} 次仍未全部通过，转人工处理（修复无效的改动已自动回滚）。',
    sceneKept:
      '🗂  现场已保留：残留快照目录 {path}（用 `concertoai snapshot list` 查看、`concertoai snapshot clean` 清理）。',
    actionLintFix: 'lint 直修（npm run lint:fix）',
    actionModelFix: '模型修复（写盘前审批）',
    actionManual: '不自动修（转人工）',
  },
  // v5.0 T17：commit 命令（先体检 → 生成 message → 审批 → 本地提交；不碰远程）
  commit: {
    title: '📝 准备提交',
    branch: '📌 当前分支：{branch}',
    notRepo: '❌ 当前目录不是 git 仓库（找不到 .git）。',
    notRepoHint:
      '💡 先初始化仓库：`git init`，然后 `git add` 你的改动，再运行 `concertoai commit`。',
    gitMissing: '❌ 找不到 git 命令（可能未安装，或不在 PATH 里）。',
    gitMissingHint: '💡 安装 git 后重试（Windows: https://git-scm.com/download/win）。',
    conflict: '❌ 仓库正处于合并冲突中（存在 .git/MERGE_HEAD），现在提交会把冲突标记一起提交进去。',
    conflictHint: '💡 先解决冲突并对已解决的文件 `git add`，再运行 `concertoai commit`。',
    detached: '⚠️  当前处于 detached HEAD（不在任何分支上）。',
    detachedHint:
      '💡 提交后这些提交不属于任何分支，切走后容易丢；如需保留请先 `git switch -c <新分支名>`。',
    noStaged: '⚠️  暂存区是空的——没有可提交的改动。',
    noStagedHint: '💡 先 `git add <文件>`（或 `git add -A`）把改动放进暂存区。',
    untracked: 'ℹ️  还有 {count} 个未跟踪文件（当前不会被提交）。',
    addAllPrompt: '要自动执行 `git add -A` 把全部改动加入暂存区吗？[y/N] ',
    addAllNeedsTty:
      '❌ 需要交互式终端才能确认 `git add -A`（默认 N）；非交互环境请先自己 `git add` 再重试。',
    addAllSkipped: 'ℹ️  未自动暂存（默认 N）。',
    addAllDone: '✅ 已暂存 {count} 个文件。',
    addAllFailed: '❌ `git add -A` 失败：{error}',
    nothingToCommit: '没有可提交的改动，已退出（一条都没提交）。',
    checking: '[commit] 先体检（复用 concertoai check）…',
    checkPassed: '✅ 体检通过（耗时 {seconds}s）',
    checkFailed: '❌ 体检没过，本次不提交（一条都没提交）。',
    checkFailedHint: '💡 先运行 `concertoai fix` 修掉问题，再回来 `concertoai commit`。',
    costNotice: '💡 将调用模型生成 commit message（输入约 {tokens} tokens）。',
    localNotice: 'ℹ️  未调用模型（{reason}）：已按真实改动生成基础 message，请审批时核对内容。',
    localReasonNoClient: '未配置 API Key',
    localReasonModelFailed: '模型调用失败',
    localReasonModelEmpty: '模型没给出可用内容',
    messageTitle: '📝 生成的 commit message：',
    filesTitle: '📦 将提交 {count} 个文件：',
    filesMore: '  … 另有 {count} 个文件',
    diffTruncated: 'ℹ️  diff 超过 {limit} 字符，送模型时已截断（message 可能没覆盖最末尾的改动）。',
    confirmPrompt: '提交这条 message？[y/N] ',
    needsTty:
      '❌ 需要交互式终端来审批 commit message（默认 N）。非交互环境请显式加 --yes（--yes 也不会跳过体检）。',
    cancelled: '已取消，一条都没提交（暂存区保持原样）。',
    commitOk: '✅ 已提交。',
    commitOutput: '   {line}',
    commitFailed: '❌ 提交失败：{error}',
    localOnly: 'ℹ️  只做了本地提交，本次操作没有推送到任何远程仓库。',
    localSubject: 'chore: 更新 {count} 个文件',
    localEmptySubject: 'chore: 提交暂存区改动',
    localBodyPoint: '修改 {file}',
    localMore: '另有 {count} 个文件一并提交',
  },
  // v5.0 T18：review 命令（CLI 直达 9 维审查；默认审 git 改动文件，--fix 修可自动修的问题）
  review: {
    scopeChanged: '📂 审查范围：{count} 个改动文件（工作区 + 暂存区 + 未跟踪）',
    scopeTruncated:
      '  … 另有 {count} 个文件未纳入本次审查（一次最多审 {limit} 个；可显式传 path 分批审）',
    scopeGiven: '📂 审查范围：{path}',
    noChanges: 'ℹ️  没有可审查的改动（工作区 / 暂存区 / 未跟踪文件都是空的）。',
    noChangesHint: '💡 指定路径审查：`concertoai review <文件或目录>`。',
    notRepo: '❌ 当前目录不是 git 仓库，无法自动确定改动文件。',
    notRepoHint: '💡 请显式指定要审查的路径：`concertoai review src/`。',
    gitMissing: '❌ 找不到 git 命令（可能未安装，或不在 PATH 里）。',
    gitMissingHint:
      '💡 安装 git 后重试（Windows: https://git-scm.com/download/win），或直接指定路径：`concertoai review src/`。',
    invalidSeverity: '❌ 非法 severity 值: {value}。合法值: {values}',
    needsApiKey: '❌ 审查需要 API Key（9 维审查由 5 个审查子代理并行完成）。',
    needsApiKeyHint: '💡 先设置 DEEPSEEK_API_KEY，或运行 `concertoai provider auth deepseek`。',
    reviewing: '[review] 正在审查 {scope}（5 个审查子代理并行，可能要 1-2 分钟）…',
    gradingTitle: '🧮 9 维分级（A 级 = 严重 / B 级 = 中等 / C 级 = 建议）',
    dimLine: '  {dimension}：A{a} · B{b} · C{c}{evidence}',
    dimLineEmpty: '  {dimension}：无问题',
    // v5.0 K16：没审到的维度不许写「无问题」
    dimLineIncomplete: '  {dimension}：⚠ 未审到（{reason}）',
    evidence: '  证据 {locations}{more}',
    evidenceMore: ' 等 {count} 处',
    conclusionClean: '✅ 结论：无 A 级（严重）问题，可以继续（退出码 0）。',
    conclusionBlocked: '❌ 结论：{count} 个 A 级（严重）问题，先修再提交 / 合并（退出码 1）。',
    // v5.0 K16：审查不完整 → 明说「没审完」，并且给退出码
    conclusionIncomplete:
      '⚠️ 结论：本次审查不完整（{missing}/9 维没审到：{reasons}）——不代表「没问题」，退出码 1。',
    incompleteNextStep:
      '💡 下一步：按上面的「未完成」原因逐条处理后重跑 `concertoai review`；没审完的报告不能当作通过。',
    nextStep:
      '💡 下一步：`concertoai review --fix` 自动修可自动修的问题（建议级；每次写盘都会审批）；严重 / 中等级问题需你判断。',
    fixScope:
      '🔧 --fix 修复范围：可自动修的问题（建议级且能定位文件）；严重 / 中等级一律转人工，不动你的逻辑。',
    fixNoAuto: 'ℹ️  没有可自动修的问题，未做任何改动。',
    fixNeedsTty: '❌ 需要交互式终端来审批修复（编辑一律审批）；非交互环境请看完报告后人工修复。',
    fixProgress: '[review --fix] 正在修复第 {fixed}/{total} 个问题…',
    approvalTitle: '🔧 即将写入：{summary}',
    approvalPrompt: '批准这次修复写盘？[y/N] ',
    fixDone: '🔧 修复结果：已修 {fixed} 个 / 需人工 {manual} 个 / 已回滚 {rolledBack} 个。',
    fixRollbackHint: 'ℹ️  修复后体检没通过的问题已自动回滚，代码保持原样。',
  },
  // v5.0 T2：update 命令
  update: {
    checking: '🔍 正在检查更新（当前版本 {current}）…',
    upToDate: '✅ 已是最新版本（{current}），无需更新。',
    newVersion: '📦 发现新版本：{current} → {latest}',
    npxHint:
      '⚠️  当前为 npx 临时运行（未全局安装），升级到临时目录对您无意义。\n💡 请先全局安装：{command}',
    needConfirmNonTty: '提示：非交互式环境不会自动升级。如需升级请运行：{command}',
    confirmPrompt: '是否升级到 {latest}？',
    cancelled: '已取消，未做任何更改。',
    installing: '⏳ 正在安装 {latest} …',
    installOk: '✅ 已升级到 {latest}。重新运行 concertoai 生效。',
    installFailed: '❌ 安装失败：{error}',
    fetchFailed: '❌ 检查更新失败：{error}',
    manualHint: '💡 可手动升级：{command}',
  },
  // v5.0 T1：Node 版本提示（engines 要求 >= 22；不阻断，仅交互式终端提示）
  nodeVersion: {
    tooOld:
      '⚠️  当前 Node {current}，ConcertoAI 要求 {required}。本次命令仍会执行，但部分功能可能异常；如遇问题请先升级 Node。',
  },
  approval: {
    editTitle: '编辑文件',
    shellTitle: '执行命令',
    // v5.0 T6：模型切换审批（成本将上升时的确认框标题）
    modelTitle: '切换模型（成本将上升）',
    summaryEdit: '编辑文件 {path}',
    summaryShell: '执行命令: {command}',
    confirm: '批准 (y / Enter)',
    reject: '拒绝 (n / Esc)',
    // ── v5.0 T9：风险教学卡（rich 路径）。上面 6 个键是 plain 路径（v4.1.1 原貌）专用，
    //    两条路径共用 src/ui/approval-text.ts 同一套渲染函数，文案只需维护在这里。
    // ⚠️ 措辞红线：本组文案**不得出现「危险」二字**（medium 规则易误报，夸张措辞会让用户
    //    对全部提示麻木，见 ADR-040 已知局限 + ADR-041）。medium 统一用「中风险 / 建议重点关注」。
    levelTitle: {
      high: '⚠️ 高风险审批',
      medium: '🟡 中风险审批',
      low: '✅ 低风险审批',
    },
    action: {
      edit: '编辑',
      shell: '执行命令',
      model: '切换模型',
    },
    intentLabel: '操作意图：',
    intent: {
      create: '新建文件',
      modify: '局部修改（SEARCH/REPLACE）',
    },
    natureLabel: '改动性质：',
    noRiskPattern: '✅ 未检测到已知风险模式（已检查 {count} 类规则）',
    riskLabel: '风险点：',
    // medium / 易误报规则专用措辞（不是结论，只是「建议看一眼」）
    attentionLabel: '🟡 建议重点关注（中风险提示，非阻断）：',
    focusLabel: '💡 建议重点关注：第 {line} 行（{why}）',
    impactLabel: '影响面：',
    impactOk: '该文件被 {count} 个文件引用（{paths}）',
    impactOkZero: '未发现其他文件引用该文件（已扫描 {scanned} 个文件）',
    impactSkippedFiles: '，另有 {count} 个文件读取失败已跳过',
    // ⚠️ 措辞红线：未分析 ≠ 无影响。status 非 ok 时禁止出现「无影响」「0 个引用」。
    impactTimeout: '影响面未分析（超时 {ms}ms）',
    impactSkipped: '影响面未分析（项目过大，文件数超过 {maxFiles}）',
    impactError: '影响面未分析（读取失败）',
    // 第五态（T11）：低风险不做影响面扫描——如实说「没扫」，不说「项目过大」也不说「无影响」
    impactNotNeeded: '低风险改动，未做影响面扫描（仅中高风险才扫）',
    impactNotApplicable: '不适用（该操作不涉及文件引用）',
    hugeDiff: '共 {count} 行改动，风险分析已跳过（超大 diff）',
    // 发布门 12（v5.1）：四种「静默降级」必须说话。
    // 要求：① 四种各可区分（用户能知道是哪个原因）② 一律带上「仍按常规逐个确认」这句结论
    // ③ 不含「安全」二字（未分析 ≠ 安全，延续 D93 的文案纪律）。
    // 顺序与原因一一对应，由 approval-text.ts 的 PLAIN_DEGRADE_NOTICE_KEYS 单独映射（那张表是判定与文案的同源）。
    degradeConfigOff: '风险分析已关闭（配置里 approvalInsight=plain）⇒ 本次仍按常规逐个确认',
    degradeError: '风险分析失败（本次未能完成）⇒ 本次仍按常规逐个确认',
    degradeNonTty: '风险分析不可用（当前不是交互式终端）⇒ 本次仍按常规逐个确认',
    degradeCi: '风险分析不可用（CI 环境）⇒ 本次仍按常规逐个确认',
    diffFold: '… 还有 {count} 行未显示，按 v 查看完整 diff',
    diffTruncated: '… diff 已截断（共 {total} 行，仅显示前 {limit} 行）',
    diffFocusMark: ' ⚠️',
    keyApprove: '[y] 批准',
    keyReject: '[n] 拒绝（AI 将尝试更保守的方案）',
    keyExpand: '[v] 完整 diff',
    keyCollapse: '[v] 收起 diff',
    keyHelp: '[?] 说明',
    keyHelpClose: '[?] 收起说明',
    helpTitle: '这一屏在说什么',
    helpHigh: '⚠️ 高风险：命中高危规则（删除/覆盖/鉴权/密钥/越界），建议逐行看。',
    helpMedium: '🟡 中风险：命中易误报规则（超时/断言/依赖变更），只是「建议重点关注」，不是结论。',
    helpLow: '✅ 低风险：未命中已知规则；规则表覆盖有限，不代表一定安全。',
    helpSource: '规则来源：本地内置规则表（{count} 类），零模型调用、零网络、代码不上传。',
    helpDisable: '关闭方式：config.approvalInsight = "plain"（恢复 v4.1.1 原貌）。',
    helpKeys: '按键：[y] 批准 · [n] 拒绝 · [v] 展开完整 diff · [?] 收起本说明',
  },
  prompt: {
    placeholder: '输入你的需求…（Enter 发送 / Shift+Enter 换行 / Esc 退出）',
    // v5.0 T13：等待回复期间输入框是活的（否则断网时 /hints off 敲不进去），
    // 此时提交普通需求会被忽略——必须说清楚，不能静默吞掉（假按钮）。
    busyWaiting: '⏳ 正在等待模型回复…（Ctrl+C 中断；/hints off 可静音提示）',
  },
  status: {
    provider: 'Provider',
    model: '模型',
    tokens: 'token',
    cost: '成本',
    /**
     * 金额模板（v5.6 候选 3 ①，甲方案）：**`¥` 收进模板，不再由代码拼**。
     *
     * 此前 `StatusBar.tsx` 写成 `` `¥${cost.toFixed(4)}${t().status.yuan}` `` ——
     * 前缀 `¥` 硬编码、后缀 `yuan` 也是货币单位（zh=`'元'` / en=`'¥'`）
     * ⇒ en 屏上成了 `¥0.0000¥`（`¥` 出现两次），zh 屏上成了 `¥0.0000元`（同一件事说两遍）。
     * **不是重复渲染，是「模板本来就带一个 + 代码又拼一个」。**
     *
     * `{cost}` 由调用方 `toFixed(4)` 后传入——小数位数是**呈现**决定，留在调用方。
     */
    costValue: '¥{cost}',
    real: '真实',
    cacheHit: '缓存命中',
    /**
     * 括号模板（v5.6 候选 3 ②）：**括号形态由语言决定，不再硬编码在组件里**。
     *
     * 此前 `StatusBar.tsx` 三处直接写全角 `（…）`（:60 真实标记 / :63 档位 / :71 缓存金额），
     * 于是 en 屏上成了 `Cost: ¥0.0000（off-peak hours）`——**英文句子里夹一对全角括号**。
     * 现在三处共用这一条：zh 全角、en 半角（en 侧带前置空格，与英文排版一致）。
     *
     * 为什么不写成 `left`/`right` 两个键：那样每个调用点都要自己拼，
     * 「一处改半角、一处忘改」这种偏斜就防不住；模板一收，改形态只需改这一行。
     */
    paren: '（{inner}）',
    /** 缓存命中行的金额（v5.6 候选 3 ②）：只写「内文」，括号由 `paren` 统一套。 */
    cacheHitApprox: '约 ¥{cost}',
    /**
     * 成本算不出来时**如实说算不出来**（v5.6 候选 2 ②b）。
     *
     * 为什么不显示 `¥0.0000`：那是「看起来正常、实际是假话」——
     * K15 记的「回执本身变成假话」同族。用户看到 ¥0.0000 会以为「这次没花钱」，
     * 而真相是「我们没能算出这次花了多少」。**看起来不正常但说的是真话**更好。
     *
     * `{model}` 填当时的模型值（便于报 issue 时一眼看出是哪次）。
     */
    costUnavailable: '成本不可用（模型 {model} 未能计价）',
  },
  /**
   * 价格档位标注（v5.0 K18 / D89）。
   *
   * 此前是 `model/models.ts` 里 `tierLabel()` 写死的中文三元表达式，于是 `en` 用户
   * 看到的是「📊 Current DeepSeek V4 Flash 空闲价: …」——模板已切英文、只有档位词
   * 不跟随 locale。文案归字典后，档位词与整行同语言。
   */
  tierLabel: {
    peak: '高峰价',
    offpeak: '空闲价',
  },
  session: {
    resumed: '已恢复会话 {id}（{count} 条消息）',
    newSession: '新会话',
    listTitle: '历史会话（最新在前）',
    empty: '暂无历史会话',
    saved: '会话已保存: {id}',
    pickerHint: '↑/↓ 选择，Enter 确认，Esc / Ctrl+C 取消',
    // v5.8 M1：选择器里取消（Esc / Ctrl+C）—— 取消是正常选择，不是失败（退出码 0，不甩堆栈）
    pickCancelled: '已取消会话选择（未恢复任何会话）',
    noUserMessage: '（无用户消息）',
    // v5.2 边缘路径：`chat -r <id>` 读不到会话时**说人话**（此前直接甩 Node 堆栈）。
    // 三种失败分开说——把「读失败的所有原因」压成一句「没有这个会话」，就是 doctor N1 的同款错误。
    resumeInvalid: '会话 id 不合法: {id}（只允许字母、数字、下划线、点和短横线）',
    resumeNotFound: '没有这个会话: {id}',
    resumeReadFailed: '读取会话失败: {id}（{reason}）',
    resumeRecentTitle: '最近的会话（新 → 旧）:',
    resumeRecentCountSuffix: '条',
    resumeListHint: '查看全部会话: concertoai chat -l',
  },
  plan: {
    title: '执行计划',
    hint: '批准 (y / Enter) / 拒绝 (n / Esc)',
    approved: '计划已批准，开始执行',
    rejected: '计划已拒绝，未执行',
    // v5.0 T9：计划进度视图文案（原先硬编码在 modals.tsx，迁到 i18n 以满足
    // 「Ink 组件内零文案字面量」的护栏要求）
    progressTitle: '执行进度 {done}/{total}',
    progressFailedSuffix: '（{failed} 失败）',
    progressStep: '步骤{index}. {title}',
  },
  // v5.0 T10：拒绝复盘记录（本地 JSONL，零上传；`concertoai reflect` + 拒绝后的提示行）
  reflect: {
    listTitle: '拒绝复盘（{count} 条，最新在前）',
    listEmpty: '暂无复盘记录。拒绝一次编辑后会自动记一条（纯本地 JSONL，零上传）。',
    listSkipped: '⚠️ 跳过 {count} 条损坏行（文件被手工编辑或写入被打断）',
    listHint: '清空：concertoai reflect clear　·　关闭记录：concertoai config set reflections off',
    colTime: '时间',
    colLevel: '级别',
    colFile: '文件',
    colCategories: '风险类别',
    levelHigh: '⚠️ 高',
    levelMedium: '🟡 中',
    levelLow: '✅ 低',
    // 未分析 ≠ 低风险（与审批卡同一套措辞红线）
    levelUnknown: '— 未分析',
    noFile: '—',
    noCategories: '—',
    clearConfirm: '确定清空全部复盘记录？（y/N）',
    clearCanceled: '已取消，复盘记录未变更。',
    clearEmpty: '复盘记录本来就是空的，无需清空。',
    clearNeedsYes: '❌ 非交互环境需显式加 --yes 才能清空（避免脚本误删复盘历史）。',
    cleared: '✅ 已清空复盘记录：{path}',
    clearFailed: '❌ 清空失败：{message}',
    unknownAction: '未知 reflect 子命令: {action}（支持 list / clear）',
    usage: '用法: concertoai reflect list [--limit 20] | concertoai reflect clear [--yes]',
    limitInvalid: '⚠️ --limit 需为正整数，已按默认 {limit} 处理',
    // App 拒绝后的提示行（G8：只提示本地，绝不暗示上传）
    recorded:
      '📝 已记录到本地复盘（concertoai reflect list 查看，concertoai config set reflections off 可关闭）',
    recordFailed: '📝 复盘记录写入失败（已忽略，不影响审批结果）',
  },
  // v5.3 B4：交接单存量清理（`handoff list / prune`）。判断类文案必须**写出依据**，
  // 不只给数字——用户要能自己核对「为什么这个能删」。
  handoff: {
    title: '交接单目录：{path}（共 {total} 个）',
    // v5.4 候选 1：四类分开计数。「可清理 N 个」一个数说不清它是「会话文件查无」还是
    // 「项目路径不存在」——两者该不该删的判断完全不同，用户必须能分辨。
    summary:
      '  会话已核验 {keepRealSession} 个 ｜ 会话未核验 {keepUnverified} 个 ｜ 项目仍在 {keepProjectExists} 个 ｜ 可清理 {prune} 个',
    keepRealSession: '保留·证据',
    keepUnverified: '保留·未核验',
    keepProjectExists: '保留·项目在',
    prune: '可清理',
    // v5.4 候选 B：逐条清单的**判定理由**（`classifyHandoffDir` 的 `detail`）也走字典。
    // 为什么不与上面的标签合并：标签是短分类名（要按宽度对齐打印），`detail` 是自由理由句，
    // 两者用途不同；合并会让「标签」被迫容纳占位符。
    detailRealSession: '真实会话 {session}（已核验）',
    detailUnverified: '会话 {session} 无法核验（读不到会话目录，按保守保留）',
    detailNoHandoff: '目录里没有 handoff.md',
    detailProjectExists: '项目仍在 {project}',
    detailNoProject: '交接单里没有项目路径',
    detailProjectGone: '项目已不存在 {project}',
    detailSessionFileGone: '会话 {session} 的文件已不存在',
    // 两条理由拼一句时，**分隔符本身也是语言事实**（中文全角分号 / 英文分号+空格）
    detailJoin: '{base}；{why}',
    confirmYes:
      '将删 {count} 个（其中 {absentCount} 个是会话文件查无）；保留 {keepRealSession} 个（会话已核验）、保留未核验 {keepUnverified} 个（读不到会话目录）、保留 {keepProjectExists} 个（项目仍在）。确认删 {count} 个？',
    empty: '没有交接单目录（{path}）',
    listHint: '要清理上面标「可清理」的目录：concertoai handoff prune（先看），确认后加 --yes',
    nothingToPrune: '没有可清理的目录（全部带真实会话 id 或项目仍在）',
    dryRun: '以上 {count} 个可清理。本次未删除任何东西（默认 dry-run）。',
    dryRunHint: '确认无误后执行：concertoai handoff prune --yes',
    pruned: '已删除 {count} 个目录。',
    unknownAction: '未知 handoff 子命令: {action}（支持 list / prune）',
  },
  // v5.0 T12：场景提示（M3 场景可发现）。渲染在输入框上方单行灰字：
  // 不弹框、不进消息流、不打断流式；命令必须完整可直接复制执行（禁占位符）。
  hints: {
    missingProjectRules:
      '💡 这个项目还没有规则文件，concertoai init 可以生成 AGENTS.md（给 AI）+ PROJECT_GUIDE.md（给你）',
    repeatedVerifyFailure:
      '💡 构建或测试连续 2 轮没通过，可以让 AI 尝试自动定位并修复（失败会自动回滚）',
    // {file} 由引擎填充为具体文件路径；路径含空格时引擎会降级到下面那条文案
    repeatedEditRejection:
      '💡 你已经连续 2 次拒绝 {file} 的改动，可以让 Reviewer Agent 全面扫一遍再重试',
    // 拿不到可用文件路径时的降级文案（配合 `/review` auto 模式，不含占位符）
    repeatedEditRejectionNoFile:
      '💡 你已经连续 2 次拒绝了 AI 的改动，可以让 Reviewer Agent 扫一遍最近修改的文件再重试',
  },
  // v5.0 T13：`/hints` 斜杠命令（会话内静音 / 恢复 / 查看状态）
  hintsCmd: {
    off: '🔇 已关闭场景提示（仅本次会话）。恢复：/hints on　·　永久关闭：concertoai config set hints off',
    on: '💡 已开启场景提示（很克制：每会话最多 3 条，同一条 10 分钟内不重复）',
    statusOn: '💡 场景提示：已开启（每会话最多 {max} 条，同一条 {minutes} 分钟内不重复）',
    statusOff: '🔇 场景提示：已关闭（恢复：/hints on）',
    usage: '用法：/hints on | /hints off | /hints status',
    unknownAction: '未知 hints 子命令：{action}（支持 on / off / status）',
  },
  // v5.2 N2：`/approvals` 斜杠命令（查看本会话被自动放行的工具调用）
  approvalsCmd: {
    header: '本会话自动放行 {count} 次（未命中已知风险规则，未弹审批框）：',
    // 零记录必须有话可说——空回执会让用户以为命令没生效
    none: '本会话没有自动放行记录（所有改动都经过你确认）',
    more: '  …另有 {count} 次未列出',
    footnote: '提示：这些改动没有弹框；其余改动均为手动批准。',
    unknownTool: '未知工具',
    usage: '用法：/approvals（只读，列出本会话被自动放行的工具调用）',
  },
  // v5.0 T21：`/metrics` 斜杠命令（本地指标开关，默认 off、零上传）
  metricsCmd: {
    on: '📊 已开启本地指标（仅本次会话）。永久开启：concertoai config set metrics on　·　查看汇总：concertoai doctor --metrics',
    off: '📊 已关闭本地指标（仅本次会话，已有数据不动）。永久关闭：concertoai config set metrics off',
    statusOn:
      '📊 本地指标：已开启（只写本机 {path}，零上传；汇总：concertoai doctor --metrics；清空：/metrics clear）',
    // v5.0 T21：关闭态也给出文件位置——`/metrics status` 的契约是「开着没 + 文件在哪 +
    // 怎么汇总」，关了反而更需要知道文件在哪（要清空 / 要确认没在偷偷写）
    statusOff:
      '📊 本地指标：已关闭（文件位置：{path}，未开启时不写盘；开启：/metrics on；永久开启：concertoai config set metrics on）',
    cleared: '✅ 已清空本地指标（清掉 {count} 条）',
    clearedEmpty: '本地指标本来就是空的，无需清空。',
    clearFailed: '❌ 清空本地指标失败：{message}',
    usage: '用法：/metrics on | /metrics off | /metrics status | /metrics clear',
    unknownAction: '未知 metrics 子命令：{action}（支持 on / off / status / clear）',
  },
  // v5.9 T1.2：多账号命令（concertoai login / logout / whoami / account list|switch）
  accountCmd: {
    nonTtyPrompt: '需要交互式终端输入 API Key；非交互场景请用 --key <key>。',
    apikeyPrompt: '请输入 {name} 的 API Key（输入不回显）: ',
    emptyKey: '❌ API Key 不能为空。',
    overwritePrompt: '账号 {name} 已存在，覆盖原 Key？(y/N): ',
    cancelNotOverwritten: '已取消，未覆盖。',
    overwritten: '✅ 账号 {name} 已覆盖（{mask}）',
    loggedIn: '✅ 账号 {name} 已登录（{mask}）',
    notRegistered: '账号 {name} 未注册。',
    loggedOutPurged: '🗑️ 账号 {name} 已登出并删除账号文件（--purge）。',
    loggedOutKept: '👋 账号 {name} 已登出（账号文件保留；如需删除请加 --purge）。',
    whoamiNone: '当前未登录任何账号（无 active）。请运行 `concertoai login <name>`。',
    whoamiActive: '当前账号: {name}（{mask}）',
    whoamiMissing: '当前账号指针: {name}（账号配置缺失，请重新登录：concertoai login {name}）',
    listEmpty: '暂无已登录账号。',
    listHeader: '已登录账号：',
    listActive: '  {name} ★（当前）',
    listActiveMissing: '  {name} ★（当前，但账号文件缺失）',
    switchNotLoggedIn: '❌ 账号 {name} 未登录。请先运行 `concertoai login {name}`。',
    switched: '✅ 已切换到账号 {name}',
  },
  // v5.9 T1.2：`concertoai project` 命令组（add / list / remove / info / switch）
  projectCmd: {
    switchNotRegistered:
      '❌ 项目 {name} 未注册。请先运行 `concertoai project add {name} <path>` 注册。',
    switched: '✅ 已切换到项目 {name}（{path}）',
    switchHint:
      '提示：后续请用 `concertoai -p <name>` 或 `cd` 到该项目目录后启动 chat，以加载项目级白名单/MCP 配置。',
    addAlreadyExists: '❌ 项目 {name} 已注册，无法重复添加。',
    addFailed: '❌ 注册失败：{message}',
    added: '✅ 项目 {name} 已注册（{path}）',
    listEmpty: '暂无已注册项目。',
    listHeader: '已注册项目：',
    colName: '名称',
    colPath: '路径',
    colAddedAt: '注册时间',
    currentMark: '{name} ★（当前）',
    notRegistered: '项目 {name} 未注册。',
    removed: '🗑️ 项目 {name} 已卸载。',
    infoTitle: '项目：{name}',
    infoPath: '路径：{path}',
    infoAddedAt: '注册时间：{time}',
    infoWhitelist: '白名单：{value}',
    infoMcpServers: 'MCP 服务：{value}',
    unsetGlobal: '（未设置，使用全局）',
  },
  // v5.9 T1.2：`/agent` 斜杠命令（src/cli/slash/agent.ts）
  slashAgent: {
    usageInstall: '用法: /agent install <name> — 从市场安装 Agent',
    usageRemove: '用法: /agent remove <name> — 卸载已安装 Agent',
    usagePromote: '用法: /agent promote <skill> — 将技能升级为 Agent',
    usageUpdate: '用法: /agent update [name | --all] — 更新指定 Agent 或批量更新全部',
    unknownSubcommand:
      '未知子命令: {rest}。可用: /agent list | install <name> | remove <name> | promote <skill> | update [name | --all]',
    installOk:
      '✅ Agent {name} 安装成功（版本 {version}）！\n\n使用 /agent list 查看，/agent remove {name} 可卸载。',
    removeBuiltin: '❌ {name} 是内置 Agent，已随 ConcertoAI 分发，不可卸载。',
    removeNotInstalled: '❌ Agent {name} 未安装（使用 /agent list 查看已安装 Agent）。',
    removeOk: '🗑️ Agent {name} 已卸载。',
    registryUnreachable: '❌ 无法访问 Agent 注册表，请检查网络连接。',
    updateAllUpToDate: '✅ 所有已安装 Agent 均是最新版本，无需批量更新。',
    updateAllItemUpToDate: '- ⏭️ **{name}** 已是最新版本',
    updateAllDone: '📦 批量更新完成（{count} 个可更新）：\n\n{lines}',
    updateOk: '✅ Agent {name} 已更新到 {version}（{action}）。',
    updateUpToDate: '✅ Agent {name} 已是最新版本，无需更新。',
    updateListUpToDate: '✅ 所有已安装 Agent 均是最新版本。',
    updateListAvailable:
      '📦 可更新 Agent（{count} 个）：\n\n{lines}\n\n使用 /agent update <name> 更新。',
    promoteNoLoader: '❌ 技能加载器不可用，无法执行 promote（请通过对话启动 ConcertoAI）。',
    promoteOk:
      '✅ 技能 {name} 已升级为 Agent（版本 {version}）！\n\n生成位置：{dir}\n使用 /agent list 查看，原技能仍保留（/skill {name} 可继续调用）。',
    builtinItem: '- **{name}** {version} — {description} [权限: {perms}]',
    listBuiltinSection: '📋 Agent 团队（内置 {count} 个）：\n\n{lines}',
    listInstalledSection: '📦 已安装外部 Agent（{count} 个）：\n\n{lines}',
    listInstalledNone: '📦 已安装外部 Agent：无（使用 /agent install <name> 从市场安装）',
    listHint:
      '提示：内置 Agent 随 ConcertoAI 分发；外部 Agent 经市场安装，权限 fail-closed（未声明工具一律拒绝）。',
    updatableStatus: '（↑ 可更新到 {version}）',
    latestStatus: '（最新）',
    installedItemWithLatest: '- **{name}** {version}{status} — [权限: {perms}]（安装于 {time}）',
    installedItem: '- **{name}** {version} — [权限: {perms}]（安装于 {time}）',
    listHintWithUpdateAll:
      '提示：内置 Agent 随 ConcertoAI 分发；外部 Agent 经市场安装，权限 fail-closed（未声明工具一律拒绝）。使用 /agent update --all 可批量更新。',
  },
  // v5.0 T21：`doctor --metrics` 汇总（近 100 条；没数据就说没数据，不打印一堆 0%）
  metrics: {
    title: '本地体验指标',
    enabled: '已开启（本地 JSONL，零上传）',
    disabled: '未开启（默认关闭；开启：concertoai config set metrics on）',
    fileLine: '存储位置：{path}',
    empty: '暂无指标数据（开启后随使用自动累积）',
    skipped: '⚠️ 跳过 {count} 条损坏行（文件被手工编辑或写入被打断）',
    approvalLine: '审批：{count} 次 ｜ 平均 {avg}ms ｜ 中位 {median}ms ｜ 拒绝率 {rate}',
    suggestionLine:
      '提示：{count} 条 ｜ 可观测 {observed} 条 ｜ 采纳率 {rate}（无法观测 {unobservable} 条）',
    suggestionLineUnobservable: '提示：{count} 条 ｜ 采纳率无法评估（这份数据里没有可观测的行为）',
    checkLine: '体检：{count} 次 ｜ 通过率 {rate}',
    verbLine: '动词使用：{list}',
    noVerbs: '—',
  },
  balance: {
    available: '账户可用',
    unavailable: '账户不可用',
    empty: '无余额信息',
    line: '💰 余额：{symbol}{total}',
    // v5.0 T7：当前时段真实单价（高峰/空闲标注）
    // v5.0 K18：补「当前」与模型名之间的空格（原先「当前DeepSeek V4 Flash」，en 侧有空格）
    priceTier:
      '📊 当前 {model} {tier}：输入 ¥{input}/百万 · 缓存命中 ¥{cacheHit}/百万 · 输出 ¥{output}/百万',
    // v5.0 T7 修订：未配置节假日表时的如实提示（不静默算错）
    holidayNotConfigured:
      'ℹ️ 未配置法定节假日表（config.pricingHolidays）：节假日与调休日仍按「周一~周五 9-12 / 14-18」判断，可能显示错误档位。',
  },
  peakTime: {
    askSwitch:
      '当前处于高峰时段（工作日 9-12 / 14-18 点），是否切换到本地模型 {model}（{baseUrl}）以节省 API 成本？',
    switched: '已切换到本地模型 {model}（{baseUrl}）',
    declined: '已保持主模型 {model}',
    ignored: '高峰时段已配置为忽略切换，保持主模型 {model}',
    noInteractive: '非交互环境，跳过高峰模型切换，保持主模型 {model}',
  },
  doctor: {
    title: 'ConcertoAI 环境诊断',
    ok: '✅',
    fail: '❌',
    money: '💰',
    nodeLabel: 'Node.js',
    platformLabel: '平台',
    apiKeyLabel: 'API Key',
    apiKeySet: '已设置',
    apiKeyMissing: '未设置（无法查询余额）',
    configLabel: '配置文件',
    configOk: '{path}（可读，schema v{version}）',
    configMissing: '{path}（不存在，使用默认配置）',
    configBroken: '{path}（读取失败：{message}）',
    sessionDirLabel: '会话目录',
    sessionWritable: '{path}（可写）',
    sessionNotWritable: '{path}（不可写：{message}）',
    modelsLabel: '模型表',
    modelsCount: '{count} 个模型（{ids}）',
    modelsEmpty: '模型表为空',
    accountsLabel: '账号完整性',
    accountNoActive: '无 active 账号（可运行 concertoai login <name> 登录）',
    accountOk: 'active: {name}（账号完整）',
    accountBroken: 'active: {name}（账号配置缺失，请运行 concertoai login {name}）',
    balanceLabel: '账户余额',
    balanceAvailable: '账户可用',
    balanceUnavailable: '账户不可用',
    balanceSkipped:
      '未查询（未配置 API Key：环境变量 / concertoai login / 写 config.json 任一方式即可）',
    balanceFailed: '查询失败：{message}',
    balanceEntry: '{currency}: 总额 {total} ｜ 赠送 {granted} ｜ 充值 {toppedUp}',
    // VS Code 健康诊断（v3.4 M3 / doctor --vscode）
    vscodeTitle: 'VS Code 健康诊断',
    vscodeProcessLabel: 'Code 进程数',
    vscodeProcessOk: '{count} 个（正常）',
    vscodeProcessWarn: '{count} 个（偏多，建议关闭多余窗口，合并工作区）',
    vscodeProcessFail: '{count} 个（严重，疑似多窗口×AI 扩展组合爆炸，请立即关闭多余窗口）',
    vscodeProcessUnavailable: '无法检测（命令执行失败或超时）',
    vscodeDumpLabel: '崩溃转储',
    vscodeDumpOk: '无堆积（0 个）',
    vscodeDumpWarn: '{count} 个 / {size}（建议清理）',
    vscodeDumpFail: '{count} 个 / {size}（严重堆积，请清理）',
    vscodeDumpCleanCmd: '清理命令: {command}',
    vscodeAiExtLabel: 'AI 扩展',
    vscodeAiExtOk: '{count} 个（≤3，正常）',
    vscodeAiExtWarn: '{count} 个（>3，冗余 AI 扩展建议禁用/卸载）',
    vscodeAiExtUnavailable: '无法检测（code CLI 不在 PATH）',
    vscodeAiExtNotDisabled: '已装但未禁用: {ids}',
    vscodeAiExtSuggest: '建议: {command} 或写入 argv.json',
    vscodeArgvLabel: 'argv.json',
    vscodeArgvOk: '{path}（disable-extension 正确，禁用 {count} 个扩展）',
    vscodeArgvWarn: '{path}（存在但未配置 disable-extension）',
    vscodeArgvMissing: '未找到 {path}（无持久禁用配置）',
    vscodeArgvIneffective:
      '⚠️ 无效位置: %APPDATA%\\Code\\argv.json 存在但 VS Code 不读取（实际读取 ~/.vscode/argv.json），建议删除或移走',
    vscodeArgvInvalidField:
      '❌ 字段名错误: 复数 disable-extensions 只接受布尔值（true=禁用全部）；数组需用单数 disable-extension——VS Code 类型不匹配会静默忽略，禁用不生效',
    vscodeArgvInvalidValue: '❌ 值格式错误: disable-extension 必须为字符串数组',
    vscodeArgvPluralAll:
      '⚠️ disable-extensions: true = 禁用全部扩展（如需仅禁用指定扩展，请改用单数 disable-extension 数组）',
    vscodeArgvInvalidId:
      '❌ 扩展 ID 引号错误: 应为 JSON 字符串（以 " 开头和结尾，当前疑似无引号/单引号/尾逗号）',
    // v4.0 M3 T3.2：模型推荐区块
    recommendLabel: '模型推荐',
    recommendLine: '推荐 {provider}/{model}（月成本预估 ¥{monthlyCost}）——{reason}',
    recommendReasonLowLocal: '预算低 + 本地 Ollama 可用，0 成本可离线',
    recommendReasonLowCloud: '预算低 + 无本地模型，DeepSeek 低价位',
    recommendReasonMedium: '默认组合，成本/质量均衡',
    recommendReasonHighLarge: '复杂项目 + 高预算，优先最强模型',
    recommendReasonHighSmall: '高预算 + 轻量项目，OpenAI 性价比档',
    recommendLocalUnavailable: '本地 Ollama 探测失败（未推荐本地模型）',
    // v4.0 M3 T3.5：配置迁移完整性检测
    migrationLabel: '配置迁移完整性',
    migrationOk: 'v4 迁移完成（schema v2 + defaultProvider + providers）',
    migrationNotMigrated: '配置仍为 v3 格式（schema v1），启动时将自动迁移',
    // v5.2 N1：区分「配置文件不存在」与「是 v3 待迁移」。此前两者共用一句，
    // 导致新用户第一天被告知「你的配置是旧的」——而它根本不存在。
    migrationNoConfig: '尚无配置文件，将使用默认 v4 配置',
    migrationBackupOk: '备份存在: {path}',
    migrationBackupMissing: '备份缺失（未找到 config.v3.bak）',
    // v5.0 K1 修复：把「迁过但备份丢了」与「从没迁过、本来不需要备份」分开说
    migrationBackupLost:
      '备份丢失（本机做过 v3→v4 迁移，但找不到 config.v3.bak，无法回滚；如需回滚请从备份恢复）',
    migrationBackupNotNeeded: '无需备份（本机未做过 v3→v4 迁移，config 一开始就是 v4 格式）',
    // v5.2 N1（补完）：v3 待迁移分支**不能**复用 migrationBackupNotNeeded。
    // 那句写的是「config 一开始就是 v4 格式」，而本分支刚说过「你的配置是 v3」——
    // 同屏自我打脸换了半边脸而已（2026-11-13 手工实测发现，单测当时只断言了第一句）。
    // 事实是：migrateV3ToV4 写盘前会把原文件复制成 config.v3.bak，所以这里应当说「会备份」。
    migrationBackupPlanned: '迁移前会自动把原配置备份到 {path}',
    migrationSessionOk: '会话格式兼容（v4 只新增字段不破坏 v3 会话）',
    migrationIdempotentOk: '幂等（检测只读，重复执行无副作用）',
    // v5.0 K2 修复：Key 来源标注（config 回退让「引导写配置文件」这条真正可验证）
    apiKeyNoteEnv: '（环境变量优先）',
    apiKeyNoteConfig: '（来自配置文件 providers.deepseek.apiKey）',
    apiKeyNoteAccount: '（账号: {name} {masked}）',
  },
  reviewer: {
    // v4.0 M1 T1.6：autoFix 文案（/review --fix，审查→修复闭环）
    autofixBatchSummary: 'autoFix 批量修复 {count} 个建议（A 类）',
    autofixProgress: '正在修复第 {fixed}/{total} 个问题…',
    fixResultTitle: '🔧 修复结果',
    fixResultLine: '✅ 已修复 {fixed} 个 / ⚠ 需人工处理 {manual} 个 / ❌ 自动回滚 {rolledBack} 个',
    fixItemFixed: '✅ {location} — {title}',
    fixItemRolledBack: '❌ {location} — {title}（已自动撤销：{reason}）',
    fixItemManual: '⚠ {location} — {title}（{reason}）',
    reasonVerifyFailed: '修复后验证失败，已自动撤销',
    reasonManual: '需人工处理',
    // v5.0 K16：审查未完成（子代理失败/解析失败时不许说「未发现问题」）
    incompleteTitle: '本次审查未完成（{done}/9 维已审）',
    incompleteHint: '> ⚠️ 这不是「没问题」——下面这些维度**没有审到**，请先解决原因再重跑。',
    incompleteItem: '- {dimensions}：{reason}（{detail}）→ {action}',
    incompleteNoIssues:
      '⚠️ 本次没有发现任何问题，但**审查未完成**（见上）——不能当作「代码没问题」。',
    // v5.0 C4：0 问题时不再留「只有表头」的空表（读起来像渲染坏了）
    summaryEmpty: '✅ 9 个维度均无问题（无需汇总表）。',
    summaryEmptyIncomplete: '⚠️ 没有可汇总的问题，但审查未完成（见上）——不代表 9 维都干净。',
    reasonUnauthorized: '认证失败（API Key 无效或已过期）',
    reasonQuota: '账户余额不足 / 配额用尽',
    reasonNetwork: '网络不可达（断网 / DNS / 代理不通）',
    reasonTimeout: '子代理超时',
    reasonParseFailed: '模型回复无法解析为审查结果',
    reasonTurnLimit: '子代理达到轮数上限，结论不完整',
    reasonError: '其他错误',
    actionUnauthorized:
      '检查 Key：concertoai doctor；或重新登录：concertoai login <name> --key sk-...',
    actionQuota: '充值后重试：concertoai balance 查看余额',
    // K14：这里原先写死「确认代理可达 api.deepseek.com」——但在自定义端点
    // （企业代理 / 自建中转 / Ollama 网关）下，那句话会把人引到**错误的地址**。
    // 端点已可配置，提示词就不能再点名某一个域名。
    actionNetwork:
      '恢复网络后重试；若走了代理，请确认代理可达你配置的端点（默认 api.deepseek.com）',
    actionTimeout: '缩小审查范围（指定单个文件）或稍后重试',
    actionParseFailed: '重跑一次；反复出现请反馈（concertoai review 的模型输出无法解析）',
    actionTurnLimit: '缩小审查范围（指定单个文件）后重试',
    actionError: '稍后重试；持续失败请运行 concertoai doctor 排查环境',
    // v5.0 K7：自动测试三态（「没脚本」不等于「测试挂了」）
    testNotRunNoScript: '未运行（项目未定义 verify 脚本）',
    // v5.9 T1.2：ReviewReportView（/review 的 TUI 报告卡）—— 标题 / 分段 / 计数（`{total}` 不写死 9）
    reportTitle: '📋 Reviewer Agent 审查报告',
    reportScope: '审查范围：{scope}',
    reportTime: '审查时间：{time}',
    reportTestLine: '自动测试：{status}',
    reportSeverityLine:
      '严重程度：🔴 严重 × {critical} · 🟡 中等 × {medium} · 🟢 建议 × {suggestion}',
    reportIncomplete: '⚠️ 本次审查未完成（{done}/{total} 维已审）',
    reportIncompleteHint: '这不是「没问题」——下面这些维度没有审到，请先解决原因再重跑。',
    reportIncompleteItem: '• {dimensions}：{reason}（{detail}）',
    reportNoIssuesIncomplete: '⚠️ 本次没有发现问题，但审查未完成（见上），不能当作「代码没问题」。',
    reportClean: '✅ 未发现明显问题，代码质量良好。',
    reportCriticalTitle: '🔴 严重问题（{count}）',
    reportMediumTitle: '🟡 中等问题（{count}）',
    reportSuggestionTitle: '🟢 改进建议（{count}）',
    reportSummaryTitle: '📊 维度汇总',
    // TUI 逐条修复结果：fixed 复用 fixItemFixed；rolledback / manual 用 reportFixItem
    // （**没有**复用 fixItemRolledBack / fixItemManual —— 那两条的 zh 文案与 TUI 现渲染不同：
    //  多「已自动撤销：」前缀 / reason 缺省时会补「需人工处理」⇒ 复用会改变 zh 屏上输出）
    reportFixItem: '{icon} {location} — {title}{reason}',
    reportFixItemReason: '（{reason}）',
  },
  workflow: {
    // v4.0 M2 T2.6：工作流文案（concertoai workflow + /workflow）
    usage: '用法: concertoai workflow <list|init|run|export|import|create>',
    listEmpty: '暂无已安装工作流',
    listHint:
      '使用 `concertoai workflow init <模板>` 生成，或 `concertoai workflow import <文件>` 导入',
    listHeader: '已安装工作流（{count} 个）',
    initPrompt: '选择工作流模板：',
    initChoice: '输入编号或模板名: ',
    initAborted: '未选择模板，已取消',
    initUnknown: '未知模板: {name}',
    initDone: '已生成工作流 {name} → {file}',
    runMissing: '用法: concertoai workflow run <name>',
    runStart: '▶ 开始执行工作流 {name}（{steps} 个步骤）',
    runProgress: '正在执行 step {current}/{total}: {step}…',
    runOk: '工作流 {name} 执行成功',
    runFailed: '工作流 {name} 执行失败（失败步骤: {step}，跳过 {skipped} 个）',
    // v4.1 P0-1：循环依赖友好提示（不再 crash.log；提示环路径与修复建议）
    runFailedCycle:
      '工作流 {name} 检测到循环依赖（{cycle}）\n💡 请编辑 {name}.yml，移除互相依赖的 depends（如 A 依赖 B 且 B 依赖 A）后重跑。',
    runFailedNext:
      '💡 下一步：修复失败步骤后重跑：\n   concertoai workflow run {name}\n按 A 放弃的改动已自动回滚。',
    workflowNotFound: '工作流不存在: {name}（请先 workflow init 生成或 import 导入）',
    workflowParseError:
      '工作流 {name} 解析失败：{message}\n💡 请检查 YAML 语法（depends/files 请使用块状列表：\n   depends:\n     - lint）',
    exportMissing: '用法: concertoai workflow export <name>',
    exportTitle: '工作流 {name} 定义：',
    importMissing: '用法: concertoai workflow import <file>',
    importDone: '已导入工作流 {name} → {file}',
    importFailed: '导入失败: {error}',
    createMissing: '用法: concertoai workflow create "<自然语言描述>"',
    createFailed: '生成失败，请手动编写 YAML',
    createPreview: '生成的工作流预览（y 确认保存 / 其他取消）：',
    createConfirm: '保存此工作流? (y/N): ',
    createDone: '已保存工作流 {name} → {file}',
    createAborted: '已取消保存',
    failureHeader: '⚠️ 工作流执行失败',
    failureSummary: '💡 摘要：{summary}',
    failureStep: '❌ 步骤 {step} 失败',
    failureOptions: '[R]重试 [S]跳过 [F]修复后重试 [A]放弃',
    failurePrompt: '选择 (R/S/F/A): ',
    failureFixWait:
      'ℹ️ 步骤 {step} 需手动修复。请修改代码后按 Enter 重试；输入 a 放弃（整体回滚）。{seconds} 秒无输入将自动放弃。',
    failureFixPrompt: '等待修复完成 (Enter 重试 / a 放弃): ',
    failureFixInvalid: '无效输入（Enter 重试 / a 放弃）。',
    // v4.1 T1.4：运行前环境预检 + 轻量自动初始化
    preflightMissing: '⚠️ 环境未就绪（{count} 项缺失）：',
    preflightItemScript: '  - 缺少脚本 {name}（可自动初始化）',
    preflightItemDep: '  - 依赖未安装: {name}（可自动安装）',
    preflightItemConfig: '  - 配置文件缺失: {name}（可自动生成）',
    preflightItemManual: '  - 缺少脚本 {name}（不可自动初始化，请手动配置）',
    preflightAskInit: '是否自动初始化以上可修复项? [Y/n]: ',
    preflightPlanTitle: '将执行以下初始化操作（全部需你确认）：',
    preflightPlanCmd: '  $ {command}',
    preflightPlanWrite: '  ✎ 写入 {file}',
    preflightPlanScript: '  ✎ package.json scripts.{name} = {command}',
    preflightConfirm: '确认执行初始化? (y/N): ',
    preflightInitDone: '✅ 环境初始化完成',
    preflightInitFailed: '❌ 初始化失败：{error}（未继续执行，请修复后重试）',
    preflightSkipped: '已跳过初始化，按现有配置继续执行（缺失步骤可能失败）',
    preflightContinue: '仍有不可自动修复的缺失项。是否继续执行? (y/N): ',
    // v4.1 P1-4：用户拒绝继续（n）时明确说明已停止，不再静默退出
    preflightStopped: '已停止执行，请先配置缺失项后重试。',
    preflightNoTty: '非交互环境且环境未就绪，已停止执行。请先配置缺失项后重试。',
    approveStep: '⏸ 步骤需要审批，命令: {command}',
    approvePrompt: '批准执行? (y/N): ',
    inferFound: '检测到步骤间可能存在依赖关系：',
    inferPrompt: '是否添加这些 depends 依赖? (y/N): ',
    inferSkipped: '已跳过依赖推断（保持原配置）',
    // v5.9 T1.2：parser.ts —— schema 校验消息（zod 在 parseWorkflowYaml 内按需建 schema，不进模块级常量）
    stepNameRequired: '步骤名不能为空',
    stepRunRequired: 'run 命令不能为空',
    wfNameRequired: '工作流名不能为空',
    wfNamePattern: '工作流名仅允许字母/数字/下划线/连字符',
    stepsRequired: '至少需要一个步骤',
    // v5.9 T1.2：parser.ts —— YAML 子集解析报错（`第 {line} 行：…`）
    parseEmptyYaml: '工作流 YAML 为空',
    parseTopIndent: '第 {line} 行：顶层键不允许缩进',
    parseTopKeyValue: '第 {line} 行：无法解析的顶层键值对',
    parseTopKeyMissingValue: '第 {line} 行：顶层键 {key} 缺少值',
    parseVersionNumber: '第 {line} 行：version 必须为数字',
    parseUnknownTopKey: '第 {line} 行：未知顶层键 {key}',
    parseMissingSteps: '工作流缺少 steps 列表',
    parseValidationFailed: '工作流校验失败（{detail}）',
    parseStepIndent: '第 {line} 行：steps 列表项必须以 "- " 开头且缩进一致',
    parseStepNameFirst: '第 {line} 行：步骤列表项必须以 "- name: <名称>" 开头',
    parseStepFieldIndent: '第 {line} 行：步骤字段缩进不一致',
    parseStepFieldUnparsable: '第 {line} 行：无法解析的步骤字段',
    parseFieldMustBeList: '第 {line} 行：{key} 必须是列表（下一行以 "- " 开头）',
    parseStepFieldMissingValue: '第 {line} 行：步骤字段 {key} 缺少值',
    parseRetryNumber: '第 {line} 行：retry 必须为数字',
    parseListItemIndent: '第 {line} 行：列表项必须以 "- " 开头且缩进一致',
    parseListItemEmpty: '第 {line} 行：列表项不能为空',
    // v5.9 T1.2：parser.ts —— 依赖推断 reason（规则表只存稳定键名，消费处取 t()）
    inferReasonPublishBuild: 'publish 前通常需要先 build',
    inferReasonTestBuild: 'test 前通常需要先 build',
    inferReasonTypecheckLint: 'lint 与 typecheck 通常一起做（先 lint 后 typecheck）',
    inferReasonTypecheckBuild: 'typecheck 前通常需要先 build',
    inferReasonBuildLint: 'build 前通常需要先通过 lint',
  },
  plugin: {
    // v4.0 M4 T4.1~T4.5：插件市场文案（concertoai plugin + /plugin）
    usage: '用法: concertoai plugin <install|search|list|remove|browse|recommend|popular>',
    // 分类（browse 展示：图标 + 名称）
    categoryTool: '🔧 工具',
    categoryWorkflow: '📋 工作流',
    categoryAgent: '🤖 Agent',
    // install
    installMissing: '用法: concertoai plugin install <name>',
    installSearching: '🔍 正在匹配注册表: {name}…',
    installStart: '📦 正在安装 {name}@{version}…',
    installOk:
      '✅ 插件 {name}@{version} 安装成功 → {dir}\n\n在 chat 中输入 /plugin list 查看，或按插件文档使用。',
    installUpdated: '✅ 插件 {name} 已更新到 {version} → {dir}',
    installFailed: '❌ 插件安装失败：{message}',
    installCanceled: '已取消安装 {name}（权限未获批准，未写入任何文件）。',
    installAlready: '📦 {message}',
    // 权限清单（T4.2：彩色图标一眼看懂）
    permissionTitle: '🔐 权限清单（安装后运行时可验证，未声明权限一律拒绝）:',
    permissionConfirm: '确认安装? (y/N): ',
    permissionEmpty: '（无权限声明——只读模式，敏感操作一律拒绝）',
    // search
    searchMissing: '用法: concertoai plugin search <keyword>',
    searchTitle: '🔍 插件市场（{count} 个）:',
    searchEmpty: '未找到匹配 "{keyword}" 的插件。',
    searchHint: '\n\n使用 concertoai plugin install <name> 安装。',
    searchInstalled: ' [已安装 {version}]',
    // list
    listEmpty: '暂无已安装插件。',
    listHint:
      '使用 `concertoai plugin browse` 浏览市场，或 `concertoai plugin install <name>` 安装。',
    listHeader: '已安装插件（{count} 个）:',
    // remove
    removeMissing: '用法: concertoai plugin remove <name>',
    removeOk: '✅ 插件 {name} 已卸载。',
    removeNotFound: '❌ 插件 {name} 未安装（无法卸载）。',
    // browse（T4.1a：分类浏览含下载量 + 评分）
    browseMissing: '用法: concertoai plugin browse [category]（category: tool / workflow / agent）',
    browseHeader: '📚 插件市场（{category}，{count} 个）:',
    browseAll: '全部',
    browseLine: '- **{name}** {version} — {description}（⬇ {downloads} ⭐ {rating}）',
    browseEmpty: '该分类暂无插件。',
    // recommend（T4.1a：项目特征启发式）
    recommendHeader: '💡 检测到项目特征，为你推荐:',
    recommendReasonExpress: '检测到 Express → 推荐 api-docs（自动扫描路由生成 API 文档）',
    recommendReasonTodo: '检测到 TODO/FIXME 标记 → 推荐 todo-tracker（跟踪待办生成清单）',
    recommendReasonRelease: '检测到 package.json → 推荐 release-helper（版本检查 → 门禁 → 发布）',
    recommendReasonGit: '检测到 git 仓库 → 推荐 git-status（一键查看分支/暂存/未跟踪）',
    recommendEmpty: '未检测到明确项目特征，试试 `concertoai plugin browse` 浏览全部插件。',
    // popular（T4.1a：Top 10）
    popularHeader: '🔥 社区热门插件 Top {count}:',
  },
  provider: {
    // v4.0 M3 T3.1/T3.2b：Provider 管理文案
    listTitle: '可用 Provider：',
    statusOk: '可用',
    statusDegraded: '降级',
    statusUnavailable: '不可用',
    defaultLabel: '默认',
    ollamaLocalHint: '本地模型（Ollama）——成本 0，可离线',
    switchHint: '切换：concertoai provider switch <name> 或 concertoai --provider <name> 临时切换',
    switchUnknown: '未知 Provider: {name}（请先配置 providers.{name}）',
    switchDone: '已持久化切换默认 Provider → {name}',
    authUnknown: '未知 Provider: {name}（仅支持 deepseek / openai）',
    authPrompt: '输入 {name} API Key（不回显）:',
    authNoTty: '非交互终端无法回显隐藏输入，请用 --key <key> 非交互注入',
    authEmpty: 'API Key 不能为空',
    authCanceled: '已取消认证（Ctrl+C）',
    authFailed: '❌ Key 验证失败：',
    authOk: '✅ Key 验证通过',
    authVerifyOnly: '（--verify 仅验证，未保存）',
    authSaved: '✅ 已保存 {name} API Key 至 accounts/（0600）+ 设为 active',
    authSaveFailed: '❌ 保存失败：',
    // T3.4 fallback + T3.2a 成本提示（状态条）
    fallbackNote: '主模型 {primary} 不可用，已切换至 {fallback}（原因：{reason}）',
    costCompare: '已切换至 {current}，预估成本约为 {baseline} 的 {ratio} 倍',
    costCompareLocal: '当前使用本地模型（Ollama），成本为 0，可离线',
    sessionCostCompare: '本次消费 ¥{actual}（{current}），如用 {baseline} 约 ¥{estimate}',
  },
  selfHeal: {
    // 阶段标签（v3.3 S1：selfHealPhaseLabel 移入 i18n）
    phaseVerify: '执行 verify',
    phaseLintFix: 'lint 修复',
    phaseModelFix: '模型修复',
    phaseVerifyFix: '修复后验证',
    phaseRollback: '回滚',
    phaseDone: '完成',
    // 尝试动作标签（v3.3 S1：actionLabel 移入 i18n）
    actionLintFix: 'lint 直修',
    actionModelFix: '模型修复',
    actionSkip: '跳过',
    // 报告文案（formatSelfHealReport）
    verifyPassedNoFix: '✅ verify 全部通过，无需修复',
    repairedPassed: '✅ self-heal 修复完成：verify 全部通过',
    exceeded: '❌ 修复超限（已尝试全部次数），请人工处理',
    verifyFailed: '❌ verify 失败，请人工处理',
    repairProcessTitle: '### 修复过程',
    attemptLine: '{n}. 第 {attempt} 次尝试：{action}{fixes} {outcome}',
    unknownReason: '未知原因',
    rolledBack: '→ ❌ 已回滚（{reason}）',
    notFixed: '→ ⏭ 未修复（{suggestion}）',
    skipped: '→ ⏭ 跳过',
    verifyPassed: '→ ✅ verify 通过',
    keepGoing: '→ 🔁 继续（仍有错误）',
    remainingTitle: '### 剩余错误（{count} 个，转人工）',
    snapshotCommitted: '快照已提交，无残留。',
    snapshotProtection:
      '⚠️ 已启用快照保护：修复无效的变更已回滚；残留快照可用 `concertoai snapshot list` 查看。',
    snapshotWarning:
      '⚠️ 快照保护未生效：本次模型修复快照登记失败，无法自动回滚（请人工检查变更内容）。',
    // feedback 数据层（v3.4 T1.4 I1：suggestion 文案走 i18n，--lang en 下报告不混合中英）
    feedbackBuildFailed: '构建失败：请检查 tsup.config.ts 入口、缺失依赖或导出语法',
    feedbackTestFailed: '测试失败：请检查测试断言或被测试模块实现（self-heal 不自动修测试）',
    feedbackTypeError:
      '类型错误（{code}）：请手动补全类型标注或调整类型（self-heal 仅自动修缺 import / 缺标注）',
    feedbackFormatError: '格式错误：请运行 npm run lint:fix 自动修复',
    feedbackUnknown: '未知错误：请人工检查',
    feedbackDenied: '用户拒绝了自动修复，请手动处理',
    feedbackWriteFailedRolledBack: '修复写盘失败，已回滚，请手动处理',
    feedbackWriteFailed: '修复写盘失败，请手动处理',
    // repair.ts 调试日志（v4.0 M1 T1.6：I4 遗留，日志语言化）
    logLintFixAttempt:
      '[self-heal] 第 {attempt} 次尝试：执行 npm run lint:fix（{count} 个 lint 错误）',
    logLintFixFailed: '[self-heal] lint:fix 执行失败，剩余 type 错误已跳过（环境问题），转人工',
    logModelFixAttempt: '[self-heal] 第 {attempt} 次尝试：模型修复类型错误 {code} @ {file}:{line}',
    logRemainingManual: '[self-heal] 剩余错误不可自动修复，转人工',
  },
  team: {
    // v4.0 M5：多 Agent 并行执行（team --parallel）
    parallel: {
      taskPrefix: '任务 {taskId} ',
      taskDone: '⚡ 任务 {taskId} 并行完成',
      taskFailed: '❌ 任务 {taskId} 并行失败',
      fallbackSerial: '无法拆解为可并行任务，已按顺序执行',
      conflict: '⚠️ {taskA} 和 {taskB} 都修改了 {file}，请检查保留哪个版本',
      summaryOk: '✅ {count} 个任务全部完成',
      summaryPartial: '⚠️ 完成 {ok} 个 / 失败 {failed} 个（{failedIds}）',
    },
  },
  ui: {
    thinking: '思索中',
    // v5.6 候选 3 ③：消息角色标签（`App.tsx` 原先在渲染路径里写死 `'你'` / `'助手'` / `'工具'`）。
    // 它是**呈现层事实**，与语言绑定 ⇒ 进词典；`roleTool` 同时是「工具名为空」时的兜底标签。
    roleUser: '你',
    roleAssistant: '助手',
    roleTool: '工具',
    toolRunning: '执行工具: {name}',
    // v5.1 T2.2：步序（**刻意不含总数** —— chat 主循环的步数由模型临场决定，
    // 事先不知道总数，写成「第 N/M 步」只能靠猜）
    toolStep: '第 {n} 步 · {text}',
    // v5.1 T1.2：自动放行留痕（**不静默**：不问就必须让用户看见）。
    // 带累计次数是因为 notice 是单行槽位，被下一条提示覆盖后用户就没处回看。
    autoLowNotice: '⚡ 已自动放行 {count} 次（未命中 {rules} 条已知风险规则），最近：{summary}',
    toolDone: '工具完成: {name}',
    quit: '已退出。会话已保存。',
  },
  welcome: {
    // v4.1 T2.2：首次运行欢迎引导（用户反馈 3：新手不知流程）
    title: '🎉 欢迎使用 ConcertoAI！',
    line1: '  直接输入需求开始对话；/help 查看斜杠命令',
    line2: '  常用：/plan 先生成计划再执行 · /review 代码审查 · /workflow 运行工作流',
    line3: '  环境检查：concertoai doctor · 退出：Ctrl+C（会话已保存）',
  },
  /**
   * 成本回执（K15）：三个花钱动词（`review` / `commit` / `fix`）结束时各打一行。
   *
   * 数字来自响应 `usage` 的**本地累加**（`model/usage-tally.ts`），不是调用前估算；
   * 拿不到 usage 时必须说「未统计」——绝不用 ¥0 冒充「这次没花钱」。
   */
  /**
   * `/model` 与 auto 引导的全部用户可见文案（v5.6，K18 收尾）。
   *
   * 为什么单开一组而不是塞进 `cli.model`：那是**参数帮助**（`--model` 的 description），
   * 与「运行期输出」是两种东西 —— 混在一起以后改帮助会误伤运行期文案。
   *
   * **单位口径（用户裁决 ③）**：`¥` 与 `tokens` 在 en 下**保持原样**（价格是人民币，
   * 不能改美元）；但「/百万」这半句是文字，en 必须是 `M`。所以它进模板而不是拼在代码里。
   * 这正是 `¥1/百万`（zh）与 `¥1M`（en）必须按 locale 分别断言的由来。
   */
  modelCmd: {
    unknownModel: '未知模型：{model}（可用：{available}）',
    statusCurrentUnknown:
      '🤖 当前模型：{model}（不在 DeepSeek 价格表内，按本地/第三方模型处理，成本显示 0）',
    statusUnknownHint: '提示：/model list 查看 DeepSeek 可用模型。',
    statusCurrent: '🤖 当前模型：{label}（{id}）',
    statusPrice:
      '   当前时段：{tier}（输入 ¥{input}/百万 · 输出 ¥{output}/百万 · 缓存命中 ¥{cacheHit}/百万）',
    statusWindow: '   上下文窗口：{window} tokens · 并发限制：{rateLimit}',
    statusUsage: '用法：/model auto（自动预设）· /model list（模型列表）· /model <id>（手动切换）',
    listTitle: '📋 可用模型（当前时段：{tier}）',
    listCurrentMark: ' ← 当前',
    listItem:
      '- {label}（{id}）{mark}\n    输入 ¥{input}/百万 · 输出 ¥{output}/百万 · 缓存命中 ¥{cacheHit}/百万',
    listAutoNote: '另：/model {auto}（自动预设，默认 {start}，不会自动升级）',
    providerNotDeepseek:
      '⚠️ 当前 Provider 是 {provider}，/model 仅支持 DeepSeek 模型切换。\n如需切换 Provider，请用 `concertoai provider switch <name>`。',
    alreadyCurrent: 'ℹ️ 当前已是 {label}，无需切换。',
    costCompare: '成本对比（同一示例用量，{tier}）：现在 ¥{from} → {label} ¥{to}（约 {ratio} 倍）',
    switchedDowngrade:
      '✅ 已切换到 {label}（省钱方向，直接生效）\n{cost}\n提示：能力下降时可随时 /model {prev} 切回。',
    confirmUpgrade: '即将切换到更贵的模型 {label}。\n{cost}\n是否继续？',
    upgradeCancelled: '已取消切换，继续使用 {label}。\n{cost}',
    switchedUpgrade: '✅ 已切换到 {label}\n{cost}\n提示：能力富余时可 /model {prev} 切回省钱。',
    autoEnabled: '🤖 已启用 auto 预设：默认使用 {label}',
    autoPriceLine:
      '   当前时段（{tier}）单价：输入 ¥{input}/百万 · 输出 ¥{output}/百万 · 缓存命中 ¥{cacheHit}/百万',
    autoStrategy:
      '   策略：日常对话与简单任务用默认档（便宜）；遇到明显更难的任务时会提示你可以升级。',
    autoNoAutoUpgrade:
      '   ⚠️ 不会自动升级模型——是否花更多钱跑更强的模型，永远由你决定（成本透明 + fail-closed）。',
    autoUpgradeHow:
      '   升级方式（手动 + 确认）：/model {target} —— 同一示例用量约 ¥{toCost} vs 现在 ¥{fromCost}（约 {ratio} 倍）',
    autoSampleUsage:
      '   示例用量：输入 {input} / 输出 {output}（含缓存命中 {cacheHit}）tokens，与 doctor 月成本预估同口径。',
    autoOnlyTier: '   当前已是唯一档位，无更强模型可升级。',
    upgradeHint:
      '💡 任务较复杂？可手动升级到 {label}：/model {target}（同一示例用量约 {ratio} 倍成本，需确认后生效）',
    // ── 以下两条来自 src/cli/common.ts 的 resolveModel（入口层，CLI 启动/`run` 也会走）──
    // **措辞与上面两条刻意不同**：实际产品里它们是两句不同的话
    // （`modelCmd.autoEnabled` 是 `/model auto` 命令输出，本条是启动期提示），
    // 统一文案属**改文案**，不在 i18n 范围内 ⇒ 保持原样，只做本地化。
    resolveAutoNotice:
      '🤖 auto 预设：使用 {label}（不会自动升级；如需更强模型请 /model {target} 手动切换）',
    resolveUnknownModel: '未知模型: {model}（可用: {available} / auto）',
    // v5.6 候选 5：非 deepseek provider 收到 `auto` ⇒ 启动期可读报错（三问：错在哪 /
    // 正解是什么 / 下一步敲什么）。**不是「未知模型」那套说法**——那个句子的责任方是用户
    // 写错模型名，这里用户没有写错，是 `auto` 只在 DeepSeek 下有含义。
    autoNotSupportedByProvider:
      '❌ auto 预设仅在 DeepSeek 下有含义（当前 Provider：{provider}）。该 Provider 的默认模型是 {defaultModel}。下一步：用 concertoai --provider {provider} chat -m {defaultModel} 启动，或用 concertoai provider switch deepseek 切回 DeepSeek。',
  },
  usage: {
    line: '💰 本次消耗：{calls} 次调用 ｜ 输入 {input} / 输出 {output} tokens（缓存命中 {cacheHit}）≈ ¥{cost}',
    unpriced:
      '💰 本次消耗：{calls} 次调用 ｜ 输入 {input} / 输出 {output} tokens ≈ ¥{cost}（{models} 不在价格表里，这部分未计价）',
    unmeasured: 'ℹ️  本次未能统计消耗（当前客户端不上报 usage），费用未知。',
    // K14：自定义端点（企业代理 / 自建中转 / Ollama 网关）的真实计费口径未知，
    // 这行金额只是「按 DeepSeek 公开价估算」——不能让用户把它当账单。
    endpointNote: '（自定义端点：金额按 DeepSeek 公开价估算，非账单）',
  },
  help: {
    // v5.0 T14：首屏精简——分层只留「快速开始 → 常用 → 交互 → 高级折叠」，
    // 不再平铺命令清单（21 条平铺实测 46 行，新手直接被淹没）。
    fastStart: '快速开始（3 步）',
    fast1: '  ① 检查环境    concertoai doctor',
    fast2: '  ② 生成规则    concertoai init      （生成 AGENTS.md 给 AI + PROJECT_GUIDE.md 给你）',
    fast3: '  ③ 开始对话    concertoai chat      （或直接 concertoai；/help 看斜杠命令）',
    common: '常用命令',
    commonHint: '（完整清单：concertoai --help --all）',
    slash: '交互（chat 内以 / 开头）',
    slashPlan: '先生成计划再执行',
    slashReview: '代码审查（可指定文件）',
    slashWorkflow: '运行工作流',
    slashHints: '场景提示开关（on / off / status）',
    slashApprovals: '查看本会话被自动放行的调用',
    advanced: '高级',
    advancedHint: '  以上命令均可用 concertoai <命令> --help 查看详细用法',
  },
  /**
   * 风险规则文案（v5.8 M3 T3.2：从 `src/core/risk-rules.ts` 迁入，zh 侧**逐字照抄**原文）。
   *
   * 键 = 规则 id（与 `RISK_RULES` 的 `id` 一一对应）；每条 3 个字段：
   * `nature`（改动性质）/ `why`（风险点）/ `suggestion`（建议关注）。
   *
   * ⚠️ **`category` 不在这里**（闸门 B = B1）：它进 `reflections.jsonl` 的 `categories`
   * （盘上契约），随 locale 漂会让同一份复盘记录混两种语言。
   *
   * ⚠️ 措辞红线（同 `approval` 组）：medium 规则的描述**不得出现「危险」二字**。
   */
  riskRules: {
    'dangerous-delete': {
      nature: '删除文件或递归删除',
      why: '新增了删除文件/目录的操作，误删后无法恢复',
      suggestion: '确认删除路径是变量还是写死、有没有前置校验',
    },
    'destructive-write': {
      nature: '覆盖写入文件/表',
      why: '覆盖写会丢失原内容，且不经确认不可逆',
      suggestion: '确认目标文件是否允许被整体覆盖（还是应追加/局部修改）',
    },
    'db-mutation': {
      nature: '写入/修改数据库',
      why: '数据库写操作可能影响真实数据，且难以回滚',
      suggestion: '确认是否有 WHERE 条件、是否在事务内、是否需要备份',
    },
    'state-deletion': {
      nature: '删除或清空状态',
      why: '删除/清空状态可能导致用户数据或运行时上下文丢失',
      suggestion: '确认删除后是否有恢复路径、是否影响已持久化的数据',
    },
    'auth-change': {
      nature: '改动鉴权或权限逻辑',
      why: '鉴权/权限逻辑一旦放宽，等于把受保护能力开放出去',
      suggestion: '确认判断方向没有取反（`允许` vs `拒绝`）、失败路径仍是拒绝',
    },
    'secret-hardcode': {
      nature: '引入密钥或凭据',
      why: '硬编码密钥会进版本库与日志，泄露后需全量轮换',
      suggestion: '确认密钥是否应从环境变量/密钥管理读取',
    },
    'network-timeout': {
      nature: '改动网络请求或超时',
      why: '超时/重试参数变化会改变失败时的行为（过久卡住、过短误判）',
      suggestion: '确认超时值变化方向与失败重试次数是否与预期一致',
    },
    'silent-catch': {
      nature: '吞掉异常不处理',
      why: '空 catch 会把错误吞掉，故障现场消失、排查成本转移到线上',
      suggestion: '确认这里是否应该至少记录日志或向上抛出',
    },
    'error-branch-removal': {
      nature: '删除错误处理分支',
      why: '删掉错误分支后，异常将不再被处理（可能静默失败或崩溃）',
      suggestion: '确认这条错误处理是被移到别处，还是真的不需要了',
    },
    concurrency: {
      nature: '改动并发或锁',
      why: '并发/锁相关改动容易引入竞态或死锁，且问题复现不稳定',
      suggestion: '确认加锁范围是否覆盖全部共享状态访问、有无死锁顺序反转',
    },
    'config-env': {
      nature: '改动配置或环境变量',
      why: '新增环境变量依赖，未配置时可能取到 undefined 而走异常分支',
      suggestion: '确认该 env 有默认值或缺失时给出可读报错',
    },
    'fs-boundary': {
      nature: '涉及路径拼接/越界写',
      why: '用户/模型可控路径拼接可能越界访问沙箱外文件',
      suggestion: '确认路径经过沙箱校验（resolveSafe），未被外部输入直接拼接',
    },
    'dependency-change': {
      nature: '调整依赖版本',
      why: '依赖版本变化可能引入破坏性变更或隐式升级',
      suggestion: '确认版本范围是否被放宽（如 ^ → *），以及是否有 lockfile 一并更新',
    },
    'test-assertion-change': {
      nature: '改动测试断言',
      why: '删除断言等于降低测试保护力度，回归可能悄悄发生',
      suggestion: '确认断言是被移到别处，还是为了让测试通过而被删',
    },
    'process-exit': {
      nature: '新增进程退出',
      why: '新增的进程退出会让调用方（库使用者/上层命令）被强制中断',
      suggestion: '确认是否应改抛异常或用退出码而非直接 exit',
    },
  },
} as const;

export type ZhDict = typeof zh;

/** 占位符替换：fmt('模型调用失败：{message}', { message: 'x' }) → '模型调用失败：x'；缺失参数保留原样。 */
export function fmt(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}
