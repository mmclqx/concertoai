#!/usr/bin/env node
/**
 * 文档死链检查（v5.6 候选 11）—— **只读**，零写盘。
 *
 * 判据本体与唯一口径在 `scripts/lib/doc-links.mjs`；本文件只是入口（参数解析 + 退出码 + 输出），
 * 不重复实现任何解析逻辑（同候选 7 的取向：判据失败要可归因，**不能出现第二个真相源**）。
 *
 * ## 用法
 *
 * ```bash
 * node scripts/check-doc-links.mjs                  # 只判活文档（19 个），带 D3 下限
 * node scripts/check-doc-links.mjs --scope=all      # 全仓兜底扫描（会让「177 条」这个登记读数可复现）
 * node scripts/check-doc-links.mjs --root <dir> --scope=all --json   # fixture 用
 * ```
 *
 * ## 退出码（每一档都要能被调用方区分，不许合并成 1）
 *
 * - `0` 检查完毕且无死链
 * - `1` 有死链（逐条打印 `DEAD <file>:<line> -> <target>`）
 * - `2` 读数无效 / fail-closed（清单为空、清单文件读不到）—— **不许**当成「0 死链」
 * - `3` `local` 低于下限（作用域疑似半失效，如正则坏掉导致 `local=0 ⇒ dead=0` 假绿）
 *
 * ## 为什么 `--scope=all` 不判红（它是诊断，不是闸门）
 *
 * 全仓 177 条死链里 176 条在历史文档（测试报告 / 审查记录 / 归档计划），修它等于改历史。
 * `all` 的唯一用途是**让登记读数可复现**，故它默认不设下限、也不在 `npm run verify` 里跑。
 */

import {
  DEFAULT_LIVE_DOCS,
  MIN_LOCAL_LIVE_DOCS,
  checkDocLinks,
  listMarkdownFiles,
} from './lib/doc-links.mjs';

function parseArgs(argv) {
  const opts = { scope: 'live', root: process.cwd(), json: false, minLocal: null };
  for (const arg of argv) {
    if (arg === '--json') {
      opts.json = true;
      continue;
    }
    if (arg.startsWith('--scope=')) {
      opts.scope = arg.slice('--scope='.length);
      continue;
    }
    if (arg.startsWith('--root=')) {
      opts.root = arg.slice('--root='.length);
      continue;
    }
    if (arg.startsWith('--min-local=')) {
      const n = Number(arg.slice('--min-local='.length));
      if (!Number.isFinite(n) || n < 0) {
        console.error(`doc-links: --min-local 需要一个非负数字，收到 ${arg}`);
        process.exit(2);
      }
      opts.minLocal = Math.floor(n);
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      console.log('用法: node scripts/check-doc-links.mjs [--scope=live|all] [--root <dir>] [--min-local <n>] [--json]');
      process.exit(0);
    }
    console.error(`doc-links: 未知参数 ${arg}`);
    process.exit(2);
  }
  if (opts.scope !== 'live' && opts.scope !== 'all') {
    console.error(`doc-links: --scope 只支持 live / all，收到 ${opts.scope}`);
    process.exit(2);
  }
  if (opts.minLocal === null) {
    // live 才设下限：all 是诊断口径（含历史文档），给它下限只会制造噪音。
    opts.minLocal = opts.scope === 'live' ? MIN_LOCAL_LIVE_DOCS : 0;
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const docs = opts.scope === 'live' ? DEFAULT_LIVE_DOCS : listMarkdownFiles(opts.root);
const result = checkDocLinks({ root: opts.root, docs });
const totals = result.totals;

const emitJson = (payload, code) => {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(code);
};

// ── 档 1：读数无效（作用域空集 / 清单文件缺失）────────────────────────────
if (result.kind !== 'checked') {
  if (opts.json) {
    emitJson(
      { ok: false, code: 'INVALID', scope: opts.scope, reason: result.reason, missing: result.missing, totals },
      2,
    );
  }
  console.error(`doc-links: 读数无效 —— ${result.reason}`);
  console.error(
    `doc-links: scope=${opts.scope} files=${totals.docs} local=${totals.local} dead=${totals.dead}（**这不是通过**）`,
  );
  process.exit(2);
}

// ── 档 2：死链 ────────────────────────────────────────────────────────
if (result.dead.length > 0) {
  if (opts.json) {
    emitJson(
      { ok: false, code: 'DEAD_LINKS', scope: opts.scope, totals, dead: result.dead },
      1,
    );
  }
  console.error(`doc-links: scope=${opts.scope} files=${totals.docs} local=${totals.local} dead=${totals.dead}`);
  for (const d of result.dead) {
    console.error(`  DEAD ${d.rel}:${d.line} -> ${d.target}`);
    console.error(`       解析为 ${d.resolved}（不存在）`);
  }
  console.error('doc-links: 修法——把 target 改成相对**本文件所在目录**的路径（多数情况是少/多退了一级 `../`）');
  process.exit(1);
}

// ── 档 3：local 低于下限（作用域疑似半失效）──────────────────────────────
if (totals.local < opts.minLocal) {
  const why =
    `local=${totals.local}，下限 ${opts.minLocal}。` +
    '若正常删了文档导致 local 下降，请同步调 D3 下限（scripts/lib/doc-links.mjs 的 MIN_LOCAL_LIVE_DOCS）；' +
    '若不是，说明链接正则或清单半失效——此时 dead 恒为 0，是**假绿**。';
  if (opts.json) {
    emitJson({ ok: false, code: 'BELOW_MIN_LOCAL', scope: opts.scope, totals, minLocal: opts.minLocal, reason: why }, 3);
  }
  console.error(`doc-links: 读数可疑 —— ${why}`);
  process.exit(3);
}

// ── 通过 ─────────────────────────────────────────────────────────────
if (opts.json) {
  emitJson({ ok: true, code: 'OK', scope: opts.scope, totals, files: result.files }, 0);
}
console.log(
  `doc-links: scope=${opts.scope} files=${totals.docs} local=${totals.local} dead=0（下限 ${opts.minLocal}）`,
);
