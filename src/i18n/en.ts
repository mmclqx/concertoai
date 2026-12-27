/**
 * English dictionary. Mirrors the structure of zh.ts — keys must stay in sync
 * (en.test.ts asserts structural equality).
 */

import { MAX_LOOP_TURNS, MAX_TURNS_CAP } from '../loop/loop';
// fmt 定义在 zh.ts（占位符替换与语言无关，共用一份实现，避免两份正则漂移）
import { fmt } from './zh';

/**
 * Tool-turn limit message template (`{turns}` = the limit actually in effect).
 *
 * Template, not a hardcoded number: the limit can be overridden by CLI
 * `-t/--max-turns` or `config.maxTurns`; hardcoding the default would tell users
 * "limit reached (50 turns)" even when they asked for `-t 5`.
 */
const LOOP_MAX_TURNS_TEMPLATE =
  'Tool call limit reached ({turns} turns). Progress saved — continue typing to let the assistant resume.';

export const en = {
  cli: {
    // v5.0 T22: repositioning (matches the zh wording, not a literal translation)
    description:
      'ConcertoAI — a personal super CLI you dare to point at production code (terminal AI dev assistant with built-in risk approval and one-command healing)',
    chat: {
      description: 'Start an interactive conversation',
      // v5.1: low-risk auto-approve (off by default)
      // Wording rule: never say "safe" -- "low" means "no known rule matched", nothing more.
      //
      // v5.2 N3/N4: drop the maintainer jargon ("no blast-radius scan" -> plain wording)
      // and tell users the switch is intentionally not persisted, pointing at config.allowlist.
      autoLow:
        'Auto-approve edits that match no known risk rule (off by default; high/medium and every command still ask; fast check, no extra blast-radius scan). Intentionally not persisted — use config.allowlist for long-term shell pre-approval',
    },
    run: {
      description: 'Run a one-shot task',
      argument: 'Task description',
      autoApprove:
        'Approve every edit and command automatically (careful; default is to reject all)',
    },
    resume: {
      description: 'Resume a previous session',
      argument: 'Session ID (omit to pick from a list)',
    },
    list: {
      description: 'List historical sessions only, without entering a conversation',
    },
    plan: {
      description: 'Generate an execution plan first, then execute after approval',
      autoApprove: 'Approve the plan and every edit/command automatically (careful)',
    },
    model: {
      description: 'Model ID (default: deepseek-v4-flash)',
    },
    // v5.0 architecture fix: tool-turn limit (priority: flag > config.maxTurns > default MAX_LOOP_TURNS)
    // Range and default are built from the constants so the help/message can never drift
    // away from what the parser actually accepts.
    maxTurns: {
      description: `Max tool loop turns (1-${MAX_TURNS_CAP}; priority: this flag > config.maxTurns > default ${MAX_LOOP_TURNS})`,
      invalid: `⚠️  -t/--max-turns accepts an integer in 1-${MAX_TURNS_CAP} (got {value}); the flag was ignored, using config or the default instead.`,
    },
    balance: {
      description: 'Query DeepSeek account balance',
    },
    update: {
      description: 'Check for updates and upgrade (--yes skips confirmation)',
      yes: 'Skip confirmation and upgrade',
    },
    init: {
      description:
        'Analyze the project and generate two guides (AGENTS.md for AI + PROJECT_GUIDE.md for humans)',
      force: 'Overwrite existing files (default: never overwrite, ask interactively)',
    },
    // v5.0 T15: check command (read-only pre-commit health check)
    check: {
      description: 'One-command pre-commit health check (read-only, fixes nothing)',
      json: 'Print structured JSON (for scripts / automation)',
    },
    // v5.0 T16: fix command (auto-repair, the recommended entry of self-heal)
    fix: {
      description:
        'Auto-repair failures (thin self-heal entry: classify → repair → re-verify → rollback; every write asks)',
      dryRun: 'Diagnose only and print the repair strategy, no writes (no API key needed)',
      autoApprove: 'Approve every repair automatically (careful; by default both gates ask)',
    },
    // v5.0 T17: commit command (health check → message → approval → local commit)
    commit: {
      description:
        'Commit in one command (health check first, then an approval-gated message; local commit only, nothing is sent to any remote)',
      yes: 'Skip the message approval (for CI; the health check still runs)',
    },
    // v5.0 T18: review command (9-dimension review from the CLI, same engine/output as /review)
    review: {
      description:
        'Review code across 9 dimensions (defaults to the files changed in git; same engine as /review)',
      fix: 'Auto-fix the fixable suggestions after reviewing (every write asks first)',
      severity: 'Review threshold: strict / normal / lenient (default normal)',
    },
    doctor: {
      description: 'Environment diagnostics (includes DeepSeek account balance)',
      // v5.0 T21: local metrics summary switch (off by default; no data means no data)
      metrics:
        'Append the local experience metrics summary (last 100 entries: approval latency/reject rate, hint adoption, check pass rate, verb distribution)',
      vscode:
        'Append VS Code health diagnostics (processes / crash dumps / AI extensions / argv.json)',
    },
    workflow: {
      description: 'Workflow management (init/run/export/import, DAG execution)',
    },
    lsp: {
      // v5.0 T20: freeze marker (FEATURE_FREEZE.md) — "bugfixes only" stated where users see it
      description:
        'Start Language Server (--stdio: diagnose on save + one-click CodeAction fix) · maintenance mode (bugfixes only)',
      stdioRequired: 'lsp command requires --stdio (only stdio transport is supported)',
      stdio: 'stdio mode (Content-Length framing, for clients such as VS Code)',
    },
    plugin: {
      // v5.0 T20: freeze marker — plugin marketplace is no longer expanded (see FEATURE_FREEZE.md)
      description:
        'Plugin marketplace (install/search/list/remove/browse/recommend/popular) · maintenance mode (no new features, bugfixes only)',
      yes: 'Approve all permissions automatically (non-interactive install; default asks item by item, fail-closed)',
    },
    reflect: {
      description: 'Rejection retrospectives (list / clear; local JSONL, never uploaded)',
      limit: 'Number of entries to show (default 20)',
      yes: 'Skip the confirmation prompt (required in non-interactive environments)',
    },
    handoff: {
      description:
        'Exit handoffs (list to inspect / prune to clean up; prune is a **dry run** unless --yes is given)',
      yes: 'Actually delete (without it, only the list and reasons are printed — nothing is removed)',
    },
    // ═══ v5.0 T22: these used to be **hardcoded Chinese inside cli/index.ts** ═══
    // Consequence: once locale worked, the English help was half English (section headings)
    // and half Chinese (command/option descriptions) — worse than all-Chinese.
    snapshot: {
      description: 'Manage multi-file transaction snapshots (T3.6)',
      argument: 'list | clean (default: list)',
    },
    project: {
      description: 'Multi-project management (v3.1 M2): project add/list/remove/info',
    },
    team: {
      description:
        'Orchestrator team run (v3.1 M5): decompose → adversarial loop (Architect/Coder/Reviewer/QA) → transaction rollback · maintenance mode (no new features, bugfixes only)',
      dryRun: 'Only print the task breakdown, run no agents',
      autoApprove:
        'Approve the breakdown and every code write automatically (careful; default asks both)',
      parallel:
        'Parallel mode: independent tasks from the breakdown run at the same time (also triggered by natural language) · maintenance mode (no new features)',
    },
    selfHeal: {
      description:
        'AI self-healing loop (v3.1 M1): run npm run verify, then classify → repair → re-verify → rollback on failure',
      autoApprove: 'Approve every model repair automatically (careful; default is to reject all)',
    },
    audit: {
      description: 'Audit log (v3.1 M5): audit export [--out <file>] exports order-preserving JSON',
      out: 'Export target file (defaults to stdout)',
    },
    login: {
      description:
        'Log in an account (v3.1 M3): the interactive prompt does not echo the API key; --key for non-interactive use',
      key: 'Inject the API key non-interactively (CI scenarios)',
    },
    logout: {
      description:
        'Log out an account (v3.1 M3): clears the active pointer; --purge also deletes the account files',
      purge: 'Also delete the account directory (including the stored key)',
    },
    whoami: {
      description:
        'Show the current account (v3.1 M3): name + last 4 characters of the key (masked)',
    },
    account: {
      description: 'Account management (v3.1 M3): account list / switch <name>',
    },
    provider: {
      description:
        'Provider management (v4.0 M3): provider list / auth <name> [--verify] / switch <name>',
      key: 'Inject the API key non-interactively (auth scenarios; for CI)',
      verify: 'Only verify the key, do not save it (auth scenarios)',
    },
    config: {
      description:
        'Configuration: config set provider <name> | config set approvalInsight <rich|plain> | config set reflections <on|off> | config set hints <on|off> | config set metrics <on|off> | config restore',
    },
    /** Shared option: `--lang` (carried by a dozen commands). */
    lang: {
      description: 'Interface language',
    },
    /** Global (top-level) options: `concertoai --project` / `--provider`. */
    globalOptions: {
      project: 'Start against a registered project (same as cd into its directory)',
      provider: 'Temporarily switch provider (this process only; config is not written)',
    },
    /** v5.0 C2: `-V` / `-h` are commander's auto-registered default options (English by default). */
    versionOption: 'output the version number',
    helpOption: 'display help for command',
  },
  errors: {
    noApiKey: 'DEEPSEEK_API_KEY not found. Set it first, then start again.',
    noTty:
      'chat mode requires an interactive terminal. Run `concertoai chat` directly (not via a pipe/script), or use `concertoai run "<task>"` instead.',
    modelCallFailed: 'Model call failed: {message}',
    /** Turn-limit template (callers fmt it with the limit in effect — see LOOP_MAX_TURNS_TEMPLATE). */
    loopMaxTurnsTemplate: LOOP_MAX_TURNS_TEMPLATE,
    /** Legacy entry for callers that don't know the effective limit (= default MAX_LOOP_TURNS). */
    get loopMaxTurns() {
      return fmt(LOOP_MAX_TURNS_TEMPLATE, { turns: MAX_LOOP_TURNS });
    },
    streamAborted: 'Generation interrupted; generated content was kept. You can continue typing.',
    streamInterrupted: 'Network interrupted: {message}. Generated content was kept; please retry.',
    planNeedsTty:
      'plan mode requires an interactive terminal to approve the plan (or use --auto-approve)',
    unknownTool: 'Unknown tool: {name}',
    invalidSessionId: 'Invalid session id: {id}',
    sessionNotFound: 'Session not found: {id}',
    projectRulesReadFailed: 'Failed to read project rules',
    // v4.1 T2.1: next-step guidance for unknown exceptions (safeAction fallback)
    fatalNextStep:
      '💡 Next: run `concertoai doctor` to check the environment; if it is a software defect, report the error above.',
    /** SafeAction prefix: `[ConcertoAI] Command failed: <message>` (K17: was hardcoded Chinese). */
    commandFailed: 'Command failed',
    // ═══ v5.0 C1: localization for commander argument-parse errors ═══
    // Rendered only by `src/cli/cli-errors.ts`: it parses commander's English message into
    // **facts** (which flag, what is missing, expected vs received) and takes the wording here.
    // So these templates only phrase things — never bake a concrete flag name into them.
    cliArgs: {
      unknownCommand: 'No such command: {name}',
      unknownOption: 'No such option: {flag}',
      tooManyArguments: '{command} takes {expected} argument(s) but got {received}: {details}',
      missingArgument: 'Missing required argument: {name}',
      optionMissingValue: 'Option {flag} is missing its value',
      missingRequiredOption: 'Missing required option: {flag}',
      conflictingOption: 'Conflicting options: {flag} cannot be used with {other}',
      invalidArgument: 'Invalid argument: {message}',
      didYouMean: 'Did you mean {candidates}?',
      seeAllCommands: 'See all commands: concertoai --help --all',
      seeHelp: 'See usage: concertoai --help',
      /** Fallback when commander changes its wording / code is unknown: keep the raw facts. */
      unknown: 'Failed to parse arguments: {message}',
    },
    // ═══ v5.0 K17: endpoint unreachable → say "which endpoint + what to do" instead of a stack trace ═══
    // Rendered only by `src/cli/fatal-report.ts`: message = fact (where we sent the request, why it
    // failed), hint = next step. Both live here so commands never write their own copy.
    endpointUnreachable: 'Cannot reach the model endpoint: {url} ({detail})',
    endpointTimeout: 'Timed out connecting to the model endpoint: {message}',
    endpointUnreachableHint:
      '💡 Next: check providers.<provider>.baseUrl in the config file, and make sure your network / proxy can reach that endpoint; for local models (ollama / self-hosted gateways) confirm the service is running.',
  },
  // v5.0 T1: missing API key guide (command snippets live in src/cli/api-key-guide.ts)
  missingApiKey: {
    title: '⚠️  DeepSeek API key not found — ConcertoAI needs it to call the model',
    intro: 'Pick one way to configure it (option 1 is recommended and takes effect immediately):',
    envTitle: '1. Set an environment variable',
    accountTitle: '2. Log in an account (stored locally; no need to repeat later)',
    accountHint: '(interactive input is hidden: concertoai login myname)',
    configTitle: '3. Write the config file (create the directory first if missing)',
    getKeyLabel: 'Get an API key:',
    nextStep: '💡 After configuring, run `concertoai doctor` to verify the environment.',
  },
  // v5.0 T5: init command (dual output)
  init: {
    scanning: '🔍 Analyzing project (package.json / sources / config / TODO)…',
    truncated: '⚠️  Reached scan limit of {count} files; results may be incomplete',
    skippedFiles: 'ℹ️  Skipped {count} files (too large or unreadable)',
    overwritePrompt: '{file} already exists. Overwrite? [y/N] ',
    existsNonTty:
      'ℹ️  {file} already exists; non-interactive environment will not overwrite (use --force)',
    writeFailed: '❌ Failed to write {file}: {error}',
    nothingWritten: 'No files written (existing files kept). Use --force to regenerate.',
    partiallySkipped: 'ℹ️  Skipped (kept original): {files}',
    notAProject:
      '⚠️  This directory does not look like a project root (no package.json / src / pyproject.toml / Cargo.toml / go.mod)',
    notAProjectHint:
      '💡 Run `concertoai init` in the project root; no empty files will be created.',
  },
  // v5.0 T15: check command (read-only pre-commit check; never a silent pass)
  check: {
    title: '🔍 Pre-commit check',
    modeVerify: '🔍 Pre-commit check (npm run verify)',
    modePerStage: '🔍 Pre-commit check (per-stage: {scripts})',
    stagePass: 'passed',
    stageFail: '{count} issue(s): {summary}',
    stageFailNoCount: 'failed: {summary}',
    stageSkipped: 'not run (previous stage failed)',
    stageUnknown: 'inconclusive (see raw output)',
    stageNoScript: 'no check script configured',
    outputTruncated: '(stage output is {total} lines, first {limit} shown)',
    allPass: '✅ Ready to commit ({stages} all passed in {seconds}s)',
    failed: '❌ {count} item(s) to fix ({stages})',
    conclusionHintSelfHeal:
      '💡 check is read-only and fixes nothing; run `concertoai self-heal` to auto-fix (rolls back on failure).',
    nextTitle: '💡 Next steps:',
    nextItem: '{index}. {command} — {why}',
    whySelfHeal: 'run verify and auto-fix classified failures (auto rollback)',
    whyLintFix: 'auto-fix formatting and safe lint issues',
    noPackageJson:
      '⚠️  No readable package.json in this directory — not a Node project, nothing to check.',
    noPackageJsonHint:
      '💡 Run it from your project root; for non-Node projects use your own toolchain (pytest / cargo test …).',
    noScripts:
      '⚠️  No check scripts found (build / lint / typecheck / test all missing) — nothing was checked, so this is not a pass.',
    noScriptsHint:
      '💡 Add lint / typecheck / test scripts to package.json and retry, or run `concertoai init` to generate a project guide (with the usual commands).',
    runFailed: '❌ Failed to run {script}: {error}',
    timedOut: '⏱ {script} timed out (>{seconds}s), treated as failure',
  },
  // v5.0 T16: fix command (auto-repair: thin self-heal entry + --dry-run diagnosis)
  fix: {
    title: '🔧 Repair diagnosis (npm run verify)',
    passed: '✅ verify passed, nothing to fix.',
    unattributed:
      '⚠️ verify exited non-zero but no specific error could be located in the output. Run `concertoai check` for the per-stage verdict, or inspect the raw output.',
    summaryLine:
      '{count} problem(s): {lint} auto-fixable by lint / {model} require a model fix (approval before writing) / {manual} need a human',
    planTitle:
      '💡 Repair strategy (up to {attempts} attempts, then handed over to you with the scene preserved):',
    planLine: '{index}. [{stage}] {location}{code} — {action}{why}: {message}',
    moreErrors: '… {count} more not shown (run `concertoai check` for the per-stage verdict)',
    dryRunNotice:
      'ℹ️  --dry-run: diagnosis only — no file written, no lint:fix, no snapshot, no model call.',
    dryRunNext:
      '💡 Drop --dry-run to actually repair: `concertoai fix` (every write asks you first).',
    dryRunRunning: '[fix] running npm run verify (read-only diagnosis)…',
    verifyRunFailed: '❌ Could not run verify: {error} (is this the project root?)',
    needsTty:
      '❌ An interactive terminal is required to approve repairs (edits and commands are always approved). Use `concertoai fix --dry-run` first, or pass --auto-approve explicitly in CI.',
    confirmStart:
      'About to run npm run verify and attempt auto-repair (up to {attempts} attempts; every write is confirmed separately). Continue? [y/N] ',
    cancelled: 'Cancelled, nothing was changed.',
    approvalTitle: '🔧 About to write: {summary}',
    approvalPrompt: 'Approve this repair write? [y/N] ',
    noApiKey:
      'ℹ️  No API key provided: only lint fixes will run, model fixes are skipped (configure a key to auto-fix type errors).',
    failedHint:
      '❌ Still failing after {attempts} attempts — handing over to you (invalid changes were rolled back automatically).',
    sceneKept:
      '🗂  Scene preserved: leftover snapshot directory {path} (inspect with `concertoai snapshot list`, clean with `concertoai snapshot clean`).',
    actionLintFix: 'lint auto-fix (npm run lint:fix)',
    actionModelFix: 'model fix (approval before write)',
    actionManual: 'not auto-fixed (hand to a human)',
  },
  // v5.0 T17: commit command (health check → message → approval → local commit)
  commit: {
    title: '📝 Preparing to commit',
    branch: '📌 Current branch: {branch}',
    notRepo: '❌ This directory is not a git repository (no .git found).',
    notRepoHint:
      '💡 Initialize it first: `git init`, then `git add` your changes, then run `concertoai commit`.',
    gitMissing: '❌ The git command was not found (not installed, or not on PATH).',
    gitMissingHint: '💡 Install git and retry (Windows: https://git-scm.com/download/win).',
    conflict:
      '❌ The repository is in the middle of a merge conflict (.git/MERGE_HEAD exists); committing now would record the conflict markers.',
    conflictHint:
      '💡 Resolve the conflicts, `git add` the resolved files, then run `concertoai commit` again.',
    detached: '⚠️  HEAD is detached (you are not on any branch).',
    detachedHint:
      '💡 These commits will not belong to any branch and are easy to lose; run `git switch -c <new-branch>` first if you want to keep them.',
    noStaged: '⚠️  The staging area is empty — there is nothing to commit.',
    noStagedHint: '💡 Stage your changes first with `git add <file>` (or `git add -A`).',
    untracked: 'ℹ️  {count} untracked file(s) will not be committed.',
    addAllPrompt: 'Run `git add -A` to stage every change automatically? [y/N] ',
    addAllNeedsTty:
      '❌ An interactive terminal is required to confirm `git add -A` (default N); in non-interactive environments, stage files yourself and retry.',
    addAllSkipped: 'ℹ️  Nothing was staged automatically (default N).',
    addAllDone: '✅ Staged {count} file(s).',
    addAllFailed: '❌ `git add -A` failed: {error}',
    nothingToCommit: 'Nothing to commit; exiting (nothing was committed).',
    checking: '[commit] running the health check first (reusing concertoai check)…',
    checkPassed: '✅ Health check passed ({seconds}s)',
    checkFailed: '❌ Health check failed, nothing was committed.',
    checkFailedHint:
      '💡 Run `concertoai fix` to repair the issues, then `concertoai commit` again.',
    costNotice: '💡 About to call the model to write the commit message (~{tokens} input tokens).',
    localNotice:
      'ℹ️  The model was not called ({reason}): a basic message was built from the real changes — please verify it before approving.',
    localReasonNoClient: 'no API key configured',
    localReasonModelFailed: 'the model call failed',
    localReasonModelEmpty: 'the model returned nothing usable',
    messageTitle: '📝 Generated commit message:',
    filesTitle: '📦 Files to be committed ({count}):',
    filesMore: '  … {count} more file(s)',
    diffTruncated:
      'ℹ️  The diff exceeded {limit} characters and was truncated for the model (the message may miss the trailing changes).',
    confirmPrompt: 'Commit with this message? [y/N] ',
    needsTty:
      '❌ An interactive terminal is required to approve the commit message (default N). In non-interactive environments pass --yes explicitly (--yes never skips the health check).',
    cancelled: 'Cancelled; nothing was committed (the staging area is untouched).',
    commitOk: '✅ Committed.',
    commitOutput: '   {line}',
    commitFailed: '❌ Commit failed: {error}',
    localOnly: 'ℹ️  Local commit only — nothing was sent to any remote repository.',
    localSubject: 'chore: update {count} file(s)',
    localEmptySubject: 'chore: commit staged changes',
    localBodyPoint: 'change {file}',
    localMore: '{count} more file(s) in the same commit',
  },
  // v5.0 T18: review command (9-dimension review from the CLI; --fix repairs the fixable ones)
  review: {
    scopeChanged: '📂 Scope: {count} changed file(s) (worktree + staged + untracked)',
    scopeTruncated:
      '  … {count} more file(s) are not reviewed this time (at most {limit} per run; pass a path to review in batches)',
    scopeGiven: '📂 Scope: {path}',
    noChanges:
      'ℹ️  Nothing to review (the worktree, the staging area and untracked files are all empty).',
    noChangesHint: '💡 Review an explicit path instead: `concertoai review <file-or-dir>`.',
    notRepo: '❌ This directory is not a git repository, so the changed files cannot be detected.',
    notRepoHint: '💡 Pass the path to review explicitly: `concertoai review src/`.',
    gitMissing: '❌ The git command was not found (not installed, or not on PATH).',
    gitMissingHint:
      '💡 Install git and retry (Windows: https://git-scm.com/download/win), or pass a path directly: `concertoai review src/`.',
    invalidSeverity: '❌ Invalid severity value: {value}. Valid values: {values}',
    needsApiKey: '❌ Reviewing needs an API key (the 9 dimensions are reviewed by 5 sub-agents).',
    needsApiKeyHint: '💡 Set DEEPSEEK_API_KEY first, or run `concertoai provider auth deepseek`.',
    reviewing:
      '[review] Reviewing {scope} (5 review sub-agents in parallel, this may take 1-2 minutes)…',
    gradingTitle: '🧮 9 dimensions, graded (A = critical / B = medium / C = suggestion)',
    dimLine: '  {dimension}: A{a} · B{b} · C{c}{evidence}',
    dimLineEmpty: '  {dimension}: no issues',
    // v5.0 K16: a dimension that was not reviewed must not be reported as "no issues"
    dimLineIncomplete: '  {dimension}: ⚠ not reviewed ({reason})',
    evidence: '  evidence {locations}{more}',
    evidenceMore: ' and {count} more',
    conclusionClean: '✅ Verdict: no A-level (critical) issue, you can continue (exit code 0).',
    conclusionBlocked:
      '❌ Verdict: {count} A-level (critical) issue(s); fix them before committing / merging (exit code 1).',
    // v5.0 K16: incomplete review must say so and exit non-zero
    conclusionIncomplete:
      '⚠️ Verdict: this review is incomplete ({missing}/9 dimensions were not reviewed: {reasons}) — it does NOT mean "no problems"; exit code 1.',
    incompleteNextStep:
      '💡 Next: handle each reason above and re-run `concertoai review`; an incomplete review must not be treated as a pass.',
    nextStep:
      '💡 Next: `concertoai review --fix` repairs the fixable suggestions (every write asks first); critical / medium issues need your judgement.',
    fixScope:
      '🔧 --fix scope: the fixable suggestions (suggestion level, locatable file); critical / medium issues are always handed to you and your logic is left untouched.',
    fixNoAuto: 'ℹ️  There is nothing to auto-fix; nothing was changed.',
    fixNeedsTty:
      '❌ An interactive terminal is required to approve the repairs (every edit asks first); in non-interactive environments, read the report and fix by hand.',
    fixProgress: '[review --fix] Repairing issue {fixed}/{total}…',
    approvalTitle: '🔧 About to write: {summary}',
    approvalPrompt: 'Approve writing this repair? [y/N] ',
    fixDone: '🔧 Repair result: {fixed} fixed / {manual} need you / {rolledBack} rolled back.',
    fixRollbackHint:
      'ℹ️  Repairs that failed the health check were rolled back; the code is unchanged.',
  },
  // v5.0 T2: update command
  update: {
    checking: '🔍 Checking for updates (current {current})…',
    upToDate: '✅ Already up to date ({current}).',
    newVersion: '📦 New version available: {current} → {latest}',
    npxHint:
      '⚠️  Running via npx (not globally installed); upgrading a temp install is pointless.\n💡 Install globally first: {command}',
    needConfirmNonTty:
      'Note: non-interactive environment never auto-upgrades. To upgrade run: {command}',
    confirmPrompt: 'Upgrade to {latest}?',
    cancelled: 'Cancelled, nothing changed.',
    installing: '⏳ Installing {latest} …',
    installOk: '✅ Upgraded to {latest}. Re-run concertoai to take effect.',
    installFailed: '❌ Install failed: {error}',
    fetchFailed: '❌ Update check failed: {error}',
    manualHint: '💡 Manual upgrade: {command}',
  },
  // v5.0 T1: Node version notice (engines requires >= 22; non-blocking, TTY only)
  nodeVersion: {
    tooOld:
      '⚠️  Current Node {current}, ConcertoAI requires {required}. This command will still run, but some features may misbehave; upgrade Node if you hit issues.',
  },
  approval: {
    editTitle: 'Edit file',
    shellTitle: 'Run command',
    // v5.0 T6: model switch approval (higher cost confirmation)
    modelTitle: 'Switch model (cost increases)',
    summaryEdit: 'Edit file {path}',
    summaryShell: 'Run command: {command}',
    confirm: 'Approve (y / Enter)',
    reject: 'Reject (n / Esc)',
    // ── v5.0 T9: risk teaching card (rich path). The 6 keys above are plain-path only
    //    (v4.1.1 look); both paths share src/ui/approval-text.ts renderers.
    // Wording red line: never use alarmist words here — medium rules are noisy by nature
    // (see ADR-040 known limits + ADR-041).
    levelTitle: {
      high: '⚠️ High-risk approval',
      medium: '🟡 Medium-risk approval',
      low: '✅ Low-risk approval',
    },
    action: {
      edit: 'edit',
      shell: 'run command',
      model: 'switch model',
    },
    intentLabel: 'Intent: ',
    intent: {
      create: 'create new file',
      modify: 'partial edit (SEARCH/REPLACE)',
    },
    natureLabel: 'What changes: ',
    noRiskPattern: '✅ No known risk pattern matched ({count} rule groups checked)',
    riskLabel: 'Risk points:',
    attentionLabel: '🟡 Worth a closer look (medium-risk hint, non-blocking):',
    focusLabel: '💡 Focus here: line {line} ({why})',
    impactLabel: 'Blast radius: ',
    impactOk: 'referenced by {count} file(s) ({paths})',
    impactOkZero: 'no other file references it ({scanned} files scanned)',
    impactSkippedFiles: ', {count} unreadable file(s) skipped',
    // Wording red line: "not analyzed" is not "no impact".
    impactTimeout: 'not analyzed (timed out after {ms}ms)',
    impactSkipped: 'not analyzed (project too large, more than {maxFiles} files)',
    impactError: 'not analyzed (read failed)',
    // Fifth state (T11): low risk → no scan. Say "not scanned", never "too large"/"no impact".
    impactNotNeeded: 'low-risk change — blast radius not scanned (only medium/high are scanned)',
    impactNotApplicable: 'not applicable (this action has no file references)',
    hugeDiff: '{count} changed lines — risk analysis skipped (huge diff)',
    // Release gate 12 (v5.1): the four silent degradations must speak up.
    // Same three rules as zh: distinguishable reason + always end with "confirming as usual" + never say "safe".
    degradeConfigOff:
      'Risk analysis is off (approvalInsight=plain in config) — still confirming each change as usual',
    degradeError: 'Risk analysis failed this time — still confirming each change as usual',
    degradeNonTty:
      'Risk analysis unavailable (not an interactive terminal) — still confirming each change as usual',
    degradeCi: 'Risk analysis unavailable (CI environment) — still confirming each change as usual',
    diffFold: '… {count} more lines hidden, press v for the full diff',
    diffTruncated: '… diff truncated ({total} lines total, first {limit} shown)',
    diffFocusMark: ' ⚠️',
    keyApprove: '[y] approve',
    keyReject: '[n] reject (AI will try a more conservative approach)',
    keyExpand: '[v] full diff',
    keyCollapse: '[v] collapse diff',
    keyHelp: '[?] help',
    keyHelpClose: '[?] close help',
    helpTitle: 'What this screen tells you',
    helpHigh:
      '⚠️ High: a high-risk rule matched (delete/overwrite/auth/secret/path) — read line by line.',
    helpMedium:
      '🟡 Medium: a noisy rule matched (timeout/assertion/dependency) — a hint to look closer, not a verdict.',
    helpLow:
      '✅ Low: no known rule matched; the rule table is finite, so this is not a safety proof.',
    helpSource:
      'Rules: built-in local table ({count} groups), no model calls, no network, code never leaves your machine.',
    helpDisable: 'To turn it off: config.approvalInsight = "plain" (restores the v4.1.1 view).',
    helpKeys: 'Keys: [y] approve · [n] reject · [v] toggle full diff · [?] close this help',
  },
  prompt: {
    placeholder: 'Type your request… (Enter to send / Shift+Enter for newline / Esc to quit)',
    // v5.0 T13: the input box stays live while awaiting a reply (otherwise
    // /hints off cannot be typed at all when offline); a plain request submitted
    // at that moment is ignored — say so instead of silently swallowing it.
    busyWaiting: '⏳ Waiting for the model… (Ctrl+C to interrupt; /hints off mutes hints)',
  },
  status: {
    provider: 'Provider',
    model: 'Model',
    tokens: 'token',
    cost: 'Cost',
    /**
     * Money template (v5.6 candidate 3 ①, option A): the `¥` lives in the template,
     * **it is not appended by code any more**.
     *
     * Previously `StatusBar.tsx` did `` `¥${cost.toFixed(4)}${t().status.yuan}` `` — a
     * hardcoded `¥` prefix plus a `yuan` suffix that is itself a currency unit
     * (zh=`'元'` / en=`'¥'`) ⇒ the en screen read `¥0.0000¥`. One template, one unit.
     *
     * `{cost}` is passed in already formatted by the caller (decimal places are a
     * presentation decision and stay at the call site).
     */
    costValue: '¥{cost}',
    real: 'actual',
    cacheHit: 'Cache hit',
    /**
     * Bracket template (v5.6 candidate 3 ②): **the bracket shape is a language
     * decision, not something the component hardcodes**.
     *
     * `StatusBar.tsx` used to write full-width `（…）` at three sites (:60 real marker,
     * :63 price tier, :71 cache-hit amount), so the en screen read
     * `Cost: ¥0.0000（off-peak hours）` — full-width brackets inside an English sentence.
     * All three now share this one template: zh full-width, en half-width (with a leading
     * space, which is how parentheses sit inside English text).
     *
     * Not split into `left`/`right` keys on purpose: then every call site would
     * concatenate its own pair, and "changed one, forgot the other" could not be caught.
     * One template ⇒ changing the shape is a one-line change.
     */
    paren: ' ({inner})',
    /** Amount on the cache-hit line (v5.6 candidate 3 ②): inner text only; `paren` wraps it. */
    cacheHitApprox: 'approx. ¥{cost}',
    /**
     * Say the cost is unavailable instead of showing `¥0.0000` (v5.6 candidate 2 ②b).
     *
     * `¥0.0000` looks normal but is a lie — it tells the user "this run cost nothing"
     * when the truth is "we could not price this run" (same family as K15's
     * "the receipt itself becomes a lie"). Better to look odd and tell the truth.
     */
    costUnavailable: 'Cost unavailable (could not price model {model})',
  },
  /**
   * Price-tier labels (v5.0 K18 / D89).
   *
   * Previously a hardcoded Chinese ternary in `model/models.ts` `tierLabel()`, so en users
   * saw "📊 Current DeepSeek V4 Flash 空闲价: …" — an all-English sentence with one Chinese
   * label in the middle. Wording follows the tier-as-time-window reading (peak hours).
   */
  tierLabel: {
    peak: 'peak hours',
    offpeak: 'off-peak hours',
  },
  session: {
    resumed: 'Resumed session {id} ({count} messages)',
    newSession: 'New session',
    listTitle: 'Historical sessions (newest first)',
    empty: 'No sessions yet',
    saved: 'Session saved: {id}',
    pickerHint: '↑/↓ to select, Enter to confirm, Esc / Ctrl+C to cancel',
    pickCancelled: 'Session selection cancelled (no session was resumed)',
    noUserMessage: '(no user message)',
    // v5.2 edge path: `chat -r <id>` must speak plainly instead of dumping a Node stack trace.
    resumeInvalid: 'Invalid session id: {id} (only letters, digits, underscore, dot and dash)',
    resumeNotFound: 'No such session: {id}',
    resumeReadFailed: 'Failed to read session {id} ({reason})',
    resumeRecentTitle: 'Recent sessions (newest → oldest):',
    resumeRecentCountSuffix: 'messages',
    resumeListHint: 'List all sessions: concertoai chat -l',
  },
  plan: {
    title: 'Execution Plan',
    hint: 'Approve (y / Enter) / Reject (n / Esc)',
    approved: 'Plan approved; starting execution',
    rejected: 'Plan rejected; nothing was executed',
    // v5.0 T9: plan progress view text (was hardcoded in modals.tsx; moved to i18n
    // so the "no user-facing literals inside Ink components" guard can be strict)
    progressTitle: 'Progress {done}/{total}',
    progressFailedSuffix: ' ({failed} failed)',
    progressStep: 'Step {index}. {title}',
  },
  // v5.0 T10: rejection retrospectives (local JSONL, never uploaded)
  reflect: {
    listTitle: 'Rejection retrospectives ({count} entries, newest first)',
    listEmpty:
      'No retrospectives yet. Rejecting an edit records one automatically (local JSONL only, never uploaded).',
    listSkipped: '⚠️ Skipped {count} corrupted line(s) (manual edit or interrupted write)',
    listHint: 'Clear: concertoai reflect clear　·　Disable: concertoai config set reflections off',
    colTime: 'Time',
    colLevel: 'Level',
    colFile: 'File',
    colCategories: 'Risk categories',
    levelHigh: '⚠️ High',
    levelMedium: '🟡 Med',
    levelLow: '✅ Low',
    // "not analyzed" is not "low risk" (same wording red line as the approval card)
    levelUnknown: '— n/a',
    noFile: '—',
    noCategories: '—',
    clearConfirm: 'Clear all retrospectives? (y/N)',
    clearCanceled: 'Canceled; retrospectives unchanged.',
    clearEmpty: 'There is nothing to clear.',
    clearNeedsYes:
      '❌ Non-interactive environment requires --yes to clear (prevents scripts from wiping history).',
    cleared: '✅ Retrospectives cleared: {path}',
    clearFailed: '❌ Clear failed: {message}',
    unknownAction: 'Unknown reflect subcommand: {action} (supported: list / clear)',
    usage: 'Usage: concertoai reflect list [--limit 20] | concertoai reflect clear [--yes]',
    limitInvalid: '⚠️ --limit must be a positive integer; using the default of {limit}',
    recorded:
      '📝 Recorded to local retrospectives (see concertoai reflect list; disable with concertoai config set reflections off)',
    recordFailed: '📝 Failed to record the retrospective (ignored; approval result unaffected)',
  },
  // v5.3 B4: handoff cleanup (`handoff list / prune`). Each verdict prints its **reason**,
  // not just a count — users must be able to check why something is removable.
  handoff: {
    title: 'Handoff directory: {path} ({total} total)',
    // v5.4 candidate 1: counts split by category. A single "removable N" cannot tell whether
    // those are "session file not found" or "project path gone" — very different decisions.
    summary:
      '  sessions verified {keepRealSession} ｜ sessions unverified {keepUnverified} ｜ project still present {keepProjectExists} ｜ removable {prune}',
    keepRealSession: 'keep(evidence)',
    keepUnverified: 'keep(unverified)',
    keepProjectExists: 'keep(project)',
    prune: 'removable',
    // v5.4 candidate B: the per-directory **reason** (`detail` from `classifyHandoffDir`)
    // goes through the dictionary too — previously it was hardcoded Chinese in src,
    // so English users saw a Chinese reason next to an English label.
    detailRealSession: 'real session {session} (verified)',
    detailUnverified:
      'session {session} cannot be verified (session directory unreadable; kept conservatively)',
    detailNoHandoff: 'no handoff.md in the directory',
    detailProjectExists: 'project still present: {project}',
    detailNoProject: 'the handoff records no project path',
    detailProjectGone: 'project no longer exists: {project}',
    detailSessionFileGone: 'the file for session {session} no longer exists',
    // When two reasons are joined, the **separator is itself a language fact**
    detailJoin: '{base}; {why}',
    confirmYes:
      'Deleting {count} (of which {absentCount} have no session file); keeping {keepRealSession} (sessions verified), {keepUnverified} unverified (session directory unreadable), {keepProjectExists} (project still present). Delete {count}?',
    empty: 'No handoff directories found ({path})',
    listHint:
      'To remove the ones marked "removable": concertoai handoff prune (preview), then add --yes',
    nothingToPrune: 'Nothing to remove (all have a real session id or their project still exists)',
    dryRun: '{count} directories are removable. Nothing was deleted (dry run by default).',
    dryRunHint: 'When you are sure: concertoai handoff prune --yes',
    pruned: 'Deleted {count} directories.',
    unknownAction: 'Unknown handoff subcommand: {action} (supported: list / prune)',
  },
  // v5.0 T12: scenario hints (M3). Rendered as one dim line above the prompt:
  // never a modal, never in the message stream, never interrupting streaming.
  hints: {
    missingProjectRules:
      '💡 This project has no rules file yet; concertoai init generates AGENTS.md (for the AI) + PROJECT_GUIDE.md (for you)',
    repeatedVerifyFailure:
      '💡 Build or tests failed 2 turns in a row; let the AI locate and fix it automatically (rolls back on failure)',
    // {file} is filled in by the engine; when the path contains spaces the engine falls back to the next message
    repeatedEditRejection:
      '💡 You rejected changes to {file} twice in a row; let the Reviewer Agent scan it before retrying',
    // Fallback when no usable file path is available (pairs with `/review` auto mode, no placeholder)
    repeatedEditRejectionNoFile:
      '💡 You rejected AI changes twice in a row; let the Reviewer Agent scan recently modified files before retrying',
  },
  // v5.0 T13: `/hints` slash command (session mute / restore / status)
  hintsCmd: {
    off: '🔇 Scenario hints disabled (this session only). Restore: /hints on　·　Permanent: concertoai config set hints off',
    on: '💡 Scenario hints enabled (strictly limited: at most 3 per session, same one not repeated within 10 minutes)',
    statusOn:
      '💡 Scenario hints: enabled (at most {max} per session; the same one not repeated within {minutes} minutes)',
    statusOff: '🔇 Scenario hints: disabled (restore with /hints on)',
    usage: 'Usage: /hints on | /hints off | /hints status',
    unknownAction: 'Unknown hints subcommand: {action} (supported: on / off / status)',
  },
  // v5.2 N2: `/approvals` slash command (list tool calls auto-approved in this session)
  approvalsCmd: {
    header:
      'Auto-approved {count} time(s) in this session (no known risk rule matched, no prompt shown):',
    // Zero records must still say something — an empty reply reads as "the command did nothing"
    none: 'No auto-approvals in this session (every change went through your confirmation)',
    more: '  …{count} more not listed',
    footnote: 'Note: these changes were not prompted; all other changes were approved by you.',
    unknownTool: 'unknown tool',
    usage: 'Usage: /approvals (read-only: lists tool calls auto-approved in this session)',
  },
  // v5.0 T21: `/metrics` slash command (local metrics switch; off by default, never uploaded)
  metricsCmd: {
    on: '📊 Local metrics enabled (this session only). Permanent: concertoai config set metrics on　·　Summary: concertoai doctor --metrics',
    off: '📊 Local metrics disabled (this session only; existing data is kept). Permanent: concertoai config set metrics off',
    statusOn:
      '📊 Local metrics: enabled (writes only to {path} on this machine, never uploaded; summary: concertoai doctor --metrics; clear: /metrics clear)',
    // v5.0 T21: the disabled state still reports the file path — `/metrics status` promises
    // "on or off + where the file is + how to summarize", and a user who turned it off is the
    // one most likely to ask where the file is (to clear it / to verify nothing is written)
    statusOff:
      '📊 Local metrics: disabled (file: {path}, nothing is written while off; enable with /metrics on; permanently: concertoai config set metrics on)',
    cleared: '✅ Local metrics cleared ({count} entries removed)',
    clearedEmpty: 'Local metrics were already empty; nothing to clear.',
    clearFailed: '❌ Failed to clear local metrics: {message}',
    usage: 'Usage: /metrics on | /metrics off | /metrics status | /metrics clear',
    unknownAction: 'Unknown metrics subcommand: {action} (supported: on / off / status / clear)',
  },
  // v5.9 T1.2: multi-account commands (concertoai login / logout / whoami / account list|switch)
  accountCmd: {
    nonTtyPrompt:
      'An interactive terminal is required to enter the API key; for non-interactive use, pass --key <key>.',
    apikeyPrompt: 'Enter the API key for {name} (input hidden): ',
    emptyKey: '❌ API key cannot be empty.',
    overwritePrompt: 'Account {name} already exists. Overwrite the stored key? (y/N): ',
    cancelNotOverwritten: 'Cancelled; the key was not overwritten.',
    overwritten: '✅ Account {name} overwritten ({mask})',
    loggedIn: '✅ Account {name} logged in ({mask})',
    notRegistered: 'Account {name} is not registered.',
    loggedOutPurged: '🗑️ Account {name} logged out and its account file deleted (--purge).',
    loggedOutKept: '👋 Account {name} logged out (account file kept; add --purge to delete it).',
    whoamiNone: 'Not logged in to any account (no active). Run `concertoai login <name>`.',
    whoamiActive: 'Current account: {name} ({mask})',
    whoamiMissing:
      'Current account pointer: {name} (account config missing; log in again: concertoai login {name})',
    listEmpty: 'No accounts logged in.',
    listHeader: 'Logged-in accounts:',
    listActive: '  {name} ★ (current)',
    listActiveMissing: '  {name} ★ (current, but its account file is missing)',
    switchNotLoggedIn: '❌ Account {name} is not logged in. Run `concertoai login {name}` first.',
    switched: '✅ Switched to account {name}',
  },
  // v5.9 T1.2: `concertoai project` command group (add / list / remove / info / switch)
  projectCmd: {
    switchNotRegistered:
      '❌ Project {name} is not registered. Register it first with `concertoai project add {name} <path>`.',
    switched: '✅ Switched to project {name} ({path})',
    switchHint:
      'Note: start chat via `concertoai -p <name>` or after `cd` into the project directory, so the project-level whitelist / MCP config is loaded.',
    addAlreadyExists: '❌ Project {name} is already registered; it cannot be added twice.',
    addFailed: '❌ Registration failed: {message}',
    added: '✅ Project {name} registered ({path})',
    listEmpty: 'No registered projects.',
    listHeader: 'Registered projects:',
    colName: 'Name',
    colPath: 'Path',
    colAddedAt: 'Registered at',
    currentMark: '{name} ★ (current)',
    notRegistered: 'Project {name} is not registered.',
    removed: '🗑️ Project {name} removed.',
    infoTitle: 'Project: {name}',
    infoPath: 'Path: {path}',
    infoAddedAt: 'Registered at: {time}',
    infoWhitelist: 'Whitelist: {value}',
    infoMcpServers: 'MCP servers: {value}',
    unsetGlobal: '(not set, using global)',
  },
  // v5.9 T1.2: `/agent` slash command (src/cli/slash/agent.ts)
  slashAgent: {
    usageInstall: 'Usage: /agent install <name> — install an Agent from the marketplace',
    usageRemove: 'Usage: /agent remove <name> — uninstall an installed Agent',
    usagePromote: 'Usage: /agent promote <skill> — promote a skill to an Agent',
    usageUpdate:
      'Usage: /agent update [name | --all] — update the named Agent or batch-update all of them',
    unknownSubcommand:
      'Unknown subcommand: {rest}. Available: /agent list | install <name> | remove <name> | promote <skill> | update [name | --all]',
    installOk:
      '✅ Agent {name} installed (version {version})!\n\nRun /agent list to view it; /agent remove {name} uninstalls it.',
    removeBuiltin:
      '❌ {name} is a built-in Agent shipped with ConcertoAI and cannot be uninstalled.',
    removeNotInstalled:
      '❌ Agent {name} is not installed (use /agent list to see installed Agents).',
    removeOk: '🗑️ Agent {name} uninstalled.',
    registryUnreachable: '❌ Cannot reach the Agent registry; check your network connection.',
    updateAllUpToDate: '✅ All installed Agents are already up to date; nothing to batch-update.',
    updateAllItemUpToDate: '- ⏭️ **{name}** is already up to date',
    updateAllDone: '📦 Batch update finished ({count} updatable):\n\n{lines}',
    updateOk: '✅ Agent {name} updated to {version} ({action}).',
    updateUpToDate: '✅ Agent {name} is already up to date; no update needed.',
    updateListUpToDate: '✅ All installed Agents are already up to date.',
    updateListAvailable:
      '📦 Updatable Agents ({count}):\n\n{lines}\n\nUse /agent update <name> to update.',
    promoteNoLoader:
      '❌ Skill loader unavailable; cannot run promote (start ConcertoAI through chat).',
    promoteOk:
      '✅ Skill {name} promoted to an Agent (version {version})!\n\nGenerated at: {dir}\nRun /agent list to view it; the original skill is kept (/skill {name} still works).',
    builtinItem: '- **{name}** {version} — {description} [permissions: {perms}]',
    listBuiltinSection: '📋 Agent team ({count} built-in):\n\n{lines}',
    listInstalledSection: '📦 Installed external Agents ({count}):\n\n{lines}',
    listInstalledNone:
      '📦 Installed external Agents: none (use /agent install <name> to install from the marketplace)',
    listHint:
      'Note: built-in Agents ship with ConcertoAI; external Agents come from the marketplace and are fail-closed on permissions (undeclared tools are always denied).',
    updatableStatus: ' (↑ updatable to {version})',
    latestStatus: ' (up to date)',
    installedItemWithLatest:
      '- **{name}** {version}{status} — [permissions: {perms}] (installed at {time})',
    installedItem: '- **{name}** {version} — [permissions: {perms}] (installed at {time})',
    listHintWithUpdateAll:
      'Note: built-in Agents ship with ConcertoAI; external Agents come from the marketplace and are fail-closed on permissions (undeclared tools are always denied). Use /agent update --all to batch-update.',
  },
  // v5.0 T21: `doctor --metrics` summary (last 100 entries; no data means no data, not a wall of 0%)
  metrics: {
    title: 'Local experience metrics',
    enabled: 'enabled (local JSONL, never uploaded)',
    disabled: 'disabled (off by default; enable with `concertoai config set metrics on`)',
    fileLine: 'stored at: {path}',
    empty: 'no metrics yet (data accumulates once enabled)',
    skipped: '⚠️ skipped {count} corrupted line(s) (manual edit or interrupted write)',
    approvalLine: 'approvals: {count} | avg {avg}ms | median {median}ms | reject rate {rate}',
    suggestionLine:
      'hints: {count} | observable {observed} | adoption {rate} ({unobservable} unobservable)',
    suggestionLineUnobservable:
      'hints: {count} | adoption not evaluable (no observable behaviour in this data)',
    checkLine: 'checks: {count} | pass rate {rate}',
    verbLine: 'verbs: {list}',
    noVerbs: '—',
  },
  balance: {
    available: 'Account available',
    unavailable: 'Account unavailable',
    empty: 'No balance info',
    line: '💰 Balance: {symbol}{total}',
    // v5.0 T7: current-tier real price (peak / off-peak label)
    priceTier:
      '📊 Current {model} {tier}: input ¥{input}/M · cache hit ¥{cacheHit}/M · output ¥{output}/M',
    // v5.0 T7 revision: honest notice when the statutory-holiday calendar is not configured
    holidayNotConfigured:
      'ℹ️ Statutory holiday calendar not configured (config.pricingHolidays): holidays and make-up workdays still use the Mon-Fri 9-12 / 14-18 rule, so the tier shown may be wrong.',
  },
  peakTime: {
    askSwitch:
      'It is currently peak time (workdays 9-12 / 14-18). Switch to local model {model} ({baseUrl}) to save API costs?',
    switched: 'Switched to local model {model} ({baseUrl})',
    declined: 'Keeping primary model {model}',
    ignored: 'Peak-time switching is configured as ignore; keeping primary model {model}',
    noInteractive:
      'Non-interactive environment; skipping peak-time switch, keeping primary model {model}',
  },
  doctor: {
    title: 'ConcertoAI environment diagnostics',
    ok: '✅',
    fail: '❌',
    money: '💰',
    nodeLabel: 'Node.js',
    platformLabel: 'Platform',
    apiKeyLabel: 'API Key',
    apiKeySet: 'set',
    apiKeyMissing: 'not set (cannot query balance)',
    configLabel: 'Config file',
    configOk: '{path} (readable, schema v{version})',
    configMissing: '{path} (missing, using defaults)',
    configBroken: '{path} (read failed: {message})',
    sessionDirLabel: 'Session dir',
    sessionWritable: '{path} (writable)',
    sessionNotWritable: '{path} (not writable: {message})',
    modelsLabel: 'Model table',
    modelsCount: '{count} models ({ids})',
    modelsEmpty: 'Model table is empty',
    accountsLabel: 'Accounts',
    accountNoActive: 'no active account (run `concertoai login <name>` to log in)',
    accountOk: 'active: {name} (account complete)',
    accountBroken: 'active: {name} (account config missing; run `concertoai login {name}`)',
    balanceLabel: 'Account balance',
    balanceAvailable: 'Account available',
    balanceUnavailable: 'Account unavailable',
    balanceSkipped:
      'not queried (no API key: use env var / concertoai login / config.json — any one works)',
    balanceFailed: 'query failed: {message}',
    balanceEntry: '{currency}: total {total} | granted {granted} | topped-up {toppedUp}',
    // VS Code health diagnostics (v3.4 M3 / doctor --vscode)
    vscodeTitle: 'VS Code health diagnostics',
    vscodeProcessLabel: 'Code processes',
    vscodeProcessOk: '{count} (normal)',
    vscodeProcessWarn: '{count} (elevated; close extra windows and merge workspaces)',
    vscodeProcessFail:
      '{count} (critical; likely multi-window x AI extensions blow-up, close extra windows now)',
    vscodeProcessUnavailable: 'unable to detect (command failed or timed out)',
    vscodeDumpLabel: 'Crash dumps',
    vscodeDumpOk: 'no backlog (0)',
    vscodeDumpWarn: '{count} / {size} (cleanup recommended)',
    vscodeDumpFail: '{count} / {size} (severe backlog, clean up)',
    vscodeDumpCleanCmd: 'cleanup command: {command}',
    vscodeAiExtLabel: 'AI extensions',
    vscodeAiExtOk: '{count} (<=3, normal)',
    vscodeAiExtWarn: '{count} (>3, redundant AI extensions; disable or uninstall)',
    vscodeAiExtUnavailable: 'unable to detect (code CLI not in PATH)',
    vscodeAiExtNotDisabled: 'installed but not disabled: {ids}',
    vscodeAiExtSuggest: 'suggestion: {command} or write to argv.json',
    vscodeArgvLabel: 'argv.json',
    vscodeArgvOk: '{path} (disable-extension correct, {count} disabled)',
    vscodeArgvWarn: '{path} (present but no disable-extension configured)',
    vscodeArgvMissing: '{path} not found (no persistent disable config)',
    vscodeArgvIneffective:
      '⚠️ ineffective location: %APPDATA%\\Code\\argv.json exists but VS Code does not read it (actual: ~/.vscode/argv.json); delete or move it',
    vscodeArgvInvalidField:
      '❌ wrong field name: plural disable-extensions only accepts boolean (true = disable all); use singular disable-extension for an array — VS Code silently ignores mismatched types, disabling does not take effect',
    vscodeArgvInvalidValue: '❌ invalid value: disable-extension must be an array of strings',
    vscodeArgvPluralAll:
      '⚠️ disable-extensions: true = disable ALL extensions (to disable only specific ones, use singular disable-extension array)',
    vscodeArgvInvalidId:
      '❌ invalid extension ID quoting: must be JSON strings (wrapped in "); found unquoted/single-quoted/trailing comma',
    // v4.0 M3 T3.2: model recommendation block
    recommendLabel: 'Model recommendation',
    recommendLine: 'Recommend {provider}/{model} (monthly cost est. ¥{monthlyCost}) — {reason}',
    recommendReasonLowLocal: 'Low budget + local Ollama available; zero cost, offline-capable',
    recommendReasonLowCloud: 'Low budget + no local model; DeepSeek low-cost tier',
    recommendReasonMedium: 'Default combo; balanced cost/quality',
    recommendReasonHighLarge: 'Large project + high budget; prefer the strongest model',
    recommendReasonHighSmall: 'High budget + lightweight project; OpenAI value tier',
    recommendLocalUnavailable: 'Local Ollama probe failed (no local model recommended)',
    // v4.0 M3 T3.5: config migration integrity check
    migrationLabel: 'Config migration integrity',
    migrationOk: 'v4 migration complete (schema v2 + defaultProvider + providers)',
    migrationNotMigrated:
      'Config is still v3 format (schema v1); it will be auto-migrated at startup',
    // v5.2 N1: "no config file" is a different fact from "v3 pending migration".
    migrationNoConfig: 'No config file yet — the default v4 config will be used',
    migrationBackupOk: 'backup exists: {path}',
    migrationBackupMissing: 'backup missing (config.v3.bak not found)',
    // v5.0 K1 fix: distinguish "migrated but backup lost" from "never migrated, no backup needed"
    migrationBackupLost:
      'backup lost (this machine ran the v3→v4 migration but config.v3.bak is gone; cannot roll back)',
    migrationBackupNotNeeded:
      'backup not needed (no v3→v4 migration happened here; config was born as v4)',
    // v5.2 N1 (completion): the "v3 pending migration" branch must NOT reuse
    // migrationBackupNotNeeded — that sentence says "config was born as v4", which
    // contradicts the line right above it ("your config is still v3").
    // migrateV3ToV4 copies the original file to config.v3.bak before writing, so the
    // honest thing to say here is "it will be backed up".
    migrationBackupPlanned: 'the current config will be backed up to {path} before migration',
    migrationSessionOk:
      'session format compatible (v4 only adds fields; v3 sessions are not broken)',
    migrationIdempotentOk: 'idempotent (check is read-only; repeated runs have no side effects)',
    // v5.0 K2 fix: API key source notes (config fallback makes guide option ③ verifiable)
    apiKeyNoteEnv: ' (environment variable takes precedence)',
    apiKeyNoteConfig: ' (from config file providers.deepseek.apiKey)',
    apiKeyNoteAccount: ' (account: {name} {masked})',
  },
  reviewer: {
    // v4.0 M1 T1.6: autoFix copy (/review --fix, review-to-fix loop)
    autofixBatchSummary: 'autoFix batch repair of {count} suggestion(s) (class A)',
    autofixProgress: 'Repairing issue {fixed}/{total}…',
    fixResultTitle: '🔧 Fix Results',
    fixResultLine:
      '✅ {fixed} fixed / ⚠ {manual} need manual review / ❌ {rolledBack} auto-rolled back',
    fixItemFixed: '✅ {location} — {title}',
    fixItemRolledBack: '❌ {location} — {title} (auto-reverted: {reason})',
    fixItemManual: '⚠ {location} — {title} ({reason})',
    reasonVerifyFailed: 'verify failed after fix; auto-reverted',
    reasonManual: 'needs manual review',
    // v5.0 K16: incomplete review (never say "no issues found" when dimensions were not reviewed)
    incompleteTitle: 'Review incomplete ({done}/9 dimensions reviewed)',
    incompleteHint:
      '> ⚠️ This does NOT mean "no problems" — the dimensions below were **not reviewed**. Fix the cause and re-run.',
    incompleteItem: '- {dimensions}: {reason} ({detail}) → {action}',
    incompleteNoIssues:
      '⚠️ No issues were found, but the **review is incomplete** (see above) — do not treat this as "code is fine".',
    // v5.0 C4: no empty "header-only" summary table when there are zero issues
    summaryEmpty: '✅ All 9 dimensions are clean (no summary table needed).',
    summaryEmptyIncomplete:
      '⚠️ Nothing to summarise, but the review is incomplete (see above) — that does not mean all 9 dimensions are clean.',
    reasonUnauthorized: 'authentication failed (API key invalid or expired)',
    reasonQuota: 'insufficient balance / quota exhausted',
    reasonNetwork: 'network unreachable (offline / DNS / proxy)',
    reasonTimeout: 'sub-agent timed out',
    reasonParseFailed: 'model reply could not be parsed as review results',
    reasonTurnLimit: 'sub-agent hit its turn limit; conclusions are incomplete',
    reasonError: 'other error',
    actionUnauthorized:
      'check the key: concertoai doctor; or log in again: concertoai login <name> --key sk-...',
    actionQuota: 'top up and retry: concertoai balance shows the current balance',
    // K14: the endpoint is configurable now, so do not name a single host —
    // pointing a custom-endpoint user at api.deepseek.com sends them to the wrong place.
    actionNetwork:
      'retry once the network is back; with a proxy, make sure your configured endpoint is reachable (default api.deepseek.com)',
    actionTimeout: 'narrow the scope (review a single file) or retry later',
    actionParseFailed: 'run once more; if it keeps happening, please report it',
    actionTurnLimit: 'narrow the scope (review a single file) and retry',
    actionError: 'retry later; if it persists, run concertoai doctor to check the environment',
    // v5.0 K7: three-state auto-test line ("no script" is not "tests failed")
    testNotRunNoScript: 'not run (project has no verify script)',
    // v5.9 T1.2: ReviewReportView (TUI report card of /review) — titles / sections / counts (`{total}`, never a hard-coded 9)
    reportTitle: '📋 Reviewer Agent Review Report',
    reportScope: 'Scope: {scope}',
    reportTime: 'Reviewed at: {time}',
    reportTestLine: 'Automated tests: {status}',
    reportSeverityLine:
      'Severity: 🔴 critical × {critical} · 🟡 medium × {medium} · 🟢 suggestion × {suggestion}',
    reportIncomplete: '⚠️ Review incomplete ({done}/{total} dimensions reviewed)',
    reportIncompleteHint:
      'This does NOT mean "no problems" — the dimensions below were not reviewed. Fix the cause and re-run.',
    reportIncompleteItem: '• {dimensions}: {reason} ({detail})',
    reportNoIssuesIncomplete:
      '⚠️ No issues were found, but the review is incomplete (see above); do not treat this as "code is fine".',
    reportClean: '✅ No obvious issues found; code quality looks good.',
    reportCriticalTitle: '🔴 Critical issues ({count})',
    reportMediumTitle: '🟡 Medium issues ({count})',
    reportSuggestionTitle: '🟢 Suggestions ({count})',
    reportSummaryTitle: '📊 Dimension summary',
    // TUI per-item fix result: `fixed` reuses fixItemFixed; rolledback / manual use reportFixItem
    // (deliberately NOT reusing fixItemRolledBack / fixItemManual — their zh text differs from what
    //  the TUI renders today, so reusing them would change the zh screen output)
    reportFixItem: '{icon} {location} — {title}{reason}',
    reportFixItemReason: ' ({reason})',
  },
  workflow: {
    // v4.0 M2 T2.6: workflow copy (concertoai workflow + /workflow)
    usage: 'Usage: concertoai workflow <list|init|run|export|import|create>',
    listEmpty: 'No workflows installed yet',
    listHint:
      'Generate one with `concertoai workflow init <template>`, or import a file with `concertoai workflow import <file>`',
    listHeader: 'Installed workflows ({count})',
    initPrompt: 'Choose a workflow template:',
    initChoice: 'Enter a number or template name: ',
    initAborted: 'No template selected; cancelled',
    initUnknown: 'Unknown template: {name}',
    initDone: 'Workflow {name} generated → {file}',
    runMissing: 'Usage: concertoai workflow run <name>',
    runStart: '▶ Starting workflow {name} ({steps} steps)',
    runProgress: 'Running step {current}/{total}: {step}…',
    runOk: 'Workflow {name} completed successfully',
    runFailed: 'Workflow {name} failed (failed step: {step}, {skipped} skipped)',
    // v4.1 P0-1: friendly message for cyclic dependency (no more crash.log)
    runFailedCycle:
      'Workflow {name} has a cyclic dependency ({cycle})\n💡 Edit {name}.yml and remove the mutual depends (e.g. A depends on B and B depends on A), then re-run.',
    runFailedNext:
      '💡 Next: fix the failed step and re-run:\n   concertoai workflow run {name}\nChanges rolled back on A are restored.',
    workflowNotFound:
      'Workflow not found: {name} (generate one with `workflow init` or import a file)',
    workflowParseError:
      'Workflow {name} failed to parse: {message}\n💡 Check YAML syntax (use block-style lists for depends/files:\n   depends:\n     - lint)',
    exportMissing: 'Usage: concertoai workflow export <name>',
    exportTitle: 'Workflow {name} definition:',
    importMissing: 'Usage: concertoai workflow import <file>',
    importDone: 'Workflow {name} imported → {file}',
    importFailed: 'Import failed: {error}',
    createMissing: 'Usage: concertoai workflow create "<natural-language description>"',
    createFailed: 'Generation failed; please write the YAML manually',
    createPreview: 'Generated workflow preview (y to save / other to cancel):',
    createConfirm: 'Save this workflow? (y/N): ',
    createDone: 'Workflow {name} saved → {file}',
    createAborted: 'Save cancelled',
    failureHeader: '⚠️ Workflow execution failed',
    failureSummary: '💡 Summary: {summary}',
    failureStep: '❌ Step {step} failed',
    failureOptions: '[R]etry [S]kip [F]ix and retry [A]bort',
    failurePrompt: 'Choose (R/S/F/A): ',
    failureFixWait:
      'ℹ️ Step {step} needs a manual fix. Edit the code, then press Enter to retry; type a to abort (full rollback). Auto-aborts after {seconds}s without input.',
    failureFixPrompt: 'Waiting for fix (Enter to retry / a to abort): ',
    failureFixInvalid: 'Invalid input (Enter to retry / a to abort).',
    // v4.1 T1.4: pre-run environment preflight + lightweight auto-init
    preflightMissing: '⚠️ Environment not ready ({count} item(s) missing):',
    preflightItemScript: '  - Missing script {name} (can be auto-initialized)',
    preflightItemDep: '  - Dependency not installed: {name} (can be auto-installed)',
    preflightItemConfig: '  - Config file missing: {name} (can be auto-generated)',
    preflightItemManual:
      '  - Missing script {name} (cannot be auto-initialized; configure manually)',
    preflightAskInit: 'Auto-initialize the fixable items above? [Y/n]: ',
    preflightPlanTitle: 'The following initialization steps will run (all require your approval):',
    preflightPlanCmd: '  $ {command}',
    preflightPlanWrite: '  ✎ write {file}',
    preflightPlanScript: '  ✎ package.json scripts.{name} = {command}',
    preflightConfirm: 'Confirm initialization? (y/N): ',
    preflightInitDone: '✅ Environment initialized',
    preflightInitFailed: '❌ Initialization failed: {error} (stopped; fix and retry)',
    preflightSkipped:
      'Skipped initialization; continuing with current config (missing steps may fail)',
    preflightContinue: 'Some items cannot be auto-fixed. Continue anyway? (y/N): ',
    // v4.1 P1-4: explicit stop message when user declines to continue (no silent exit)
    preflightStopped: 'Stopped. Configure the missing items first, then retry.',
    preflightNoTty:
      'Non-interactive environment and prerequisites missing; stopped. Configure the missing items first.',
    approveStep: '⏸ Step requires approval. Command: {command}',
    approvePrompt: 'Approve execution? (y/N): ',
    inferFound: 'Possible dependencies detected between steps:',
    inferPrompt: 'Add these depends edges? (y/N): ',
    inferSkipped: 'Dependency inference skipped (config unchanged)',
    // v5.9 T1.2: parser.ts — schema validation messages (zod schema built inside parseWorkflowYaml, never at module scope)
    stepNameRequired: 'Step name cannot be empty',
    stepRunRequired: 'run command cannot be empty',
    wfNameRequired: 'Workflow name cannot be empty',
    wfNamePattern: 'Workflow name may only contain letters, digits, underscores and hyphens',
    stepsRequired: 'At least one step is required',
    // v5.9 T1.2: parser.ts — YAML subset parse errors (`Line {line}: …`)
    parseEmptyYaml: 'Workflow YAML is empty',
    parseTopIndent: 'Line {line}: top-level keys must not be indented',
    parseTopKeyValue: 'Line {line}: cannot parse top-level key/value pair',
    parseTopKeyMissingValue: 'Line {line}: top-level key {key} has no value',
    parseVersionNumber: 'Line {line}: version must be a number',
    parseUnknownTopKey: 'Line {line}: unknown top-level key {key}',
    parseMissingSteps: 'Workflow is missing a steps list',
    parseValidationFailed: 'Workflow validation failed ({detail})',
    parseStepIndent:
      'Line {line}: steps list items must start with "- " and use consistent indentation',
    parseStepNameFirst: 'Line {line}: step list item must start with "- name: <name>"',
    parseStepFieldIndent: 'Line {line}: step fields have inconsistent indentation',
    parseStepFieldUnparsable: 'Line {line}: cannot parse step field',
    parseFieldMustBeList: 'Line {line}: {key} must be a list (the next line starts with "- ")',
    parseStepFieldMissingValue: 'Line {line}: step field {key} has no value',
    parseRetryNumber: 'Line {line}: retry must be a number',
    parseListItemIndent:
      'Line {line}: list items must start with "- " and use consistent indentation',
    parseListItemEmpty: 'Line {line}: list item cannot be empty',
    // v5.9 T1.2: parser.ts — dependency inference reasons (the rule table stores a stable key; t() is read at use site)
    inferReasonPublishBuild: 'publishing usually needs a build first',
    inferReasonTestBuild: 'tests usually need a build first',
    inferReasonTypecheckLint: 'lint and typecheck usually go together (lint, then typecheck)',
    inferReasonTypecheckBuild: 'typecheck usually needs a build first',
    inferReasonBuildLint: 'build usually needs lint to pass first',
  },
  plugin: {
    // v4.0 M4 T4.1~T4.5: plugin marketplace copy (concertoai plugin + /plugin)
    usage: 'Usage: concertoai plugin <install|search|list|remove|browse|recommend|popular>',
    // Categories (browse display: icon + name)
    categoryTool: '🔧 Tools',
    categoryWorkflow: '📋 Workflows',
    categoryAgent: '🤖 Agents',
    // install
    installMissing: 'Usage: concertoai plugin install <name>',
    installSearching: '🔍 Matching registry for: {name}…',
    installStart: '📦 Installing {name}@{version}…',
    installOk:
      '✅ Plugin {name}@{version} installed → {dir}\n\nRun /plugin list in chat to view, or follow the plugin docs.',
    installUpdated: '✅ Plugin {name} updated to {version} → {dir}',
    installFailed: '❌ Plugin install failed: {message}',
    installCanceled: 'Install of {name} cancelled (permission not approved; nothing was written).',
    installAlready: '📦 {message}',
    // Permission list (T4.2: colored icons at a glance)
    permissionTitle: '🔐 Permissions (verified at runtime; undeclared permissions are rejected):',
    permissionConfirm: 'Install? (y/N): ',
    permissionEmpty: '(no permissions declared — read-only mode; sensitive operations rejected)',
    // search
    searchMissing: 'Usage: concertoai plugin search <keyword>',
    searchTitle: '🔍 Plugin marketplace ({count}):',
    searchEmpty: 'No plugins match "{keyword}".',
    searchHint: '\n\nInstall with `concertoai plugin install <name>`.',
    searchInstalled: ' [installed {version}]',
    // list
    listEmpty: 'No plugins installed yet.',
    listHint:
      'Browse the marketplace with `concertoai plugin browse`, or install with `concertoai plugin install <name>`.',
    listHeader: 'Installed plugins ({count}):',
    // remove
    removeMissing: 'Usage: concertoai plugin remove <name>',
    removeOk: '✅ Plugin {name} removed.',
    removeNotFound: '❌ Plugin {name} is not installed (cannot remove).',
    // browse (T4.1a: category browse with downloads + rating)
    browseMissing: 'Usage: concertoai plugin browse [category] (category: tool / workflow / agent)',
    browseHeader: '📚 Plugin marketplace ({category}, {count}):',
    browseAll: 'All',
    browseLine: '- **{name}** {version} — {description} (⬇ {downloads} ⭐ {rating})',
    browseEmpty: 'No plugins in this category.',
    // recommend (T4.1a: project-feature heuristics)
    recommendHeader: '💡 Detected project traits; recommended for you:',
    recommendReasonExpress:
      'Express detected → recommend api-docs (auto-scan routes to generate API docs)',
    recommendReasonTodo:
      'TODO/FIXME markers detected → recommend todo-tracker (track tasks into a list)',
    recommendReasonRelease:
      'package.json detected → recommend release-helper (version check → gates → release)',
    recommendReasonGit:
      'git repo detected → recommend git-status (one-shot branch/staged/untracked summary)',
    recommendEmpty:
      'No clear project traits detected; try `concertoai plugin browse` to browse all plugins.',
    // popular (T4.1a: Top 10)
    popularHeader: '🔥 Community hot plugins Top {count}:',
  },
  provider: {
    // v4.0 M3 T3.1/T3.2b: provider management copy
    listTitle: 'Available providers:',
    statusOk: 'available',
    statusDegraded: 'degraded',
    statusUnavailable: 'unavailable',
    defaultLabel: 'default',
    ollamaLocalHint: 'Local model (Ollama) — zero cost, offline-capable',
    switchHint:
      'Switch: `concertoai provider switch <name>` or `concertoai --provider <name>` (temporary)',
    switchUnknown: 'Unknown provider: {name} (configure providers.{name} first)',
    switchDone: 'Default provider switched → {name}',
    authUnknown: 'Unknown provider: {name} (only deepseek / openai supported)',
    authPrompt: 'Enter {name} API Key (hidden):',
    authNoTty: 'Non-interactive terminal cannot hide input; use --key <key> instead',
    authEmpty: 'API Key must not be empty',
    authCanceled: 'Authentication cancelled (Ctrl+C)',
    authFailed: '❌ Key verification failed: ',
    authOk: '✅ Key verified',
    authVerifyOnly: '(--verify only; not saved)',
    authSaved: '✅ {name} API Key saved to accounts/ (0600) and set active',
    authSaveFailed: '❌ Save failed: ',
    // T3.4 fallback + T3.2a cost hints (status bar)
    fallbackNote: 'Primary model {primary} unavailable; switched to {fallback} (reason: {reason})',
    costCompare: 'Switched to {current}; estimated cost is about {ratio}x of {baseline}',
    costCompareLocal: 'Using a local model (Ollama) — zero cost, offline-capable',
    sessionCostCompare:
      'This session cost ¥{actual} ({current}); with {baseline} it would be about ¥{estimate}',
  },
  selfHeal: {
    // Phase labels (v3.3 S1: selfHealPhaseLabel moved into i18n)
    phaseVerify: 'Running verify',
    phaseLintFix: 'Lint fix',
    phaseModelFix: 'Model fix',
    phaseVerifyFix: 'Post-fix verify',
    phaseRollback: 'Rollback',
    phaseDone: 'Done',
    // Attempt action labels (v3.3 S1: actionLabel moved into i18n)
    actionLintFix: 'lint direct fix',
    actionModelFix: 'model fix',
    actionSkip: 'skipped',
    // Report copy (formatSelfHealReport)
    verifyPassedNoFix: '✅ verify passed, no fix needed',
    repairedPassed: '✅ self-heal repaired: verify passed',
    exceeded: '❌ Fix attempts exhausted; please handle manually',
    verifyFailed: '❌ verify failed; please handle manually',
    repairProcessTitle: '### Repair process',
    attemptLine: '{n}. Attempt #{attempt}: {action}{fixes} {outcome}',
    unknownReason: 'unknown reason',
    rolledBack: '→ ❌ rolled back ({reason})',
    notFixed: '→ ⏭ not fixed ({suggestion})',
    skipped: '→ ⏭ skipped',
    verifyPassed: '→ ✅ verify passed',
    keepGoing: '→ 🔁 continuing (errors remain)',
    remainingTitle: '### Remaining errors ({count}, manual)',
    snapshotCommitted: 'Snapshot committed; no residue.',
    snapshotProtection:
      '⚠️ Snapshot protection enabled: ineffective fixes were rolled back; leftover snapshots can be viewed with `concertoai snapshot list`.',
    snapshotWarning:
      '⚠️ Snapshot protection inactive: snapshot registration failed for this model fix, automatic rollback unavailable (please review changes manually).',
    // feedback data layer (v3.4 T1.4 I1: suggestion copy via i18n so --lang en reports stay all-English)
    feedbackBuildFailed:
      'Build failed: check the tsup.config.ts entry, missing dependencies, or export syntax',
    feedbackTestFailed:
      'Test failed: check the test assertions or the tested module implementation (self-heal does not auto-fix tests)',
    feedbackTypeError:
      'Type error ({code}): add type annotations or adjust the types manually (self-heal only auto-fixes missing imports / missing annotations)',
    feedbackFormatError: 'Format error: run `npm run lint:fix` to auto-fix',
    feedbackUnknown: 'Unknown error: please check manually',
    feedbackDenied: 'User rejected the auto-fix; please handle manually',
    feedbackWriteFailedRolledBack: 'Fix write failed; rolled back. Please handle manually',
    feedbackWriteFailed: 'Fix write failed; please handle manually',
    // repair.ts debug logs (v4.0 M1 T1.6: I4 carry-over, localized logs)
    logLintFixAttempt:
      '[self-heal] attempt {attempt}: running npm run lint:fix ({count} lint error(s))',
    logLintFixFailed:
      '[self-heal] lint:fix failed; remaining type errors skipped (environment issue), hand off to human',
    logModelFixAttempt:
      '[self-heal] attempt {attempt}: model-fixing type error {code} @ {file}:{line}',
    logRemainingManual: '[self-heal] remaining errors are not auto-fixable; hand off to human',
  },
  team: {
    // v4.0 M5: parallel multi-agent execution (team --parallel)
    parallel: {
      taskPrefix: 'task {taskId} ',
      taskDone: '⚡ task {taskId} finished in parallel',
      taskFailed: '❌ task {taskId} failed in parallel',
      fallbackSerial: 'Cannot split into parallel tasks; executing sequentially',
      conflict: '⚠️ {taskA} and {taskB} both modified {file}; please choose which version to keep',
      summaryOk: '✅ all {count} tasks completed',
      summaryPartial: '⚠️ {ok} done / {failed} failed ({failedIds})',
    },
  },
  ui: {
    thinking: 'Thinking',
    // v5.6 candidate 3 ③: message role labels (previously hard-coded `'你'` / `'助手'` / `'工具'`
    // in the render path of `App.tsx`). Presentation fact -> belongs to i18n.
    roleUser: 'You',
    roleAssistant: 'Assistant',
    roleTool: 'Tool',
    toolRunning: 'Running tool: {name}',
    // v5.1 T2.2: step counter (deliberately no total -- the loop cannot know it up front)
    toolStep: 'Step {n} · {text}',
    // v5.1 T1.2: auto-approve trail (never silent; count because `notice` is a single slot)
    autoLowNotice:
      '⚡ Auto-approved {count} time(s) (no known risk rule matched out of {rules}), latest: {summary}',
    toolDone: 'Tool finished: {name}',
    quit: 'Exited. Session saved.',
  },
  welcome: {
    // v4.1 T2.2: first-run welcome guide (user feedback 3: beginners don't know the flow)
    title: '🎉 Welcome to ConcertoAI!',
    line1: '  Type a request to start; /help shows slash commands',
    line2: '  Common: /plan plan-first · /review code review · /workflow run workflows',
    line3: '  Health check: concertoai doctor · Quit: Ctrl+C (session saved)',
  },
  /**
   * All user-visible output of `/model` and the auto guide (v5.6, finishing K18).
   *
   * Kept out of `cli.model` on purpose: that one is **argument help** (the `--model`
   * description), while these are runtime output — mixing them means editing help
   * can silently damage runtime text.
   *
   * **Units (user ruling ③)**: `¥` and `tokens` stay as-is in English (prices are in
   * CNY — never pretend they are dollars); but "/百万" is *wording*, so English says
   * `M`. Hence `¥1/百万` (zh) vs `¥1M` (en) must be asserted per locale.
   */
  modelCmd: {
    unknownModel: 'Unknown model: {model} (available: {available})',
    statusCurrentUnknown:
      '🤖 Current model: {model} (not in the DeepSeek price table — treated as a local/third-party model, cost shown as 0)',
    statusUnknownHint: 'Tip: /model list shows the available DeepSeek models.',
    statusCurrent: '🤖 Current model: {label} ({id})',
    statusPrice: '   Tier: {tier} (input ¥{input}M · output ¥{output}M · cache hit ¥{cacheHit}M)',
    statusWindow: '   Context window: {window} tokens · concurrency limit: {rateLimit}',
    statusUsage:
      'Usage: /model auto (auto preset) · /model list (list models) · /model <id> (switch manually)',
    listTitle: '📋 Available models (tier: {tier})',
    listCurrentMark: ' ← current',
    listItem:
      '- {label} ({id}){mark}\n    input ¥{input}M · output ¥{output}M · cache hit ¥{cacheHit}M',
    listAutoNote:
      'Also: /model {auto} (auto preset, defaults to {start}, never upgrades by itself)',
    providerNotDeepseek:
      '⚠️ Current provider is {provider}; /model only switches DeepSeek models.\nTo switch providers use `concertoai provider switch <name>`.',
    alreadyCurrent: 'ℹ️ Already using {label} — nothing to switch.',
    costCompare:
      'Cost comparison (same sample usage, {tier}): now ¥{from} → {label} ¥{to} (about {ratio}x)',
    switchedDowngrade:
      '✅ Switched to {label} (cheaper, applied immediately)\n{cost}\nTip: if capability drops you can switch back any time with /model {prev}.',
    confirmUpgrade: 'About to switch to a more expensive model, {label}.\n{cost}\nContinue?',
    upgradeCancelled: 'Switch cancelled — staying on {label}.\n{cost}',
    switchedUpgrade:
      '✅ Switched to {label}\n{cost}\nTip: when you have cost headroom, /model {prev} switches back and saves money.',
    autoEnabled: '🤖 Auto preset enabled: defaulting to {label}',
    autoPriceLine:
      '   Tier ({tier}) unit price: input ¥{input}M · output ¥{output}M · cache hit ¥{cacheHit}M',
    autoStrategy:
      '   Policy: everyday chat and simple tasks use the default tier (cheapest); you will be prompted when a task looks clearly harder and an upgrade may help.',
    autoNoAutoUpgrade:
      '   ⚠️ The model is never upgraded automatically — whether to spend more on a stronger model is always your call (transparent cost + fail-closed).',
    autoUpgradeHow:
      '   How to upgrade (manual + confirmation): /model {target} — same sample usage about ¥{toCost} vs now ¥{fromCost} (about {ratio}x)',
    autoSampleUsage:
      '   Sample usage: input {input} / output {output} (incl. {cacheHit} cache hits) tokens — same basis as the doctor monthly cost estimate.',
    autoOnlyTier: '   Already on the only tier — there is no stronger model to upgrade to.',
    upgradeHint:
      '💡 Harder task? You can upgrade manually to {label}: /model {target} (same sample usage costs about {ratio}x, applies after you confirm)',
    // ── These two come from `resolveModel` in src/cli/common.ts (entry layer; CLI
    // start-up and `run` go through it too). Wording intentionally differs from the
    // keys above: in the product they are two different sentences (one is `/model auto`
    // output, the other a start-up notice). Unifying the copy is a **copy change**,
    // out of scope for i18n ⇒ keep each as-is, only localize.
    resolveAutoNotice:
      '🤖 Auto preset: using {label} (never upgrades by itself; run /model {target} manually to use a stronger model)',
    resolveUnknownModel: 'Unknown model: {model} (available: {available} / auto)',
    // v5.6 候选 5：non-deepseek provider received `auto` ⇒ readable start-up error with
    // the three answers (what's wrong / the right value / the next command). Not the
    // "unknown model" wording: the user didn't mistype anything — `auto` only means
    // something with DeepSeek.
    autoNotSupportedByProvider:
      "❌ The auto preset is only meaningful with DeepSeek (current provider: {provider}). This provider's default model is {defaultModel}. Next step: run `concertoai --provider {provider} chat -m {defaultModel}`, or switch back to DeepSeek with `concertoai provider switch deepseek`.",
  },
  /**
   * Cost receipt (K15): printed once by each spending verb (review / commit / fix).
   * Numbers come from locally accumulated response usage (model/usage-tally.ts),
   * not from a pre-call estimate. When usage is unavailable we say "unknown" —
   * never a fake ¥0 that reads as "this run was free".
   */
  usage: {
    line: '💰 This run: {calls} call(s) | input {input} / output {output} tokens (cache hit {cacheHit}) ≈ ¥{cost}',
    unpriced:
      '💰 This run: {calls} call(s) | input {input} / output {output} tokens ≈ ¥{cost} ({models} has no price entry; that part is uncounted)',
    unmeasured: 'ℹ️  Token usage was not reported by the current client — cost unknown.',
    // K14: a custom endpoint (proxy / self-hosted gateway / Ollama) has its own
    // billing we cannot know — the amount is a list-price estimate, not a bill.
    endpointNote: ' (custom endpoint: amount estimated with DeepSeek list prices, not a bill)',
  },
  help: {
    // v5.0 T14: slim first screen — Quick start → Common → Interactive → Advanced.
    // No more flat list of all commands (21 lines = 46 total, beginners drowned).
    fastStart: 'Quick start (3 steps)',
    fast1: '  ① Health check   concertoai doctor',
    fast2:
      '  ② Project rules  concertoai init      (AGENTS.md for the AI + PROJECT_GUIDE.md for you)',
    fast3: '  ③ Start chatting concertoai chat      (or just concertoai; /help for slash commands)',
    common: 'Common commands',
    commonHint: '(full list: concertoai --help --all)',
    slash: 'Interactive (inside chat, start with /)',
    slashPlan: 'plan first, then execute',
    slashReview: 'code review (optionally on given files)',
    slashWorkflow: 'run a workflow',
    slashHints: 'scene hints switch (on / off / status)',
    slashApprovals: 'list tool calls auto-approved in this session',
    advanced: 'Advanced',
    advancedHint: '  Run concertoai <command> --help for full usage of any command above',
  },
  /**
   * Risk-rule copy (v5.8 M3 T3.2: migrated from `src/core/risk-rules.ts`).
   *
   * Key = rule id (1:1 with `RISK_RULES[].id`); three fields per rule:
   * `nature` (change nature) / `why` (why it matters) / `suggestion` (what to look at).
   *
   * Note: `category` is deliberately NOT here (gate B = B1) — it is persisted into
   * `reflections.jsonl`'s `categories`, and letting it follow the locale would mix
   * languages inside the same on-disk record.
   *
   * Wording red line (same as the `approval` group): keep medium-risk rules restrained —
   * no alarmist wording (e.g. avoid "dangerous").
   */
  riskRules: {
    'dangerous-delete': {
      nature: 'Delete files or recursive delete',
      why: 'Adds a file or directory deletion — once deleted it cannot be brought back',
      suggestion:
        'Check whether the delete path is hardcoded or a variable, and whether anything guards it first',
    },
    'destructive-write': {
      nature: 'Overwrite a file or table',
      why: 'Overwriting loses the previous content and cannot be undone without confirmation',
      suggestion:
        'Check whether the target may be overwritten as a whole (or should be appended to / edited partially)',
    },
    'db-mutation': {
      nature: 'Write or modify a database',
      why: 'Database writes can touch real data and are hard to roll back',
      suggestion:
        'Check for a WHERE clause, whether it runs inside a transaction, and whether a backup is needed',
    },
    'state-deletion': {
      nature: 'Delete or clear state',
      why: 'Clearing state can lose user data or runtime context',
      suggestion:
        'Check whether there is a recovery path and whether already-persisted data is affected',
    },
    'auth-change': {
      nature: 'Change auth or permission logic',
      why: 'Loosening auth or permission logic opens up protected capabilities',
      suggestion:
        'Check that the condition is not inverted (allow vs deny) and that the failure path still denies',
    },
    'secret-hardcode': {
      nature: 'Introduce a secret or credential',
      why: 'Hardcoded secrets end up in version control and logs; a leak forces a full rotation',
      suggestion: 'Check whether the secret should be read from an env var or a secrets manager',
    },
    'network-timeout': {
      nature: 'Change a network request or timeout',
      why: 'Timeout and retry changes alter how failures behave (too long blocks, too short misjudges)',
      suggestion: 'Check that the timeout direction and the retry count match what you expect',
    },
    'silent-catch': {
      nature: 'Swallow an exception',
      why: 'An empty catch hides the error — the failure scene disappears and debugging moves to production',
      suggestion: 'Check whether this should at least log the error or rethrow it',
    },
    'error-branch-removal': {
      nature: 'Remove an error-handling branch',
      why: 'After removing the error branch, exceptions are no longer handled (silent failure or crash)',
      suggestion: 'Check whether the handler moved elsewhere or is genuinely no longer needed',
    },
    concurrency: {
      nature: 'Change concurrency or locking',
      why: 'Concurrency and lock changes can introduce races or deadlocks, and they reproduce unreliably',
      suggestion:
        'Check that the lock covers all shared-state access and that lock order cannot invert',
    },
    'config-env': {
      nature: 'Change config or environment variables',
      why: 'Adds an env dependency; when unset it may read undefined and take an error path',
      suggestion: 'Check that the env has a default, or a readable error when it is missing',
    },
    'fs-boundary': {
      nature: 'Path joining / out-of-bounds write',
      why: 'Paths built from user or model input can reach files outside the sandbox',
      suggestion:
        'Check that the path goes through the sandbox check (resolveSafe) and is not concatenated from external input',
    },
    'dependency-change': {
      nature: 'Adjust a dependency version',
      why: 'Dependency version changes can bring breaking changes or implicit upgrades',
      suggestion:
        'Check whether the version range was widened (e.g. ^ to *) and whether the lockfile is updated too',
    },
    'test-assertion-change': {
      nature: 'Change test assertions',
      why: 'Deleting assertions lowers test protection, so regressions can slip through quietly',
      suggestion:
        'Check whether the assertion moved elsewhere, or was deleted to make the test pass',
    },
    'process-exit': {
      nature: 'Add a process exit',
      why: 'A new process exit forcibly interrupts callers (library users and parent commands)',
      suggestion:
        'Check whether to throw instead, or to use an exit code rather than calling exit directly',
    },
  },
} as const;

export type EnDict = typeof en;
