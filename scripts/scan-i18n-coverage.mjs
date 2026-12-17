#!/usr/bin/env node
/**
 * 本地化覆盖扫描入口（v5.7 T2.1，C-3 分拣的尺子）—— **只读**，零写盘。
 *
 * 口径本体在 `scripts/lib/i18n-scan.mjs`（唯一真相）；本文件只是参数解析 + 退出码 + 输出，
 * 不重复实现任何解析逻辑。先例：`scripts/check-doc-links.mjs`。
 *
 * ## 用法
 *
 *     node scripts/scan-i18n-coverage.mjs                       # 默认 --scope=src
 *     node scripts/scan-i18n-coverage.mjs --scope=tests --json
 *     node scripts/scan-i18n-coverage.mjs --scope=tests --classify [--json]   # 五类分类器（v5.7 T3.1）
 *     node scripts/scan-i18n-coverage.mjs --scope=src --root=<dir> --min-files=1 --min-occurrences=1
 *
 * `--classify` 只配 `--scope=tests`（对 tests 断言做 (a)/(b)/(c1)/(c2)/(c3) 分类）；配 `--scope=src`
 * ⇒ exit 2。JSON 多一个 `classify: { classes, diskFormatLiterals, perFile, batch }`，items 带 `class`。
 *
 * ## 退出码（每档可分，不合并成 1）
 *
 * - `0` 正常（自证通电 + 读数有效 + 不低于下限）
 * - `2` 读数无效 / fail-closed：未知参数、`--scope` 非法、`--root` 不存在、作用域 0 文件、
 *       读文件失败、**自证探针不咬**（`自证 18/18` 未过 ⇒ 该段读数作废，不打印读数）
 * - `3` 作用域疑似空集 / 半失效：`files` 或 `occurrences` 低于下限（防正则/遍历坏掉导致
 *       「0 处待办」的假绿）
 */
import { existsSync, statSync, writeSync } from 'node:fs';
import path from 'node:path';

import { MIN_FILES, MIN_OCCURRENCES, classifyProject, scanProject, selfCheck } from './lib/i18n-scan.mjs';

function parseArgs(argv) {
  const opts = {
    scope: 'src',
    json: false,
    classify: false,
    root: process.cwd(),
    minFiles: MIN_FILES,
    minOccurrences: MIN_OCCURRENCES,
  };
  for (const arg of argv) {
    if (arg === '--json') {
      opts.json = true;
      continue;
    }
    if (arg === '--classify') {
      opts.classify = true;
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
    if (arg.startsWith('--min-files=')) {
      const n = Number(arg.slice('--min-files='.length));
      if (!Number.isFinite(n) || n < 0) {
        console.error(`i18n-scan: --min-files 需要一个非负数字，收到 ${arg}`);
        process.exit(2);
      }
      opts.minFiles = Math.floor(n);
      continue;
    }
    if (arg.startsWith('--min-occurrences=')) {
      const n = Number(arg.slice('--min-occurrences='.length));
      if (!Number.isFinite(n) || n < 0) {
        console.error(`i18n-scan: --min-occurrences 需要一个非负数字，收到 ${arg}`);
        process.exit(2);
      }
      opts.minOccurrences = Math.floor(n);
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      console.log(
        '用法: node scripts/scan-i18n-coverage.mjs [--scope=src|tests] [--json] [--classify] [--root=<dir>] ' +
          '[--min-files=<n>] [--min-occurrences=<n>]',
      );
      process.exit(0);
    }
    console.error(`i18n-scan: 未知参数 ${arg}`);
    process.exit(2);
  }
  if (opts.scope !== 'src' && opts.scope !== 'tests') {
    console.error(`i18n-scan: --scope 只支持 src / tests，收到 ${opts.scope}`);
    process.exit(2);
  }
  if (opts.classify && opts.scope !== 'tests') {
    console.error('i18n-scan: --classify 只支持 --scope=tests（五类分类器是对 tests 断言的分类）');
    process.exit(2);
  }
  return opts;
}

/**
 * 把文本**同步**写到 fd 1（stdout）并写完再返回。
 *
 * 为什么不用 `console.log` + `process.exit`：stdout 是**管道**时（POSIX 上 CI / 任何
 * `spawnSync` 捕获都在管道里）`process.stdout` 是异步写，`process.exit()` **不等待 flush**
 * ⇒ 大 JSON 被截断（run 114 实测：ubuntu/macOS 上「两次 --json 输出不一致」/
 * `SyntaxError: Unexpected end of JSON input`）。Windows 的管道写是同步的，本机永远绿。
 * `writeSync(1, …)` 直接走 fd、绕开流缓冲；EAGAIN（非阻塞管道写满）时重试。
 */
function writeStdoutSync(text) {
  const buf = Buffer.from(text, 'utf8');
  let off = 0;
  while (off < buf.length) {
    try {
      off += writeSync(1, buf, off, buf.length - off);
    } catch (error) {
      if (error && error.code === 'EAGAIN') continue;
      throw error;
    }
  }
}

const emitJson = (payload, code) => {
  writeStdoutSync(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(code);
};

const opts = parseArgs(process.argv.slice(2));

// ── 档 0：探针通电（不咬 ⇒ 该段读数作废，不打印读数）──────────────────────
const self = selfCheck();
if (self.passed !== self.total) {
  if (opts.json) {
    emitJson({ ok: false, code: 'SELF_CHECK_FAILED', selfCheck: self }, 2);
  }
  console.error(`i18n-scan: 自证探针不咬 —— ${self.passed}/${self.total}（未过：${self.failures.join(', ')}）`);
  console.error('i18n-scan: 该段读数作废（不是通过）：先修扫描器，再跑');
  process.exit(2);
}

const rootAbs = path.resolve(opts.root);
if (!existsSync(rootAbs) || !statSync(rootAbs).isDirectory()) {
  if (opts.json) {
    emitJson({ ok: false, code: 'BAD_ROOT', root: rootAbs, selfCheck: self }, 2);
  }
  console.error(`i18n-scan: --root 不是目录：${rootAbs}`);
  process.exit(2);
}

const classified = opts.classify ? classifyProject({ root: rootAbs }) : null;
const result = classified ? classified.scan : scanProject({ root: rootAbs, scope: opts.scope });

// ── 档 1：读数无效（空作用域 / 读不到文件）──────────────────────────────
if (result.kind !== 'checked') {
  if (opts.json) {
    emitJson({ ok: false, code: 'INVALID', scope: opts.scope, reason: result.reason, selfCheck: self }, 2);
  }
  console.error(`i18n-scan: 读数无效 —— ${result.reason}（**这不是通过**）`);
  process.exit(2);
}

const belowFiles = result.files < opts.minFiles;
const belowOcc = result.occurrences < opts.minOccurrences;

// ── 档 2：作用域疑似空集 / 半失效 ─────────────────────────────────────────
if (belowFiles || belowOcc) {
  const why =
    `files=${result.files}（下限 ${opts.minFiles}） occurrences=${result.occurrences}（下限 ${opts.minOccurrences}）。` +
    '若正常减少了，请同步调下限（scripts/lib/i18n-scan.mjs 的 MIN_FILES / MIN_OCCURRENCES）；' +
    '若不是，说明文件遍历或 Han 正则半失效——此时 0 命中是**假绿**。';
  if (opts.json) {
    emitJson(
      {
        ok: false,
        code: 'BELOW_MIN',
        scope: opts.scope,
        files: result.files,
        occurrences: result.occurrences,
        minFiles: opts.minFiles,
        minOccurrences: opts.minOccurrences,
        reason: why,
        selfCheck: self,
      },
      3,
    );
  }
  console.error(`i18n-scan: 读数可疑 —— ${why}`);
  process.exit(3);
}

// ── 通过 ─────────────────────────────────────────────────────────────────
const payload = {
  ok: true,
  code: 'OK',
  scope: opts.scope,
  files: result.files,
  modules: result.modules,
  occurrences: result.occurrences,
  noI18n: result.noI18n,
  kinds: result.kinds,
  totals: result.totals,
  excluded: 'src/i18n/**',
  selfCheck: { passed: self.passed, total: self.total },
  items: classified ? classified.items : result.items,
  ...(classified ? { classify: classified.classification } : {}),
};
if (opts.json) {
  emitJson(payload, 0);
}

console.log(`i18n-scan: 自证 ${self.passed}/${self.total} ✅`);
if (opts.scope === 'src') {
  console.log(
    `i18n-scan: scope=src files=${result.files} modules=${result.modules} occurrences=${result.occurrences} ` +
      `noI18nModules=${result.noI18n.modules} noI18nOccurrences=${result.noI18n.occurrences} ` +
      `kinds=literal:${result.kinds.literal},jsx-text:${result.kinds.jsxText} excluded=src/i18n/**`,
  );
} else {
  console.log(
    `i18n-scan: scope=tests files=${result.files} modules=${result.modules} occurrences=${result.occurrences} ` +
      `kinds=literal:${result.kinds.literal},jsx-text:${result.kinds.jsxText} ` +
      `totals=exact:${result.totals.exact},loose:${result.totals.loose},neither:${result.totals.neither}`,
  );
}

if (classified?.classification) {
  const c = classified.classification;
  const sum = c.batch.reduce((s, x) => s + x.a, 0);
  const n = (p) => c.batch.filter((x) => x.priority === p).length;
  console.log(
    `i18n-scan: classify a=${c.classes.a} b=${c.classes.b} c1=${c.classes.c1} c2=${c.classes.c2} c3=${c.classes.c3} ` +
      `filesWithA=${c.batch.length} batchA=${sum}`,
  );
  console.log(`i18n-scan: batch P0=${n('P0')} P1=${n('P1')} P2=${n('P2')}（档内处数降序、同数路径字典序）`);
  for (const row of c.batch) {
    console.log(
      `i18n-scan: | ${row.priority} | ${row.file} | ${row.a} | exact=${row.exact} loose=${row.loose} neither=${row.neither} |`,
    );
  }
}
