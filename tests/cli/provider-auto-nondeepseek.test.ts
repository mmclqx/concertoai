/**
 * v5.6 候选 5：非 deepseek provider 收到 `auto` ⇒ 启动期可读报错。
 *
 * ## 缺陷（实测，不是推断）
 *
 * `resolveRuntimeProvider` 只在 `provider === 'deepseek'` 时展开 `auto`
 * （K14 纪律「非 deepseek 不做模型表校验」），于是 ollama / openai 下 `auto`
 * **原样透传** ⇒ 字面量 `auto` 被当成模型 id 发给服务端（400，用户看不懂）；
 * 屏上只看到 ②b 兜出来的「成本不可用」——两处症状都不指向真因。
 *
 * ## 第二处（本轮读码发现，同属「auto 被当模型 id」）
 *
 * chat 启动链的 `maybeSwitchModel` 不看 provider 就调 `normalizeModelValue`
 * ⇒ 把 `auto` 展成 deepseek 起始档 ⇒ `chat --provider ollama -m auto`
 * 会把 `deepseek-v4-flash` 发给 ollama（同样错，且还打一句「使用 DeepSeek V4 Flash」）。
 *
 * ## 用户裁决：取向 ①
 *
 * 启动期可读报错 + 说清**三问**（错在哪 / 正确的东西长什么样 / 下一步敲什么）；
 * 合法模型名（`llama3` / `gpt-4o-mini`）**仍不拦**（K14 原意保住）。
 *
 * ## 断言怎么不空转
 *
 * - 文案用 `fmt(t().modelCmd.autoNotSupportedByProvider, …)` 与产品同源；
 * - 另加**语义断言**（含 provider 名 / 该 provider 的默认模型 id / 可敲的命令），
 *   否则模板自己写错了，同源断言照样绿（同族：K18 的「断言产品自己」）；
 * - 否定面三条：合法模型名不被拦 / 无模型时给 provider 默认 / deepseek + auto 仍展开。
 *
 * 配变异探针验证有牙（删拦截 / 非 deepseek 又展开 / 去掉 index.ts 传 provider）。
 */

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPENAI_DEFAULT_MODEL, resolveRuntimeProvider } from '../../src/cli/provider-runtime';
import { maybeSwitchModel } from '../../src/core/model-switcher';
import { fmt, t } from '../../src/i18n';
import { getDefaultModel } from '../../src/model/models';
import { type ConcertoAIConfig, DEFAULT_OLLAMA_MODEL } from '../../src/store/config';

function configOf(patch: Record<string, unknown>): ConcertoAIConfig {
  return { schemaVersion: 2, ...patch } as unknown as ConcertoAIConfig;
}

/**
 * 期望它 exit 1：把 process.exit 换成抛错（否则真退出会把 worker 打死），
 * 收齐 console.error 的文案再断言。
 */
async function expectExit(run: () => Promise<unknown>): Promise<string> {
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new Error(`EXIT:${code}`);
  }) as never);
  let thrown: unknown;
  try {
    await run();
  } catch (error) {
    thrown = error;
  }
  const message = errSpy.mock.calls.map((c) => String(c[0])).join('\n');
  errSpy.mockRestore();
  exitSpy.mockRestore();

  // 不 exit 的话 thrown 是 undefined ⇒ 这条断言直接红（fail-closed，别靠后面的 toContain）
  expect(thrown, '非 deepseek + auto 应当 process.exit(1)，而不是正常返回').toBeInstanceOf(Error);
  expect((thrown as Error).message).toBe('EXIT:1');
  return message;
}

/** 期望它**不** exit：同样把 process.exit 换成抛错，但它一旦被调就红。 */
async function expectNoExit<T>(run: () => Promise<T>): Promise<T> {
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new Error(`EXIT:${code}`);
  }) as never);
  try {
    return await run();
  } finally {
    errSpy.mockRestore();
    exitSpy.mockRestore();
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('拦截：非 deepseek + auto ⇒ 可读报错 + exit 1（三问都在）', () => {
  /** 三个 provider 同一套判据：文案含三问、不含「未知模型」（责任方不同）。 */
  function assertThreeQuestions(message: string, provider: string, defaultModel: string): void {
    // ① 与产品同源：渲染出来的就是产品模板（模板改了，这里跟着改）
    const rendered = fmt(t().modelCmd.autoNotSupportedByProvider, { provider, defaultModel });
    expect(message).toContain(rendered);
    // ② 语义三问（防「同源断言」被一句写错的模板一起绿）
    expect(message).toContain('auto');
    expect(message).toContain('DeepSeek');
    expect(message).toContain(provider);
    expect(message).toContain(defaultModel);
    // ③ 下一步是可敲的命令（真 CLI 验证过这两种形态存在）
    expect(message).toContain('concertoai --provider');
    expect(message).toContain('concertoai provider switch deepseek');
    // ④ 责任方要对：这不是「用户把模型名写错了」
    expect(message).not.toContain('未知模型');
    expect(message).not.toContain('at async');
  }

  it('ollama（走 config.defaultProvider）+ auto ⇒ 报错含 ollama 默认模型', async () => {
    const message = await expectExit(() =>
      resolveRuntimeProvider(configOf({ defaultProvider: 'ollama' }), { model: 'auto' }),
    );
    assertThreeQuestions(message, 'ollama', DEFAULT_OLLAMA_MODEL);
  });

  it('openai（走 --provider 选项）+ auto ⇒ 报错含 gpt-4o-mini', async () => {
    const message = await expectExit(() =>
      resolveRuntimeProvider(configOf({}), { provider: 'openai', model: 'auto' }),
    );
    assertThreeQuestions(message, 'openai', OPENAI_DEFAULT_MODEL);
  });

  it('自定义端点（走 --provider 选项）+ auto ⇒ 报错含该端点默认模型（与 resolve 同口径）', async () => {
    const message = await expectExit(() =>
      resolveRuntimeProvider(configOf({}), { provider: 'acme-proxy', model: 'auto' }),
    );
    assertThreeQuestions(message, 'acme-proxy', getDefaultModel().id);
  });

  it('auto 大小写/空白变体也要拦（isAutoModel 的口径，不是字符串等于）', async () => {
    const message = await expectExit(() =>
      resolveRuntimeProvider(configOf({}), { provider: 'ollama', model: '  AUTO ' }),
    );
    expect(message).toContain('ollama');
  });

  it('从 config 的 providers.ollama.model=auto 也要拦（不只 CLI -m）', async () => {
    const message = await expectExit(() =>
      resolveRuntimeProvider(
        configOf({
          defaultProvider: 'ollama',
          providers: { ollama: { model: 'auto' } },
        }),
      ),
    );
    expect(message).toContain(DEFAULT_OLLAMA_MODEL);
  });
});

describe('否定面：合法模型名不被拦（K14 原意保住）', () => {
  it('ollama + llama3 ⇒ 原样透传，不 exit', async () => {
    const runtime = await expectNoExit(() =>
      resolveRuntimeProvider(configOf({ defaultProvider: 'ollama' }), { model: 'llama3' }),
    );
    expect(runtime.provider).toBe('ollama');
    expect(runtime.model).toBe('llama3');
  });

  it('openai + gpt-4o-mini ⇒ 原样透传，不 exit', async () => {
    const runtime = await expectNoExit(() =>
      resolveRuntimeProvider(configOf({}), { provider: 'openai', model: 'gpt-4o-mini' }),
    );
    expect(runtime.provider).toBe('openai');
    expect(runtime.model).toBe('gpt-4o-mini');
  });

  it('不传模型 ⇒ 按 provider 默认（ollama / openai 各一条）', async () => {
    const ollama = await expectNoExit(() =>
      resolveRuntimeProvider(configOf({ defaultProvider: 'ollama' })),
    );
    expect(ollama.model).toBe(DEFAULT_OLLAMA_MODEL);

    const openai = await expectNoExit(() =>
      resolveRuntimeProvider(configOf({}), { provider: 'openai' }),
    );
    expect(openai.model).toBe(OPENAI_DEFAULT_MODEL);
  });

  it('deepseek + auto ⇒ 仍展开成起始档（这条是旧行为，不许被本次改动弄坏）', async () => {
    const runtime = await expectNoExit(() =>
      resolveRuntimeProvider(configOf({}), { model: 'auto' }),
    );
    expect(runtime.provider).toBe('deepseek');
    expect(runtime.model).toBe(getDefaultModel().id);
    expect(runtime.model).not.toBe('auto');
  });
});

/** 周一 20:00 = 工作日非高峰（与既有用例同口径）；周一 10:00 = 高峰。 */
const OFF_PEAK = new Date(2026, 7, 3, 20, 0);
const PEAK = new Date(2026, 7, 3, 10, 0);

describe('chat 启动链：maybeSwitchModel 非 deepseek 不展开 auto', () => {
  function capture() {
    const logs: string[] = [];
    return { logs, log: (m: string) => logs.push(m) };
  }

  it('config.defaultProvider=ollama + auto ⇒ 原样返回 auto 且不打印 auto 提示', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ defaultProvider: 'ollama', defaultModel: 'auto' }),
      now: OFF_PEAK,
      log,
    });
    // 不展开：由下游唯一解析点给出可读报错（本文件上一组用例钉住）
    expect(r.model).toBe('auto');
    expect(logs.join('\n')).not.toContain('不会自动升级');
  });

  it('CLI --provider ollama（选项优先级）+ auto ⇒ 同样不展开、不打印', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      provider: 'ollama',
      config: configOf({ peakTimeStrategy: 'ignore' }),
      now: PEAK,
      log,
    });
    expect(r.model).toBe('auto');
    expect(logs.join('\n')).not.toContain('不会自动升级');
    // 也不许说「保持主模型 auto」——那是不存在的模型名
    expect(logs.join('\n')).not.toMatch(/主模型\s*a?uto/);
  });

  it('源码护栏：index.ts 的 chat 装配把 --provider 传给 resolveStartupModel（否则这一层看不到 provider）', () => {
    // ⚠️ 这是「形状」护栏（同 provider-runtime-auto.test.ts 的源码护栏一脉）。
    // 它只能防「有人顺手把参数删了」，**不能**证明可达性——可达性（真 TTY 屏上
    // 看到那句报错）由 .tmp-20261214-c5-pty.mjs --label=base 的真读数 + m3 变异证明。
    // 正则容忍 biome 的换行格式化，避免「只是换行就被判红」的假红。
    const src = readFileSync(path.resolve('src/cli/index.ts'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/[^\n]*/g, '$1');
    expect(src).toMatch(
      /resolveStartupModel\(\s*options\.model\s*,\s*program\.opts\(\)\.provider\s*,?\s*\)/,
    );
  });

  it('否定面：deepseek + auto ⇒ 仍先展开再决策（层 2 的既有承诺不许丢）', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ defaultProvider: 'deepseek' }),
      now: OFF_PEAK,
      log,
    });
    expect(r.model).toBe(getDefaultModel().id);
    expect(logs.join('\n')).toContain('不会自动升级');
  });
});

describe('进程级 e2e：真 CLI 子进程（provider=ollama --model auto）', () => {
  const PROJECT_ROOT = process.cwd();
  const TSX_ENTRY = path.join(PROJECT_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const CLI_ENTRY = path.join(PROJECT_ROOT, 'src', 'cli', 'index.ts');

  let tmpHome: string;

  beforeEach(() => {
    tmpHome = mkdtempSync(path.join(os.tmpdir(), 'ccai-nonds-auto-'));
  });

  afterEach(() => {
    rmSync(tmpHome, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  });

  function runCli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      // 隔离：home 指临时目录（不泄到真 ~/.concertoai）；locale 显式钉死（AGENTS 条款）
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        DEEPSEEK_API_KEY: 'sk-probe-not-real',
        LUMEN_LOCALE: 'zh',
        HOME: tmpHome,
        USERPROFILE: tmpHome,
      };
      delete env.LUMEN_MODEL;
      delete env.LUMEN_SESSION_DIR;
      const child = spawn(process.execPath, [TSX_ENTRY, CLI_ENTRY, ...args], {
        cwd: PROJECT_ROOT,
        shell: false,
        windowsHide: true,
        env,
      });
      let stdout = '';
      let stderr = '';
      child.stdout?.on('data', (d) => {
        stdout += String(d);
      });
      child.stderr?.on('data', (d) => {
        stderr += String(d);
      });
      child.on('error', reject);
      child.on('close', (code) => {
        resolve({ code: code ?? -1, stdout, stderr });
      });
    });
  }

  it('★ 真进程：--provider ollama run … -m auto ⇒ exit 1 且屏上是「auto 仅 DeepSeek 可用」', async () => {
    const { code, stdout, stderr } = await runCli([
      '--provider',
      'ollama',
      'run',
      'hi',
      '-m',
      'auto',
    ]);

    // 退出码是必要不充分（不能只断言它——「堆栈也会给 exit 1」）
    expect(code).toBe(1);

    const all = `${stdout}\n${stderr}`;
    // 三问：说清 auto 仅 DeepSeek 可用 + 该 provider 默认模型 + 下一步命令
    expect(all).toContain('auto');
    expect(all).toContain('DeepSeek');
    expect(all).toContain('ollama');
    expect(all).toContain(DEFAULT_OLLAMA_MODEL);
    expect(all).toContain('concertoai --provider ollama chat -m');

    // 不是崩溃（无 Node 堆栈 / 无 unhandledRejection）
    expect(all).not.toContain('unhandledRejection');
    expect(all).not.toContain('at async');
    // 不是那句误导性的「成本不可用」（那是 ②b 的兜底，不是本缺陷的答案）
    expect(all).not.toContain('成本不可用');
  }, 120_000);
});
