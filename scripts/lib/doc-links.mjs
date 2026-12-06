/**
 * 文档相对链接的死链判定 —— **唯一真相**（v5.6 候选 11）。
 *
 * ## 这个模块存在的理由
 *
 * 2026-12-06 修文档时踩到「链接指向未入库的文件」，顺手全仓扫了一遍：366 个 `.md`、330 条本地链接、
 * **死链 177 条**。而**没有任何东西会红**——`verify` 全绿、`biome` 不覆盖 `*.md`、`release-consistency`
 * 只核版本号。读者点进去 404，作者却以为「我给过出处了」：**它把「有出处」这件事变成了假话**，
 * 比不写链接更坏。
 *
 * 与 `2026-11-07-search_content 传单文件路径静默零命中` 同族：**路径形态看着对，解析出来不存在**。
 * 活看板那一条就是活标本——`../../09-踩坑记录/…` 比正确路径**多退了一级**，而那个文件真实存在。
 *
 * ## 为什么只判「活文档」、只判 markdown 链接（两条都实测过，不是省事）
 *
 * - **只判活文档**：177 条里 176 条在历史文档（`07-测试报告` 86 / `08-审查记录` 55 / `archive` 35）。
 *   那些死链多是「按当时的目录结构写的」，修它 = 改历史（与「不重建原件」的纪律相冲）。
 * - **只判 markdown 链接**：活文档里还有 **915 处纯文本路径**（形如 `src/ui/App.ts`），其中
 *   **81 处文件已不存在**——但绝大多数是**历史陈述**（`App.ts` 后来改名 `App.tsx`，当时的说法是真的）。
 *   判红就是改历史。更直接的证据：候选 11 的方案文本里提到「将来要建的 `tests/docs/doc-links.test.ts`」，
 *   判据若覆盖纯文本路径，**方案本身会被自己的判据判死**。
 *   ⇒ 边界是「链接的语义几乎总是导航，纯文本路径常是历史事实」，不是「懒得做」。
 *
 * ## 分支真实样本（不许说成「覆盖 N 种形态」）
 *
 * 实测（活文档 19 个）：带 anchor / 带 `:行号` / 带 title / 尖括号 `<path>` / 引用式 `[ref]: path` /
 * `%20` 编码 / 代码块内链接 —— **样本全部为 0**。真实数据只用到「行内链接 + 相对路径存在性」这一条
 * 最朴素的分支。其余形态是**防未来**，只能靠 fixture 覆盖；`stripFences` 同理（见
 * `tests/docs/doc-links.test.ts` 的 M5 注释）。
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * 活文档清单（19 个）—— 给「今天的开发者 / 用户」当入口或当前口径用的文档。
 *
 * 三条规则：
 * 1. **根目录 6 个**。含生成物 `THIRD_PARTY_NOTICES.md` 是有意的：它的 10 条链接全指向
 *    已入库的 `LICENSES/*.txt`（干净 checkout 不假红），纳入后「生成器改名而文档没重生成」会红。
 * 2. **`docs/05-用户与开发指南/*.md` 整目录**（目录规则：新增手册自动纳入，不靠人记得）。
 * 3. **`docs/` 下当前口径文档，逐个显式列 8 个**。
 *
 * 为什么不写成「`docs/*.md` 排除 `07*` / `execution-log-*`」：那会把将来放在 `docs/` 根的
 * 审查记录、单轮方案自动卷进来，而那些文档里的死链多是历史陈述 ⇒ 制造误报。
 * 代价是「新增活文档要记得加清单」——由 `checkDocLinks()` 的 `missing` 分支把「清单里的文件消失」
 * 变成可见失败；但「清单外新增活文档」抓不到，这是**已知边界**，不许说成「全覆盖」。
 */
export const DEFAULT_LIVE_DOCS = Object.freeze([
  'AGENTS.md',
  'README.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'CARBON.md',
  'THIRD_PARTY_NOTICES.md',
  'docs/01-产品定位与范围.md',
  'docs/02-架构设计/ARCHITECTURE.md',
  'docs/03-开发计划与任务/TASKS.md',
  'docs/04-发布流程.md',
  'docs/05-用户与开发指南/agent-dev-guide.md',
  'docs/05-用户与开发指南/migration-guide-v4.md',
  'docs/05-用户与开发指南/plugin-dev-guide.md',
  'docs/05-用户与开发指南/user-guide.md',
  'docs/05-用户与开发指南/workflow-syntax.md',
  'docs/06-会议与决策记录/DECISIONS.md',
  'docs/12-指令进度记录机制.md',
  'docs/FEATURE_FREEZE.md',
  'docs/SKILL.md',
]);

/**
 * 活文档的 local 下限（D3）。
 *
 * 为什么需要它：正则一旦坏掉，`local = 0` ⇒ `dead = 0` ⇒ **判据静默变绿**，这正是
 * `biome check docs` 查 0 个文件仍 exit 0 那一族。下限是「作用域不许空集」的可执行版本。
 *
 * 取值：实测 73（2026-12-07），留约 18% 余量 → 60。**正常删文档会让它下降**，
 * 故低于下限时的报错必须明说「请同步调 D3 下限」，否则下一个人只会看到一句无头红。
 */
export const MIN_LOCAL_LIVE_DOCS = 60;

/** 行内链接：`[text](target)` / `![alt](target)`；`<angle>` 形态单独收（见下）。 */
const INLINE_LINK_RE = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
/** 尖括号形态：`[text](<path with space>)`。 */
const ANGLE_LINK_RE = /!?\[[^\]]*\]\(<([^>\n]+)>\)/g;
/** 引用式定义：`[ref]: target`（可缩进 0–3 空格）。 */
const REF_DEF_RE = /^\s{0,3}\[[^\]]+\]:\s*(\S+)/gm;

/** 外链 / 纯锚点 —— 不判存在性。`//host/path` 也算外链（协议相对）。 */
const EXTERNAL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

/**
 * 剥围栏代码块，**保持字符数不变**（换行保留）——这样算出来的行号与原文一致。
 *
 * 不剥的后果：文档里贴的示例 markdown 会被当成真链接判死（D4 的第 ⑦ 行 fixture 就是它）。
 * 真实样本为 0，故删掉本函数**也不会红**，见 `tests/docs/doc-links.test.ts` 的 M5 注释。
 */
export function stripFences(text) {
  return String(text ?? '').replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, ' '));
}

/** 是否外链 / 纯锚点（不判存在性）。 */
export function isExternalTarget(target) {
  return EXTERNAL_RE.test(String(target ?? ''));
}

/**
 * 把 markdown 里的 target 还原成「文件系统相对路径」：
 * - `decodeURI`（`%20` 这类编码）；
 * - 去掉 `#anchor`（**只判文件存在，不判 anchor 存在**；活文档当前 0 条带 anchor 的本地链接）；
 * - 去掉 `:22` / `:22-40` 行号后缀（`src/x.ts:22-40` 是源码引用，不是文件名）。
 *
 * 返回 `''` 表示「剥完没东西」（纯 anchor），调用方应视为外链。
 */
export function normalizeTarget(target) {
  let t = String(target ?? '').trim();
  if (t === '') return '';
  try {
    t = decodeURI(t);
  } catch {
    // 非法编码（如孤立的 `%`）保持原样：判死比崩掉好，且这类写法本身就可疑。
  }
  const hash = t.indexOf('#');
  if (hash >= 0) t = t.slice(0, hash);
  t = t.replace(/:\d+(?:-\d+)?$/, '');
  return t;
}

/**
 * 抽出所有链接 target（含行号）。三种形态都收，但**真实样本只用到行内链接**。
 * 尖括号形态优先，避免被行内正则重复计数（行内正则会把它抓成 `<path>`）。
 */
export function extractLinkTargets(text) {
  const body = stripFences(text);
  const out = [];
  const push = (m, target) => {
    out.push({ target, line: body.slice(0, m.index).split('\n').length });
  };
  for (const m of body.matchAll(ANGLE_LINK_RE)) push(m, m[1]);
  for (const m of body.matchAll(INLINE_LINK_RE)) {
    if (m[1].startsWith('<')) continue; // 已被尖括号分支收走
    push(m, m[1]);
  }
  for (const m of body.matchAll(REF_DEF_RE)) push(m, m[1]);
  return out;
}

/**
 * 核验一组文档里的本地链接。
 *
 * **fail-closed**：`docs` 为空、或清单里任何一个文件读不到，都返回 `kind: 'invalid'`，
 * **不许**当成「0 死链」（作用域空集是本族缺陷的入口）。
 *
 * `exists` 可注入，便于 fixture 造「存在 / 不存在」两侧；生产用默认的 `existsSync`。
 *
 * 返回：
 * - `kind`: `'checked'` | `'invalid'`
 * - `reason`: `invalid` 时的可归因说明
 * - `missing`: 读不到的清单文件（相对路径）
 * - `files`: 逐文件 `{ rel, local, dead }`
 * - `totals`: `{ docs, local, dead }`
 * - `dead`: 扁平的死链列表 `{ rel, line, target, resolved }`（`resolved` 是解析出的绝对路径）
 */
export function checkDocLinks({ root, docs, exists = existsSync, readFile = readFileSync } = {}) {
  const base = path.resolve(root ?? process.cwd());
  const list = Array.isArray(docs) ? docs : DEFAULT_LIVE_DOCS;

  if (list.length === 0) {
    return {
      kind: 'invalid',
      reason: '文档清单为空（作用域空集）：空清单下 dead 恒为 0，会把「一条都没查」伪装成「全绿」',
      missing: [],
      files: [],
      totals: { docs: 0, local: 0, dead: 0 },
      dead: [],
    };
  }

  const missing = [];
  const files = [];
  const dead = [];
  let local = 0;

  for (const rel of list) {
    const abs = path.resolve(base, rel);
    let text = null;
    try {
      if (!exists(abs)) throw new Error('not found');
      text = String(readFile(abs, 'utf8'));
    } catch {
      missing.push(rel);
      continue;
    }
    let fileLocal = 0;
    const fileDead = [];
    for (const { target, line } of extractLinkTargets(text)) {
      // ⚠️ **顺序有讲究**：必须先 normalize（剥 `:行号` / `#anchor`）再判外链。
      // 反过来写会把 `src/x.ts:22-40` 判成外链——`EXTERNAL_RE` 允许 scheme 里带 `.`，
      // 于是 `src/x.ts:` 被当成 `scheme:` 静默跳过，`normalizeTarget` 里剥行号那段
      // 变成永远走不到的死代码（2026-12-07 由 `tests/docs/doc-links.test.ts` 的 D4
      // 第一天抓出：`local=4`，期望 5 —— 少的那一条正是行 8 的 `exists.md:22-40`）。
      const relTarget = normalizeTarget(target);
      if (relTarget === '') continue; // 纯 anchor（`#section`）
      if (isExternalTarget(relTarget)) continue; // 外链 / 协议相对
      fileLocal++;
      const resolved = path.resolve(path.dirname(abs), relTarget);
      if (!exists(resolved)) {
        fileDead.push({ rel, line, target, resolved });
      }
    }
    local += fileLocal;
    dead.push(...fileDead);
    files.push({ rel, local: fileLocal, dead: fileDead });
  }

  if (missing.length > 0) {
    return {
      kind: 'invalid',
      reason: `清单里有 ${missing.length} 个文档读不到：${missing.join(', ')}——判据的作用域正在悄悄缩小，必须先修清单`,
      missing,
      files,
      totals: { docs: list.length, local, dead: dead.length },
      dead,
    };
  }

  return {
    kind: 'checked',
    missing: [],
    files,
    totals: { docs: list.length, local, dead: dead.length },
    dead,
  };
}

/** 递归收集 `*.md`（跳过 node_modules / .git / dist / coverage 与 `.tmp-*` 临时件）。 */
export function listMarkdownFiles(root) {
  const base = path.resolve(root ?? process.cwd());
  const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage']);
  const out = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith('.tmp-')) continue;
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (SKIP_DIRS.has(e.name)) continue;
        walk(abs);
        continue;
      }
      if (!e.name.endsWith('.md')) continue;
      try {
        if (!statSync(abs).isFile()) continue;
      } catch {
        continue;
      }
      out.push(path.relative(base, abs).split(path.sep).join('/'));
    }
  };
  walk(base);
  return out.sort();
}
