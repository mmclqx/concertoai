/**
 * `doctor --metrics` 汇总测试（v5.0 T21；v5.7 T3.2 改同源断言 + 双语护栏）。
 *
 * 走**真实 CLI 入口**（`runDoctorCommand`）而不是只测渲染纯函数：这条链路的坑一半在
 * 「有没有接上 flag」，只测 `formatMetricsSummary` 会漏掉「`--metrics` 没传也打印指标」
 * 或「传了没打印」这类接线错误。
 *
 * 边缘路径覆盖（AGENTS 测试要求）：
 * ① 第一次运行（指标文件不存在 / 开关默认 off）
 * ② 没有数据时**不许假报统计**（不打印 0%、不打印费率行）
 * ③ 损坏行（手改文件 / 写入被打断）不崩、并如实报跳过条数
 * ④ 关掉开关但历史上存过数据 → 两个事实同时说清（关是关，历史还在）
 *
 * ## v5.7 T3.2：断言同源（`t()` / `fmt()` 拼整行）+ 双语护栏
 *
 * 期望值不再抄产品文案（v5.4 候选 3 的 A 类纪律）：一律 `t().metrics.*` + `fmt()` 拼**整行**；
 * 「没有数据不许出现费率」的否定面也不抄词——从对应模板按 `{占位符}` 截出标签（`rateLabel` / `tplHead`）。
 * 双语护栏（文件末尾 describe）**真跑 `runDoctorCommand`**、断言 en 屏上整行 === `DICTS.en.metrics.*`。
 * 仍以字面量出现的只有两类，在此写明：**fixture**（tmp 路径、样本 JSONL）与**数字形态**（`0%`，不是产品文案）。
 *
 * 状态隔离（AGENTS「进程级全局状态隔离」）：`setLocale` 是模块级可变状态 ⇒
 * `beforeEach` 显式 `setLocale('zh')`（**承重点**）+ `afterEach` 复位（纵深防御）。
 * 成对变异探针：M5a 只删 `afterEach` ⇒ 仍绿（`afterEach` 非承重）；M5b 再删 `beforeEach`
 * ⇒ 上一条 en 用例把 locale 留在 en ⇒「zh 正向」用例必红。
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runDoctorCommand } from '../../src/cli/doctor';
import { DICTS, fmt, setLocale, t } from '../../src/i18n';

let tmp: string;
let log: ReturnType<typeof vi.spyOn> | undefined;

/** 当前语言的 `metrics` 字典组（断言同源：期望值不抄产品文案）。 */
const M = () => t().metrics;

/** 模板里第一个 `{占位符}` 之前的固定前缀（如费率行的起始标签）——否定面针用它，不抄产品词。 */
function tplHead(tpl: string): string {
  const i = tpl.indexOf('{');
  return i < 0 ? tpl : tpl.slice(0, i).trim();
}

/** 模板里 `{rate}` 占位符前的标签词（拒绝率 / 采纳率 / 通过率）——否定面针，不抄产品词。 */
function rateLabel(tpl: string): string {
  const i = tpl.indexOf('{rate}');
  if (i < 0) {
    throw new Error('模板里没有 {rate} 占位符');
  }
  const seg = tpl
    .slice(0, i)
    .trim()
    .split(/[｜：\s]/g)
    .filter((s) => s.length > 0);
  return seg[seg.length - 1] ?? '';
}

beforeEach(() => {
  // 承重：显式把全局 locale 钉成 zh（M5b 探针删掉这一行 ⇒「zh 正向」用例必红）
  setLocale('zh');
  tmp = mkdtempSync(path.join(os.tmpdir(), 'concertoai-doctor-metrics-'));
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  log?.mockRestore();
  rmSync(tmp, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  // 纵深防御（非承重）：不指望用例执行顺序，但有效性由 beforeEach 承担（AGENTS ⑤）
  setLocale('zh');
});

/** 余额查询 stub（避免 doctor 里其他诊断走真实网络）。 */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const okBalance = {
  is_available: true,
  balance_infos: [
    {
      currency: 'CNY',
      total_balance: '110.00',
      granted_balance: '10.00',
      topped_up_balance: '100.00',
    },
  ],
};

/** 把事件写成指标 JSONL（= 用户真实磁盘上的形态）。 */
function writeMetrics(file: string, lines: string[]): void {
  writeFileSync(file, `${lines.join('\n')}\n`, 'utf8');
}

const output = (): string => (log?.mock.calls ?? []).map((c: unknown[]) => String(c[0])).join('\n');

/** 跑一次 doctor，复用统一的注入（配置/会话目录/余额 stub 全在 tmp）。 */
async function runDoctor(extra: {
  metrics?: boolean;
  metricsFile?: string;
  metricsEnabled?: boolean;
}): Promise<number> {
  return runDoctorCommand({
    apiKey: 'k',
    configPath: path.join(tmp, 'config.json'),
    sessionDir: path.join(tmp, 'sessions'),
    fetchImpl: async () => jsonResponse(okBalance),
    ...extra,
  });
}

describe('doctor --metrics：开关与接线', () => {
  it('没传 --metrics → 一个字都不打印（默认体检不被打扰）', async () => {
    await runDoctor({});
    expect(output()).not.toContain(M().title);
  });

  it('传了 --metrics → 打印标题、开关状态与存储位置', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    expect(out).toContain(M().title);
    expect(out).toContain(M().enabled);
    expect(out).toContain(fmt(M().fileLine, { path: file }));
  });
});

describe('doctor --metrics：第一次运行（文件不存在 / 默认 off）', () => {
  it('文件不存在 + 未开启 → 说「没有数据」并给开启命令，不打印假统计', async () => {
    const file = path.join(tmp, 'missing.jsonl');
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: false });
    const out = output();
    expect(out).toContain(M().disabled);
    expect(out).toContain(M().empty);
    // 诚实红线：没有样本时绝不打印费率行（0% 会被读成「一次都没通过」）。
    // 否定面针从对应模板按 {rate} 截出标签词，不抄产品词（改模板措辞时这里自动跟随）。
    for (const tpl of [M().approvalLine, M().suggestionLine, M().checkLine]) {
      expect(out, tpl).not.toContain(rateLabel(tpl));
    }
    // `0%` 是数字形态（不是产品文案），保留字面量
    expect(out).not.toContain('0%');
  });

  it('指标为空/未开启不算环境故障：退出码仍由其他诊断决定（这里全绿 → 0）', async () => {
    const code = await runDoctor({
      metrics: true,
      metricsFile: path.join(tmp, 'missing.jsonl'),
      metricsEnabled: false,
    });
    expect(code).toBe(0);
  });
});

describe('doctor --metrics：有数据时的逐项数字', () => {
  it('审批 / 提示 / 体检 / 动词四类数字都按固定样本渲染', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    writeMetrics(file, [
      '{"ts":1,"kind":"approval","durationMs":10,"decision":"approved","level":"low"}',
      '{"ts":2,"kind":"approval","durationMs":20,"decision":"rejected","level":"medium"}',
      '{"ts":3,"kind":"approval","durationMs":30,"decision":"approved","level":"low"}',
      '{"ts":4,"kind":"suggestion","id":"repeated-edit-rejection","adopted":true}',
      '{"ts":5,"kind":"suggestion","id":"slow-approval","adopted":null}',
      '{"ts":6,"kind":"check","ok":true,"passed":5,"failed":0}',
      '{"ts":7,"kind":"verb","verb":"commit"}',
    ]);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    // 3 条审批：平均 (10+20+30)/3=20，中位 20，拒绝 1/3 → 33.3%（整行 === 模板拼出的那一行）
    expect(out).toContain(fmt(M().approvalLine, { count: 3, avg: 20, median: 20, rate: '33.3%' }));
    // 2 条提示：只有 1 条可观测（null 那条如实报「无法观测 1 条」，不当未采纳）
    expect(out).toContain(
      fmt(M().suggestionLine, { count: 2, observed: 1, rate: '100%', unobservable: 1 }),
    );
    expect(out).toContain(fmt(M().checkLine, { count: 1, rate: '100%' }));
    expect(out).toContain(fmt(M().verbLine, { list: 'commit×1' }));
  });

  it('提示全部无法观测 → 采纳率说「无法评估」，不硬算 0%', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    writeMetrics(file, [
      '{"ts":1,"kind":"suggestion","id":"run-init-in-other-terminal","adopted":null}',
    ]);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    expect(out).toContain(fmt(M().suggestionLineUnobservable, { count: 1 }));
    // 否定面针同样从模板截标签（不抄产品词）：不许出现「<费率标签> 0%」这种硬算出来的假数
    expect(out).not.toContain(`${rateLabel(M().suggestionLine)} 0%`);
  });

  it('只有动词事件 → 没有审批时就不出现审批行（不给空类目凑数）', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    writeMetrics(file, ['{"ts":1,"kind":"verb","verb":"review"}']);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    expect(out).toContain(fmt(M().verbLine, { list: 'review×1' }));
    // 否定面针 = 费率行模板的起始标签（`tplHead` 从模板截，不抄产品词）
    expect(out).not.toContain(tplHead(M().approvalLine));
  });
});

describe('doctor --metrics：损坏行与开关历史', () => {
  it('损坏行被跳过并如实报条数（手改文件 / 写入被打断）', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    writeMetrics(file, [
      '{"ts":1,"kind":"verb","verb":"fix"}',
      '{"ts":2,"kind":"verb"', // 半行
      '{"kind":"approval","durationMs":10,"decision":"approved","level":"low"}', // 缺 ts
    ]);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    expect(out).toContain(fmt(M().skipped, { count: 2 }));
    expect(out).toContain(fmt(M().verbLine, { list: 'fix×1' })); // 坏行不影响好行
  });

  it('开关关掉但有历史数据 → 两个事实都说（关是关，历史仍可复盘）', async () => {
    const file = path.join(tmp, 'metrics.jsonl');
    writeMetrics(file, [
      '{"ts":1,"kind":"approval","durationMs":100,"decision":"rejected","level":"high"}',
    ]);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: false });
    const out = output();
    expect(out).toContain(M().disabled);
    expect(out).toContain(fmt(M().approvalLine, { count: 1, avg: 100, median: 100, rate: '100%' }));
  });
});

describe('双语护栏（T3.2）：doctor --metrics 文案同源 + 真跑 en 整行', () => {
  /** 一份固定样本（与中文用例同形：3 审批 / 2 提示 / 1 体检 / 1 动词）。 */
  function writeSample(file: string): void {
    writeMetrics(file, [
      '{"ts":1,"kind":"approval","durationMs":10,"decision":"approved","level":"low"}',
      '{"ts":2,"kind":"approval","durationMs":20,"decision":"rejected","level":"medium"}',
      '{"ts":3,"kind":"approval","durationMs":30,"decision":"approved","level":"low"}',
      '{"ts":4,"kind":"suggestion","id":"repeated-edit-rejection","adopted":true}',
      '{"ts":5,"kind":"suggestion","id":"slow-approval","adopted":null}',
      '{"ts":6,"kind":"check","ok":true,"passed":5,"failed":0}',
      '{"ts":7,"kind":"verb","verb":"commit"}',
    ]);
  }

  it('★ en 正向：真跑 runDoctorCommand，屏上整行 === fmt(DICTS.en.metrics.*)', async () => {
    setLocale('en');
    const file = path.join(tmp, 'metrics.jsonl');
    writeSample(file);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    const en = DICTS.en.metrics;
    const lines = out.split('\n');
    // 逐行同源：整行（含两格缩进）=== 英文模板拼出来的那一行，不是「含英文字母」
    expect(lines).toContain(`  ${en.enabled}`);
    expect(lines).toContain(`  ${fmt(en.fileLine, { path: file })}`);
    expect(lines).toContain(
      `  ${fmt(en.approvalLine, { count: 3, avg: 20, median: 20, rate: '33.3%' })}`,
    );
    expect(lines).toContain(
      `  ${fmt(en.suggestionLine, { count: 2, observed: 1, rate: '100%', unobservable: 1 })}`,
    );
    expect(lines).toContain(`  ${fmt(en.checkLine, { count: 1, rate: '100%' })}`);
    expect(lines).toContain(`  ${fmt(en.verbLine, { list: 'commit×1' })}`);
    // 标题行：行首是英文字典标题（doctor 在指标段之前还有别的诊断行 ⇒ 不能取 lines[0]）。
    // 尾部「（近 N 条 ｜ 上限 M 条）」在 src/cli/metrics.ts 里仍是硬编码中文（T3.2 不动 src/）
    // ⇒ 只断言行首，并把这一处未走 i18n 记进执行日志的已知边界。
    expect(lines.some((l) => l.startsWith(en.title))).toBe(true);
    expect(lines.some((l) => l.startsWith(DICTS.zh.metrics.title))).toBe(false);
    // 否定面：zh 模板不许再出现（免得「中英都命中」也算绿）
    expect(out).not.toContain(
      fmt(DICTS.zh.metrics.approvalLine, { count: 3, avg: 20, median: 20, rate: '33.3%' }),
    );
  });

  it("zh 正向（承重：beforeEach 显式 setLocale('zh')）：同一样本整行 === fmt(DICTS.zh.metrics.*)", async () => {
    // ⚠️ 这里**故意不自己调 setLocale('zh')**——它靠 beforeEach 复位。
    // 成对探针：M5a（只删 afterEach）⇒ 本用例仍绿（afterEach 非承重）；
    // M5b（再删 beforeEach）⇒ 上一条 en 用例把 locale 留在 en ⇒ 本用例必红。
    const file = path.join(tmp, 'metrics.jsonl');
    writeSample(file);
    await runDoctor({ metrics: true, metricsFile: file, metricsEnabled: true });
    const out = output();
    const zh = DICTS.zh.metrics;
    const lines = out.split('\n');
    expect(lines).toContain(`  ${zh.enabled}`);
    expect(lines).toContain(`  ${fmt(zh.fileLine, { path: file })}`);
    expect(lines).toContain(
      `  ${fmt(zh.approvalLine, { count: 3, avg: 20, median: 20, rate: '33.3%' })}`,
    );
    expect(lines).toContain(`  ${fmt(zh.verbLine, { list: 'commit×1' })}`);
  });

  it('字典契约：metrics 组 zh/en 同键、逐键非空、逐键不同（豁免 noVerbs）、占位符集合一致', () => {
    const zh: Record<string, string> = DICTS.zh.metrics;
    const en: Record<string, string> = DICTS.en.metrics;
    const keys = Object.keys(zh);
    // 先钉键集合一致：少一个键在运行时就是 undefined 文案
    expect(Object.keys(en).sort()).toEqual(keys.slice().sort());
    expect(keys.length).toBeGreaterThanOrEqual(12);
    // 有意同形的键：破折号是符号不是语言（必须写明理由，不许默默放过）
    const INTENTIONALLY_SAME = ['noVerbs'];
    expect(keys.filter((k) => (zh[k] ?? '').trim() === '' || (en[k] ?? '').trim() === '')).toEqual(
      [],
    );
    expect(keys.filter((k) => !INTENTIONALLY_SAME.includes(k) && zh[k] === en[k])).toEqual([]);
    const placeholders = (s: string): string[] =>
      [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
    expect(
      keys.filter(
        (k) => placeholders(zh[k] ?? '').join(',') !== placeholders(en[k] ?? '').join(','),
      ),
    ).toEqual([]);
    // 正例自证：占位符抽取真的在工作（否则「没有不一致」恒真）
    expect(placeholders(zh.approvalLine ?? '')).toEqual(['avg', 'count', 'median', 'rate']);
  });
});
