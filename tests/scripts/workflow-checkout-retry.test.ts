/**
 * CI 候选 #9 —— 「给 checkout 加重试」的**结构护栏**（2026-12-19 用户裁决取向 ②，方案 1：内联 bash 重试）。
 *
 * ## 这条为什么必须存在
 *
 * CI run `50378530372`（`12c3814`，docs-only）的 ubuntu + windows **挂在 `actions/checkout@v4`**：
 * `unable to access 'https://github.com/mmclqx/concertoai/': Failed to connect to github.com port 443
 * after 38 / 42 / 45 ms`（`git exit 128`），后三步 setup-node / npm ci / verify **全 skipped** ⇒
 * `verify` 根本没跑。同 run 的 macOS 正常 —— 是 **GitHub runner → github.com 的偶发**，不是测试红。
 *
 * `actions/checkout@v4` **没有 retry input**（action.yml 21 个 input 无 `retry`；内部 `retry-helper`
 * 只包 `git fetch` / `ls-remote` / `lfs fetch`，**3 次 × 10–20s 硬编码**，不可配）⇒ 只能在外层加。
 * 本仓库选「内联 bash 重试 5 次、退避 10/20/30/40s、**不引第三方 action**」（用户裁决方案 1，
 * 理由：第三方 wrap action 引入供应链面、要 pin 版本、长期跟它内部行为）。
 *
 * ## 本文件钉的是什么（YAML 改歪 ⇒ 立即红）
 *
 * | 编号 | 判据 | 挡住的废实现 |
 * |---|---|---|
 * | W1 | 4 处（ci verify / ci smoke / macos-rerun / publish）**都不再 `uses: actions/checkout@`** | 改一处漏三处 / 改了个寂寞 |
 * | W2 | 每处都有**重试循环**（`for i in 1 2 3 4 5; do`）**+ 退避**（`sleep $((10 * i))`）**+ 成功 `exit 0` / 用尽 `exit 1`** | 循环没写 / 失败也 exit 0（假绿）/ 退避写死成常量 |
 * | W3 | 每处都有**浅克隆参数与官方默认对齐**（`--depth=1` / `--no-tags`）与 **`--detach FETCH_HEAD`** | 拿回整段历史（慢）；或在没 HEAD 的仓库上直接 `checkout` 炸掉 |
 * | W4 | 每处都有 **token 认证**（`x-access-token:` + `GIT_CONFIG_KEY_0=http.extraheader`）、**`safe.directory`** 与 **三道「不许弹窗」的闸**（`GIT_TERMINAL_PROMPT=0` / `unset GIT_ASKPASS` / `git -c credential.helper= fetch`） | 私有/限流下匿名 401；Windows runner 上 git 拒绝「dubious ownership」；仓库/ref 写错时 git 停下来等 Username ⇒ job 挂到 6h 超时（本机实测：无 prompt 闸时 C 案挂住 240s；只关 `GIT_TERMINAL_PROMPT` 不够 —— VS Code 的 `GIT_ASKPASS` 脚本会弹窗挂住；`GIT_CONFIG_*` 环境变量注入「置空 credential.helper」**不生效**，必须命令行 `-c`） |
 * | W5 | **不得**出现 `continue-on-error`（含 ci.yml，连注释都不许） | 与 `macos-rerun.test.ts` 的 F2 同一条纪律：不得用假绿 |
 * | W6 | `uses:` 只剩官方 `actions/setup-node@v4`（**没引第三方 action**） | 偷偷塞一个 `someorg/retry-action@v1` |
 * | W7 | 取哪个 ref：`ci.yml` / `publish.yml` 用 `${{ github.ref }}`；`macos-rerun.yml` 用 `${{ github.event.workflow_run.head_sha }}` | macos-rerun 那份拿错 ref ⇒ 检出的不是触发那次 run 的提交 |
 * | W8 | 循环**次数对**：`ci.yml` 2 处、`macos-rerun.yml` 1 处、`publish.yml` 1 处 | 加了一处新 job 忘了配重试（或删了一处没发现） |
 * | W9 | **重试预算固定**：`for i in 1 2 3 4 5`（5 次）+ `if [ "$i" -lt 5 ]`（最后一次不睡）+ `sleep $((10 * i))`（步长 10）⇒ 总等待 **100s**（1+2+3+4 倍）；写成 `-le 5` 会多睡 i=5 的 50s ⇒ **150s**（1+2+3+4+5 倍） | 后人把基数 / 次数调大却不动预算（job 超时是硬上限）；或把 `-lt` 误写成 `-le` 白等 50s |
 *
 * ## 判据是**纯函数** `checkCheckoutRetry()` + 否定面探针
 *
 * 「差集为空」「计数为 0」这类判据的失效模式是**尺子坏了也报 0**，所以本文件对每个判据都
 * 用**临时改坏的真文本**跑一次，断言它真的红（见「判据阶梯自证」describe）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const WF_DIR = path.join(REPO, '.github', 'workflows');

const CI = 'ci.yml';
const MACOS = 'macos-rerun.yml';
const PUBLISH = 'publish.yml';

/** 剥掉 YAML 整行注释（行首 `#`）—— 判据只看**执行文本**，理由文字不算违规。 */
function stripYamlComments(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((l) => !l.trimStart().startsWith('#'))
    .join('\n');
}

/** 允许出现在 `uses:` 里的 action：本仓库只用官方 `setup-node`（checkout 已换内联 bash 重试）。 */
const ALLOWED_USES = new Set(['actions/setup-node@v4']);

/** 重试协议（与 4 处 YAML 里那段 bash 逐字对应）。 */
const RETRY_LOOP = 'for i in 1 2 3 4 5; do';
const RETRY_BACKOFF = 'sleep $((10 * i))';

/**
 * W9 重试预算的**三个人工约定**（不是从 job 超时预算反推出来的）。
 *
 * ⚠️ 人工约定要写明：改其中任何一个（或改 workflow 里那段 bash 的循环次数 / 基数 /
 * 守卫条件）都必须**同时重算** `TOTAL_BACKOFF_S`，并核对三份 workflow 的
 * `timeout-minutes` 仍有余量。实测余量：`ci.yml` 的 verify / smoke 与 `publish.yml`
 * 都没写 `timeout-minutes` ⇒ GitHub 默认 360 分钟（21600s）；只有 `macos-rerun.yml`
 * 是 `timeout-minutes: 60`（3600s）。100s 占 60 分钟的 2.78% —— 现在不是紧约束，
 * 这条约定防的是**后人把基数调到 100ms 量级 / 次数加大**后无意突破预算。
 *
 * 为什么是 100s 而不是别的数：`10 × (1+2+3+4)` = 100 = 4 次 sleep（i=1..4），
 * 最后一次（i=5）由 `if [ "$i" -lt 5 ]` 守卫**不睡**。若后人把 `-lt` 误写成 `-le`，
 * 会多睡 i=5 的 `10 × 5 = 50s` ⇒ 总等待 **150s**（1+2+3+4+5 倍），不是 100s。
 */
const MAX_CHECKOUT_ATTEMPTS = 5;
const BACKOFF_STEP_S = 10;
const TOTAL_BACKOFF_S = 100;

/**
 * 从 workflow 文本里解出重试预算（次数 / 守卫算子 / 守卫阈值 / 步长 / 总等待秒数）。
 *
 * 解不出（循环 / 守卫 / 步长的写法变了）返回 `null` —— 调用方必须断言非 `null`，
 * 否则「解不出就跳过」会让 W9 恒绿（尺子坏了也报合格）。
 */
function parseBackoffBudget(rawText: string): {
  attempts: number;
  guardOp: string;
  guardThreshold: number;
  step: number;
  total: number;
} | null {
  const text = stripYamlComments(rawText);
  const loop = text.match(/for i in ([\d ]+); do/);
  const guard = text.match(/if \[ "\$i" -(lt|le) (\d+) \]; then sleep \$\(\((\d+) \* i\)\); fi/);
  if (loop === null || guard === null) {
    return null;
  }
  const attempts = (loop[1] ?? '').trim().split(/\s+/).map(Number);
  const guardOp = guard[1] ?? '';
  const guardThreshold = Number(guard[2]);
  const step = Number(guard[3]);
  const slept = attempts.filter((i) =>
    guardOp === 'lt' ? i < guardThreshold : i <= guardThreshold,
  );
  const total = slept.reduce((sum, i) => sum + step * i, 0);
  return { attempts: attempts.length, guardOp, guardThreshold, step, total };
}

/**
 * 纯函数：对一份 workflow 文本跑全部判据，返回违规 code 列表（空 = 合格）。
 * 抽成纯函数是为了能用**改坏的真文本**做否定面探针（不碰磁盘）。
 */
function checkCheckoutRetry(rawText: string, refExpr: string): string[] {
  const text = stripYamlComments(rawText);
  const v: string[] = [];

  // W1：不得再有官方 checkout（否则重试根本没接线）
  if (/uses:\s*actions\/checkout@/.test(text)) v.push('actions-checkout-remains');

  // W2：重试循环 + 退避 + exit 0 / exit 1
  if (!text.includes(RETRY_LOOP)) v.push('missing-retry-loop');
  if (!text.includes(RETRY_BACKOFF)) v.push('missing-backoff');
  if (!/^\s*exit 0\s*$/m.test(text)) v.push('missing-exit-0');
  if (!/^\s*exit 1\s*$/m.test(text)) v.push('missing-exit-1');

  // W3：浅克隆参数对齐官方默认 + detached checkout
  if (!text.includes('--depth=1')) v.push('missing-depth-1');
  if (!text.includes('--no-tags')) v.push('missing-no-tags');
  if (!text.includes('git checkout -q --detach FETCH_HEAD')) v.push('missing-detach-checkout');

  // W4：认证与 safe.directory
  if (!text.includes('x-access-token:')) v.push('missing-token-auth');
  if (!text.includes('GIT_CONFIG_KEY_0=http.extraheader')) v.push('missing-extraheader');
  if (!text.includes('safe.directory')) v.push('missing-safe-directory');

  // W4b：关闭凭据提示 —— 否则仓库/ref 写错时 git 会等 Username，job 挂到 6h 超时（本机实测 C 案挂住）
  if (!text.includes('export GIT_TERMINAL_PROMPT=0')) v.push('missing-terminal-prompt-guard');
  // W4c：外部 askpass（本机实测：VS Code 的 GIT_ASKPASS=askpass.sh 会弹窗挂住 15s+）
  if (!text.includes('unset GIT_ASKPASS')) v.push('missing-askpass-guard');
  // W4d：清掉系统级 credential.helper（本机 system gitconfig = manager ⇒ GCM 弹窗挂住；
  //      GIT_CONFIG_* 环境变量注入「置空」不生效，必须命令行 -c）
  if (!text.includes('git -c credential.helper= fetch')) v.push('missing-credential-helper-reset');

  // W5：不得用 continue-on-error 假绿
  if (text.includes('continue-on-error')) v.push('continue-on-error');

  // W6：没引第三方 action
  const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)\s*$/gm)].map((m) => m[1] ?? '');
  for (const u of uses) {
    if (!ALLOWED_USES.has(u)) v.push(`third-party-action:${u}`);
  }

  // W7：取哪个 ref（用正则，规避 biome 的 noTemplateCurlyInString 与 useTemplate 两条规则打架）
  const escaped = refExpr.replace(/\./g, '\\.');
  if (!new RegExp(`CHECKOUT_REF: \\$\\{\\{ ${escaped} \\}\\}`).test(text))
    v.push('missing-ref-expr');

  return v;
}

/** 每份 workflow 的期望：取哪个 ref、应有几处重试循环。 */
const EXPECTED: Array<{ file: string; refExpr: string; loops: number }> = [
  { file: CI, refExpr: 'github.ref', loops: 2 },
  { file: MACOS, refExpr: 'github.event.workflow_run.head_sha', loops: 1 },
  { file: PUBLISH, refExpr: 'github.ref', loops: 1 },
];

const readWf = (f: string) => readFileSync(path.join(WF_DIR, f), 'utf8');

/** 数重试循环出现次数（判据 W8）。 */
function countLoops(rawText: string): number {
  return stripYamlComments(rawText).split(RETRY_LOOP).length - 1;
}

describe('W 内联 checkout 重试：4 处 workflow 的结构护栏（CI 候选 #9）', () => {
  for (const { file, refExpr, loops } of EXPECTED) {
    it(`W1–W7 ${file}：不再用 actions/checkout@、有重试循环 + 退避 + 认证 + safe.directory + ref 正确`, () => {
      const v = checkCheckoutRetry(readWf(file), refExpr);
      expect(v, `${file} 违规项`).toEqual([]);
    });

    it(`W8 ${file}：重试循环恰好 ${loops} 处`, () => {
      expect(countLoops(readWf(file))).toBe(loops);
    });
  }

  it('W0 探针通电：剥注释不是「反正没有」——ci.yml 原文注释里确实提到 actions/checkout，剥完才清', () => {
    const raw = readWf(CI);
    expect(raw).toContain('actions/checkout@v4'); // 注释里的解释文字
    expect(stripYamlComments(raw)).not.toContain('actions/checkout'); // 执行文本里不许再有
  });

  it('W6 没引第三方 action：4 份 workflow 的 uses 全是 actions/setup-node@v4', () => {
    for (const { file } of EXPECTED) {
      const uses = [
        ...stripYamlComments(readWf(file)).matchAll(/^\s*-?\s*uses:\s*(\S+)\s*$/gm),
      ].map((m) => m[1]);
      expect(uses.length, `${file} 应至少有一处 setup-node`).toBeGreaterThan(0);
      for (const u of uses) {
        expect(u, `${file} 里的 uses`).toBe('actions/setup-node@v4');
      }
    }
  });

  it('W7 macos-rerun 取的是 head_sha（不是 github.ref）；ci / publish 取 github.ref', () => {
    const mac = stripYamlComments(readWf(MACOS));
    expect(mac).toContain('CHECKOUT_REF: $' + '{{ github.event.workflow_run.head_sha }}');
    expect(mac).not.toContain('CHECKOUT_REF: $' + '{{ github.ref }}');
    for (const f of [CI, PUBLISH]) {
      expect(stripYamlComments(readWf(f))).toContain('CHECKOUT_REF: $' + '{{ github.ref }}');
    }
  });

  it('W2b 退避递增 10/20/30/40s + W9 重试预算固定在 5 次 / 100s（`-lt 5` 排最后一次；写成 `-le 5` 会变 150s）', () => {
    for (const { file } of EXPECTED) {
      const text = stripYamlComments(readWf(file));
      expect(text, file).toContain('if [ "$i" -lt 5 ]; then sleep $((10 * i)); fi');
      expect(text, file).toContain('for i in 1 2 3 4 5; do');

      // W9：把预算从文本里**解出来算**（不是只比字符串），再与三个人工约定对照
      const b = parseBackoffBudget(text);
      expect(b, `${file} 解不出重试预算（循环 / 守卫 / 步长写法变了？）`).not.toBeNull();
      expect(b?.attempts, `${file} 重试次数`).toBe(MAX_CHECKOUT_ATTEMPTS);
      expect(
        b?.guardThreshold,
        `${file} 守卫阈值必须等于尝试次数（-lt N 才表示「最后一次不睡」，改成别的会动总预算）`,
      ).toBe(MAX_CHECKOUT_ATTEMPTS);
      expect(b?.guardOp, `${file} 守卫算子（必须 -lt，-le 会多睡最后一次）`).toBe('lt');
      expect(b?.step, `${file} 退避步长（秒）`).toBe(BACKOFF_STEP_S);
      expect(b?.total, `${file} 总等待秒数（1+2+3+4 倍）`).toBe(TOTAL_BACKOFF_S);
      // 人工约定自洽：1+2+3+4 倍（若改成 -le 5 是 1+2+3+4+5 倍 = 150s）
      expect(TOTAL_BACKOFF_S, '人工约定自洽：10 × (1+2+3+4) = 100').toBe(
        BACKOFF_STEP_S * (1 + 2 + 3 + 4),
      );
    }
  });
});

describe('W 判据阶梯自证（改坏 ⇒ 必红；防止尺子恒绿）', () => {
  const raw = readWf(CI);

  it('真文本本身判为合格（基线）', () => {
    expect(checkCheckoutRetry(raw, 'github.ref')).toEqual([]);
  });

  it('否定面 ①：把重试循环删掉 ⇒ missing-retry-loop', () => {
    const broken = raw.replace(/for i in 1 2 3 4 5; do/g, 'for i in 1; do');
    expect(checkCheckoutRetry(broken, 'github.ref')).toContain('missing-retry-loop');
  });

  it('否定面 ②：退避改成常量 0 ⇒ missing-backoff；守卫 `-lt 5` → `-le 5` ⇒ 总等待 150s（W9 的否定面）', () => {
    const broken = raw.replace(/sleep \$\(\(10 \* i\)\)/g, 'sleep 0');
    expect(checkCheckoutRetry(broken, 'github.ref')).toContain('missing-backoff');

    // W9 否定面：`-lt 5` → `-le 5` ⇒ 多睡 i=5 的 10×5 = 50s ⇒ 总等待 150s（1+2+3+4+5 倍），不是 100s
    const le = raw.replace(/if \[ "\$i" -lt 5 \]/g, 'if [ "$i" -le 5 ]');
    expect(le, '注入没生效（探针空转）').not.toBe(raw);
    const lb = parseBackoffBudget(le);
    expect(lb, '`-le 5` 也应能解出预算（否则这条否定面是空转）').not.toBeNull();
    expect(lb?.guardOp).toBe('le');
    expect(lb?.total, '`-le 5` 的总等待 = 1+2+3+4+5 倍 = 150s').toBe(150);
    expect(lb?.total).not.toBe(TOTAL_BACKOFF_S);
  });

  it('否定面 ③：把 actions/checkout@v4 加回来（执行文本层面）⇒ actions-checkout-remains', () => {
    const broken = raw.replace(
      '      - uses: actions/setup-node@v4',
      '      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4',
    );
    expect(checkCheckoutRetry(broken, 'github.ref')).toContain('actions-checkout-remains');
  });

  it('否定面 ④：三份 workflow **各自**注入一次 continue-on-error ⇒ 各自都判 continue-on-error（三份独立守住，不靠一份代劳）', () => {
    const ANCHOR = '        shell: bash';
    for (const { file, refExpr } of EXPECTED) {
      const text = readWf(file);
      // 正例自证：锚点必须在，否则 replace 不命中 = 探针空转 ⇒ 红的原因是 fixture 造错（假牙）
      expect(text, `${file} 缺注入锚点「${ANCHOR}」`).toContain(ANCHOR);
      const broken = text.replace(ANCHOR, `${ANCHOR}\n        continue-on-error: true`);
      expect(broken, `${file} 注入没生效（探针空转）`).not.toBe(text);
      // 不该红必不红：原文基线仍合格
      expect(checkCheckoutRetry(text, refExpr), `${file} 原文基线`).toEqual([]);
      expect(
        checkCheckoutRetry(broken, refExpr),
        `${file} 注入 continue-on-error 后必须判红`,
      ).toContain('continue-on-error');
    }
  });

  it('否定面 ⑤：塞第三方 action ⇒ third-party-action:<name>', () => {
    const broken = raw.replace(
      '      - uses: actions/setup-node@v4',
      '      - uses: someorg/retry-action@v1\n      - uses: actions/setup-node@v4',
    );
    expect(
      checkCheckoutRetry(broken, 'github.ref').some((x) =>
        x.startsWith('third-party-action:someorg/'),
      ),
    ).toBe(true);
  });

  it('否定面 ⑥：去掉 token 认证 / safe.directory / --depth=1 / 关凭据提示 ⇒ 各自命名地红', () => {
    const noAuth = raw.replace(/x-access-token:/g, 'nope:');
    expect(checkCheckoutRetry(noAuth, 'github.ref')).toContain('missing-token-auth');
    const noSafe = raw.replace(/safe\.directory/g, 'safe-nope');
    expect(checkCheckoutRetry(noSafe, 'github.ref')).toContain('missing-safe-directory');
    const noDepth = raw.replace(/--depth=1/g, '--depth=0');
    expect(checkCheckoutRetry(noDepth, 'github.ref')).toContain('missing-depth-1');
    const noPromptGuard = raw.replace(/export GIT_TERMINAL_PROMPT=0/g, 'true');
    expect(checkCheckoutRetry(noPromptGuard, 'github.ref')).toContain(
      'missing-terminal-prompt-guard',
    );
    const noAskpassGuard = raw.replace(/unset GIT_ASKPASS/g, 'true');
    expect(checkCheckoutRetry(noAskpassGuard, 'github.ref')).toContain('missing-askpass-guard');
    const noHelperReset = raw.replace(/git -c credential\.helper= fetch/g, 'git fetch');
    expect(checkCheckoutRetry(noHelperReset, 'github.ref')).toContain(
      'missing-credential-helper-reset',
    );
  });

  it('否定面 ⑦：ref 表达式不对（macos 用成 github.ref）⇒ missing-ref-expr', () => {
    const mac = readWf(MACOS).replace(
      'CHECKOUT_REF: $' + '{{ github.event.workflow_run.head_sha }}',
      'CHECKOUT_REF: $' + '{{ github.ref }}',
    );
    expect(checkCheckoutRetry(mac, 'github.event.workflow_run.head_sha')).toContain(
      'missing-ref-expr',
    );
  });

  it('否定面 ⑧：成功分支写成 exit 2（两处都改）⇒ missing-exit-0', () => {
    const broken = raw.replace(/^\s*exit 0\s*$/gm, '        exit 2');
    expect(checkCheckoutRetry(broken, 'github.ref')).toContain('missing-exit-0');
  });
});
