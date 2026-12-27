/**
 * 工作流 YAML 解析 / 序列化 + zod schema 校验 + 依赖推断（v4.0 M2 T2.2/T2.4/T2.5）。
 *
 * - parseWorkflowYaml：轻量 YAML 子集解析（专为工作流 schema 设计，不引入 yaml 依赖）；
 * - serializeWorkflowYaml：Workflow → YAML 文本（`workflow export` 输出）；
 * - inferDependencies：命令语义启发式推断依赖边（test→build、publish→build 等），
 *   结果**提示用户确认**，不静默写入（T2.4）。
 */

import { z } from 'zod';

import { fmt, t } from '../i18n';
import { hasDependencyPath } from '../orchestrator/scheduler';
import type { InferredDependency, Workflow, WorkflowStep } from './types';

// ── zod schema（T2.2 校验）──────────────────────────────────

/**
 * 建 zod schema。v5.9 T1.2：文案走 `t().workflow.*` ⇒ **必须在函数里按需建**
 * （模块级常量只在 import 时求值一次、`setLocale` 之后不跟随）。
 */
function buildSchemas() {
  const stepSchema = z.object({
    name: z.string().min(1, t().workflow.stepNameRequired),
    run: z.string().min(1, t().workflow.stepRunRequired),
    depends: z.array(z.string().min(1)).optional(),
    retry: z.number().int().min(0).max(10).optional(),
    require: z.enum(['none', 'approval']).optional(),
    files: z.array(z.string().min(1)).optional(),
    description: z.string().optional(),
  });

  const workflowSchema = z.object({
    name: z
      .string()
      .min(1, t().workflow.wfNameRequired)
      .regex(/^[a-zA-Z0-9_-]+$/, t().workflow.wfNamePattern),
    description: z.string().optional(),
    steps: z.array(stepSchema).min(1, t().workflow.stepsRequired),
    version: z.number().int().min(1).optional(),
  });

  return { workflowSchema };
}

// ── YAML 子集解析 ───────────────────────────────────────────

interface Line {
  /** 行号（1 基，报错用）。 */
  lineNo: number;
  /** 缩进空格数。 */
  indent: number;
  /** 去除缩进与注释后的内容（可能为空串）。 */
  content: string;
}

/** 解析行：计算缩进 + 剥离行尾注释（# 前必须有空白，避免 URL 中的 # 被误删）。 */
function analyzeLine(raw: string, lineNo: number): Line {
  const indentMatch = raw.match(/^[ \t]*/);
  const indent = indentMatch?.[0]?.replace(/\t/g, '  ').length ?? 0;
  const rest = raw.slice(indentMatch?.[0]?.length ?? 0);
  // 行尾注释：仅当 # 前有空白且不在引号内（简化：剥离前先保护引号串）
  const noComment = stripComment(rest);
  return { lineNo, indent, content: noComment.trim() };
}

/** 剥离行尾注释：追踪引号状态，仅剥离引号外的 #（前导空白）注释。 */
function stripComment(raw: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(raw[i - 1] ?? ''))) {
      return raw.slice(0, i);
    }
  }
  return raw;
}

/** 解析 `key: value`；无冒号返回 null；有冒号但无值返回 { key, value: undefined }。 */
function splitKeyValue(content: string): { key: string; value: string | undefined } | null {
  const colon = content.indexOf(':');
  if (colon === -1) {
    return null;
  }
  const key = content.slice(0, colon).trim();
  const rawValue = content.slice(colon + 1).trim();
  if (key === '') {
    return null;
  }
  return { key, value: rawValue === '' ? undefined : rawValue };
}

/** 解析标量：去引号（双引号还原 `\"` 转义）；数字转 number；布尔转 boolean；其余原样。 */
function parseScalar(raw: string): string | number | boolean {
  let value = raw.trim();
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    // YAML 双引号字符串：\" → "（与序列化 quoteIfNeeded 的转义对称）
    value = value.slice(1, -1).replace(/\\"/g, '"');
  } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    value = value.slice(1, -1);
  }
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+$/.test(value)) return Number(value);
  return value;
}

/** 解析工作流 YAML（轻量子集）。非法结构抛错（含行号），供 T2.2 降级人工。 */
export function parseWorkflowYaml(text: string): Workflow {
  const lines = text
    .split(/\r?\n/)
    .map(analyzeLine)
    .filter((l) => l.content !== '');
  if (lines.length === 0) {
    throw new Error(t().workflow.parseEmptyYaml);
  }

  let pos = 0;
  const top: { name?: string; description?: string; version?: number; steps?: unknown[] } = {};

  while (pos < lines.length) {
    const line = lines[pos];
    if (line === undefined) {
      break;
    }
    if (line.indent !== 0) {
      throw new Error(fmt(t().workflow.parseTopIndent, { line: line.lineNo }));
    }
    const kv = splitKeyValue(line.content);
    if (kv === null) {
      throw new Error(fmt(t().workflow.parseTopKeyValue, { line: line.lineNo }));
    }
    if (kv.key === 'steps') {
      const parsed = parseSteps(lines, pos + 1, line.indent + 2);
      top.steps = parsed.steps;
      pos = parsed.nextPos;
      continue;
    }
    if (kv.value === undefined) {
      throw new Error(
        fmt(t().workflow.parseTopKeyMissingValue, { line: line.lineNo, key: kv.key }),
      );
    }
    if (kv.key === 'name' || kv.key === 'description') {
      const scalar = parseScalar(kv.value);
      top[kv.key] = typeof scalar === 'string' ? scalar : String(scalar);
    } else if (kv.key === 'version') {
      const scalar = parseScalar(kv.value);
      if (typeof scalar !== 'number') {
        throw new Error(fmt(t().workflow.parseVersionNumber, { line: line.lineNo }));
      }
      top.version = scalar;
    } else {
      throw new Error(fmt(t().workflow.parseUnknownTopKey, { line: line.lineNo, key: kv.key }));
    }
    pos += 1;
  }

  if (top.steps === undefined) {
    throw new Error(t().workflow.parseMissingSteps);
  }

  const { workflowSchema } = buildSchemas();
  const parsed = workflowSchema.safeParse(top);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(fmt(t().workflow.parseValidationFailed, { detail }));
  }
  return parsed.data as Workflow;
}

/** 解析 steps 列表（`- name: x` 起始，后续缩进行为字段）。 */
function parseSteps(
  lines: Line[],
  start: number,
  itemIndent: number,
): { steps: unknown[]; nextPos: number } {
  const steps: unknown[] = [];
  let pos = start;
  while (pos < lines.length) {
    const line = lines[pos];
    if (line === undefined) {
      break;
    }
    if (line.indent < itemIndent) {
      break; // 回到顶层
    }
    if (line.indent !== itemIndent || !line.content.startsWith('- ')) {
      throw new Error(fmt(t().workflow.parseStepIndent, { line: line.lineNo }));
    }
    const first = line.content.slice(2).trim();
    const firstKv = splitKeyValue(first);
    if (firstKv === null || firstKv.key !== 'name') {
      throw new Error(fmt(t().workflow.parseStepNameFirst, { line: line.lineNo }));
    }
    const step: Record<string, unknown> = { name: String(parseScalar(firstKv.value ?? '')) };
    pos += 1;
    // 读取该步骤的字段（缩进 > itemIndent）
    const fieldIndent = itemIndent + 2;
    while (pos < lines.length) {
      const fieldLine = lines[pos];
      if (fieldLine === undefined) {
        break;
      }
      if (fieldLine.indent < fieldIndent) {
        break; // 下一个步骤或顶层
      }
      if (fieldLine.indent !== fieldIndent) {
        throw new Error(fmt(t().workflow.parseStepFieldIndent, { line: fieldLine.lineNo }));
      }
      const kv = splitKeyValue(fieldLine.content);
      if (kv === null) {
        throw new Error(fmt(t().workflow.parseStepFieldUnparsable, { line: fieldLine.lineNo }));
      }
      if (kv.key === 'depends' || kv.key === 'files') {
        if (kv.value !== undefined) {
          throw new Error(
            fmt(t().workflow.parseFieldMustBeList, {
              line: fieldLine.lineNo,
              key: kv.key,
            }),
          );
        }
        const list = parseList(lines, pos + 1, fieldIndent + 2);
        step[kv.key] = list.items;
        pos = list.nextPos;
        continue;
      }
      if (kv.value === undefined) {
        throw new Error(
          fmt(t().workflow.parseStepFieldMissingValue, {
            line: fieldLine.lineNo,
            key: kv.key,
          }),
        );
      }
      const scalar = parseScalar(kv.value);
      if (kv.key === 'retry') {
        if (typeof scalar !== 'number') {
          throw new Error(fmt(t().workflow.parseRetryNumber, { line: fieldLine.lineNo }));
        }
        step.retry = scalar;
      } else if (kv.key === 'require') {
        step.require = String(scalar);
      } else {
        step[kv.key] = typeof scalar === 'string' ? scalar : String(scalar);
      }
      pos += 1;
    }
    steps.push(step);
  }
  return { steps, nextPos: pos };
}

/** 解析纯列表（每项 "- x"，缩进一致）。 */
function parseList(
  lines: Line[],
  start: number,
  itemIndent: number,
): { items: string[]; nextPos: number } {
  const items: string[] = [];
  let pos = start;
  while (pos < lines.length) {
    const line = lines[pos];
    if (line === undefined) {
      break;
    }
    if (line.indent < itemIndent) {
      break;
    }
    if (line.indent !== itemIndent || !line.content.startsWith('- ')) {
      throw new Error(fmt(t().workflow.parseListItemIndent, { line: line.lineNo }));
    }
    const value = line.content.slice(2).trim();
    if (value === '') {
      throw new Error(fmt(t().workflow.parseListItemEmpty, { line: line.lineNo }));
    }
    items.push(String(parseScalar(value)));
    pos += 1;
  }
  return { items, nextPos: pos };
}

// ── YAML 序列化（T2.5 export）───────────────────────────────

/** Workflow → YAML 文本（2 空格缩进，与解析器一致）。 */
export function serializeWorkflowYaml(workflow: Workflow): string {
  const lines: string[] = [];
  lines.push(`name: ${quoteIfNeeded(workflow.name)}`);
  if (workflow.description !== undefined) {
    lines.push(`description: ${quoteIfNeeded(workflow.description)}`);
  }
  if (workflow.version !== undefined) {
    lines.push(`version: ${workflow.version}`);
  }
  lines.push('steps:');
  for (const step of workflow.steps) {
    lines.push(`  - name: ${quoteIfNeeded(step.name)}`);
    if (step.description !== undefined) {
      lines.push(`    description: ${quoteIfNeeded(step.description)}`);
    }
    lines.push(`    run: ${quoteIfNeeded(step.run)}`);
    if (step.depends !== undefined && step.depends.length > 0) {
      lines.push('    depends:');
      for (const dep of step.depends) {
        lines.push(`      - ${quoteIfNeeded(dep)}`);
      }
    }
    // v4.1 发布前修复（专家建议）：retry: 0 也保留输出——此前 `> 0` 判断导致
    // retry: 0（= 不允许恢复）export/import 后静默变「不限」，roundtrip 不等价
    if (step.retry !== undefined) {
      lines.push(`    retry: ${step.retry}`);
    }
    if (step.require !== undefined && step.require !== 'none') {
      lines.push(`    require: ${step.require}`);
    }
    if (step.files !== undefined && step.files.length > 0) {
      lines.push('    files:');
      for (const file of step.files) {
        lines.push(`      - ${quoteIfNeeded(file)}`);
      }
    }
  }
  return `${lines.join('\n')}\n`;
}

/** 仅当值含特殊字符（冒号/引号/列表符号/注释符）时加双引号。 */
function quoteIfNeeded(value: string): string {
  if (/[:#"'\s[\],{}&*!|>%@`]/.test(value)) {
    return `"${value.replace(/"/g, '\\"')}"`;
  }
  return value;
}

// ── 依赖推断（T2.4）────────────────────────────────────────

/**
 * 命令语义启发式规则：子串 → 依赖意图。按顺序匹配（越靠前优先级越高）。
 * 注意 to 语义 = 被依赖方（依赖边 from 依赖 to，与 InferredDependency 注释一致）：
 * 规则表达「匹配步骤 X 应依赖目标 T」→ 边 { from: X, to: T } → X.depends += T。
 */
type InferReasonKey =
  | 'inferReasonPublishBuild'
  | 'inferReasonTestBuild'
  | 'inferReasonTypecheckLint'
  | 'inferReasonTypecheckBuild'
  | 'inferReasonBuildLint';

/**
 * v5.9 T1.2：规则表**只存稳定键名**（`reasonKey`），文案在 `inferDependencies` 消费处取
 * `t().workflow[rule.reasonKey]` —— 模块级常量在 import 时求值一次，写死 `t()` 不会跟随 `setLocale`。
 */
const DEPENDENCY_RULES: Array<{ pattern: RegExp; to: string; reasonKey: InferReasonKey }> = [
  { pattern: /\bnpm run publish\b/, to: 'build', reasonKey: 'inferReasonPublishBuild' },
  { pattern: /\bnpm publish\b/, to: 'build', reasonKey: 'inferReasonPublishBuild' },
  {
    pattern: /\bnpm run test\b|\bnpm test\b|vitest run\b/,
    to: 'build',
    reasonKey: 'inferReasonTestBuild',
  },
  {
    pattern: /\bnpm run typecheck\b/,
    to: 'lint',
    reasonKey: 'inferReasonTypecheckLint',
  },
  { pattern: /\bnpm run typecheck\b/, to: 'build', reasonKey: 'inferReasonTypecheckBuild' },
  { pattern: /\bnpm run build\b/, to: 'lint', reasonKey: 'inferReasonBuildLint' },
];

/**
 * 推断步骤间依赖边（T2.4）。
 *
 * 规则：对每个步骤命令匹配规则 → 若「被依赖目标」是已存在步骤名 → 建议加边。
 * 已显式声明依赖的跳过；结果由调用方提示用户确认，**不静默写入**。
 *
 * v4.1 修复（P0-1 循环依赖）：推断前检查「加边后是否成环」——若目标 `to` 已经
 * （直接或间接）依赖 `from`，则加 `from → to` 边会形成环，跳过该推断。
 * 场景：release 模板已声明 build 依赖 test，推断规则又建议 test 依赖 build →
 * 生成环 → workflow run 崩溃。环检测复用 scheduler.hasDependencyPath。
 */
export function inferDependencies(steps: WorkflowStep[]): InferredDependency[] {
  const inferred: InferredDependency[] = [];
  const names = new Set(steps.map((s) => s.name));
  const declared = new Set<string>();
  for (const step of steps) {
    for (const dep of step.depends ?? []) {
      declared.add(`${step.name}->${dep}`);
    }
  }
  // v4.1 P0-1：用于环检测的任务列表（含已声明依赖边；仅含名字和依赖，够 hasDependencyPath 用）
  const tasks = steps.map((s) => ({
    id: s.name,
    dependencies: s.depends ?? [],
    run: () => ({ ok: true }),
  }));
  for (const step of steps) {
    for (const rule of DEPENDENCY_RULES) {
      if (!rule.pattern.test(step.run)) {
        continue;
      }
      // 目标步骤存在且未被声明（含反向）且不是自身 → 命中（本步骤只推一条）
      if (
        names.has(rule.to) &&
        rule.to !== step.name &&
        !declared.has(`${step.name}->${rule.to}`)
      ) {
        // v4.1 P0-1 环检测：若 to 已（直接/间接）依赖 from，则 from→to 成环 → 跳过
        if (hasDependencyPath(tasks, rule.to, step.name)) {
          continue; // 不推断这条边（会成环）；尝试下一条规则
        }
        inferred.push({
          from: step.name,
          to: rule.to,
          reason: t().workflow[rule.reasonKey],
        });
        break;
      }
      // 目标步骤不存在或已声明 → 继续尝试下一条规则（如 typecheck 无 lint 时落到 build）
    }
  }
  return inferred;
}
