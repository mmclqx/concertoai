/**
 * Agent 斜杠命令处理器：/agent。
 *
 * 被 App.tsx 的 send 函数在调用 runLoop 前拦截处理。
 *
 * v3.0 M4 / T4.3：
 * - /agent list：列出内置 Agent（随 ConcertoAI 分发）+ 已安装外部 Agent；
 * - /agent install <name>：调用 AgentInstaller 从市场安装（下载 → sha256 校验
 *   → 接口合规检查 → 写入 ~/.concertoai/agents/<name>/ → 刷新 AgentRegistry）；
 * - /agent remove <name>：卸载已安装外部 Agent（内置 Agent 拒绝卸载）；
 * - /agent promote <skill>：将技能一键升级为 Agent（脚手架 + 接口声明，T4.4）。
 *
 * 命令形态与 /skill（src/cli/slash/skill.ts）保持一致：parse + execute 双层结构，
 * 网络/磁盘操作走异步 executeAgentMarketCommand。
 */

import type { AgentRegistry } from '../../agents';
import { fmt, t } from '../../i18n';
import type { ChatMessage } from '../../loop/types';
import {
  type AgentRegistryItem,
  BUILTIN_AGENT_ITEMS,
  compareVersion,
  fetchMarketRegistry,
  type InstalledAgent,
  type InstallResult,
  type MarketRegistry,
  promoteSkill,
} from '../../market';
import type { SkillLoader } from '../../skill/loader';

// ── 命令解析 ──

export type SlashAgentCommand =
  | { type: 'list' }
  | { type: 'install'; name: string }
  | { type: 'remove'; name: string }
  | { type: 'promote'; skillName: string }
  | { type: 'update'; name?: string; all?: boolean }
  | { type: 'unknown'; message: string };

/** 解析用户输入，识别 Agent 管理命令。 */
export function parseAgentCommand(input: string): SlashAgentCommand | null {
  const trimmed = input.trim();

  if (trimmed === '/agent' || trimmed === '/agent list') {
    return { type: 'list' };
  }

  if (trimmed.startsWith('/agent install ')) {
    return { type: 'install', name: trimmed.slice('/agent install '.length).trim() };
  }

  if (trimmed.startsWith('/agent remove ')) {
    return { type: 'remove', name: trimmed.slice('/agent remove '.length).trim() };
  }

  if (trimmed.startsWith('/agent promote ')) {
    return { type: 'promote', skillName: trimmed.slice('/agent promote '.length).trim() };
  }

  // v3.1 M5 / T5.4：/agent update [name]（复用 installer.install 的 update 语义）
  // v3.2 M5 / T5.4：/agent update --all 批量更新（T5.4 增强）
  if (trimmed.startsWith('/agent update')) {
    const rest = trimmed.slice('/agent update'.length).trim();
    if (rest === '--all') {
      return { type: 'update', all: true };
    }
    return { type: 'update', name: rest || undefined };
  }

  if (trimmed.startsWith('/agent ')) {
    const rest = trimmed.slice('/agent '.length).trim();
    if (rest === 'install') {
      return { type: 'unknown', message: t().slashAgent.usageInstall };
    }
    if (rest === 'remove') {
      return { type: 'unknown', message: t().slashAgent.usageRemove };
    }
    if (rest === 'promote') {
      return {
        type: 'unknown',
        message: t().slashAgent.usagePromote,
      };
    }
    if (rest === 'update') {
      return {
        type: 'unknown',
        message: t().slashAgent.usageUpdate,
      };
    }
    if (rest === 'list') {
      return { type: 'list' };
    }
    return {
      type: 'unknown',
      message: fmt(t().slashAgent.unknownSubcommand, { rest }),
    };
  }

  return null;
}

// ── 命令执行依赖 ──

/**
 * 命令层依赖的窄接口（接口优先 §3.1，根治「测试绑定具体类」反复失败）。
 *
 * 只暴露 /agent 命令需要的方法；AgentInstaller（T4.2）结构兼容本接口
 * （install(name) 可选第二参数不影响），chat.tsx 无需改动即可注入。
 * 命令层不依赖具体类的内部注入细节（registry/fetch*），测试用 stub
 * 精确控制返回值，聚焦命令逻辑本身（T4.3 测试重写为 stub 风格）。
 */
export interface AgentManager {
  /** 安装 Agent（返回 InstallResult：ok=true 成功 / ok=false 失败码 + 中文消息）。 */
  install(name: string, registryRef?: MarketRegistry | null): Promise<InstallResult>;
  /** 卸载已安装 Agent（返回是否成功；内置 Agent 由命令层拒绝，不触达此处）。 */
  remove(name: string): boolean;
  /** 列出已安装外部 Agent（按名称字典序）。 */
  listInstalled(): InstalledAgent[];
}

export interface AgentCommandDeps {
  /** Agent 管理器（install/remove/listInstalled；AgentInstaller 结构兼容）。 */
  installer: AgentManager;
  /** Agent 注册表（install 成功后刷新 / remove 时注销，T4.4 promote 复用）。 */
  registry: AgentRegistry;
  /** 内置 Agent 市场条目（可注入；默认 BUILTIN_AGENT_ITEMS，测试可 mock）。 */
  builtinItems?: AgentRegistryItem[];
  /** 技能加载器（T4.4 promote 读取技能；App.tsx 传入共享 SkillLoader 实例）。 */
  loader?: SkillLoader;
  /** Agent 安装目录（T4.4 promote 写入；默认 ~/.concertoai/agents/，测试可注入）。 */
  installDir?: string;
  /** 注册表获取（v3.1 M5 / T5.4 /agent update 无参列出可更新；测试可注入）。 */
  fetchRegistry?: (url?: string) => Promise<MarketRegistry | null>;
}

export interface AgentCommandResult {
  /** 是否已处理（true = 命令已被处理，不应再调模型）。 */
  handled: boolean;
  /** UI 展示消息（null = 不显示额外消息）。 */
  message?: ChatMessage;
}

// ── 同步命令执行（list）─────────────────────────────────────

/**
 * 执行 Agent 命令（同步部分：list / unknown）。
 * install / remove 为异步磁盘/网络操作，走 executeAgentMarketCommand。
 */
export function executeAgentCommand(
  cmd: SlashAgentCommand,
  deps: AgentCommandDeps,
): AgentCommandResult {
  if (cmd.type === 'list') {
    return {
      handled: true,
      message: { role: 'assistant', content: formatAgentList(deps) },
    };
  }

  if (cmd.type === 'unknown') {
    return { handled: true, message: { role: 'assistant', content: cmd.message } };
  }

  return { handled: false };
}

// ── 异步命令执行（install / remove）─────────────────────────

/**
 * 执行 Agent 市场命令（异步：install / remove）。
 *
 * install 复用 AgentInstaller（T4.2）：注册表匹配 → 下载 → sha256 校验 →
 * 接口合规检查 → 写入本地 → 刷新 AgentRegistry；失败按 InstallFailureCode
 * 给出中文错误（与技能市场错误文案风格一致）。
 */
export async function executeAgentMarketCommand(
  cmd: SlashAgentCommand,
  deps: AgentCommandDeps,
): Promise<AgentCommandResult> {
  // ── /agent list（v3.2 M5 / T5.4 增强：已安装版本 vs 最新版本对比）──
  if (cmd.type === 'list') {
    // 尝试拉取注册表对比版本；网络失败降级为无版本对比的同步列表（不阻塞）
    const registry = await (deps.fetchRegistry ?? fetchMarketRegistry)();
    if (registry === null) {
      return {
        handled: true,
        message: { role: 'assistant', content: formatAgentList(deps) },
      };
    }
    return {
      handled: true,
      message: { role: 'assistant', content: formatAgentListWithLatest(deps, registry) },
    };
  }

  // ── /agent install <name> ──
  if (cmd.type === 'install') {
    const result = await deps.installer.install(cmd.name);
    if (result.ok) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: fmt(t().slashAgent.installOk, {
            name: result.name,
            version: result.version,
          }),
        },
      };
    }
    return {
      handled: true,
      message: { role: 'assistant', content: `❌ ${result.message}` },
    };
  }

  // ── /agent remove <name> ──
  if (cmd.type === 'remove') {
    const builtin = deps.builtinItems ?? BUILTIN_AGENT_ITEMS;
    if (builtin.some((b) => b.name === cmd.name)) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: fmt(t().slashAgent.removeBuiltin, { name: cmd.name }),
        },
      };
    }
    const removed = deps.installer.remove(cmd.name);
    if (!removed) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: fmt(t().slashAgent.removeNotInstalled, { name: cmd.name }),
        },
      };
    }
    if (deps.registry.has(cmd.name)) {
      deps.registry.unregister(cmd.name);
    }
    return {
      handled: true,
      message: {
        role: 'assistant',
        content: fmt(t().slashAgent.removeOk, { name: cmd.name }),
      },
    };
  }

  // ── v3.1 M5 / T5.4：/agent update [name]；v3.2 M5：/agent update --all 批量更新 ──
  if (cmd.type === 'update') {
    // --all：批量更新全部可更新 Agent（复用 installer.install 的 update 语义 + 注册表引用避免重复拉取）
    if (cmd.all === true) {
      const registry = await (deps.fetchRegistry ?? fetchMarketRegistry)();
      if (registry === null) {
        return {
          handled: true,
          message: {
            role: 'assistant',
            content: t().slashAgent.registryUnreachable,
          },
        };
      }
      const installed = deps.installer.listInstalled();
      const updatable = installed
        .map((a) => ({ inst: a, item: registry.agents.find((x) => x.name === a.name) }))
        .filter(
          (x): x is { inst: InstalledAgent; item: AgentRegistryItem } =>
            x.item !== undefined && compareVersion(x.item.version, x.inst.version) > 0,
        );
      if (updatable.length === 0) {
        return {
          handled: true,
          message: {
            role: 'assistant',
            content: t().slashAgent.updateAllUpToDate,
          },
        };
      }
      const lines: string[] = [];
      for (const { inst } of updatable) {
        const r = await deps.installer.install(inst.name, registry);
        if (r.ok) {
          lines.push(`- ✅ **${r.name}** ${inst.version} → ${r.version}`);
        } else if (r.code === 'ALREADY_INSTALLED') {
          lines.push(fmt(t().slashAgent.updateAllItemUpToDate, { name: inst.name }));
        } else {
          lines.push(`- ❌ **${inst.name}** ${r.message}`);
        }
      }
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: fmt(t().slashAgent.updateAllDone, {
            count: updatable.length,
            lines: lines.join('\n'),
          }),
        },
      };
    }

    // 指定名称：复用 installer.install 的 update 语义（版本落后覆盖 / 已最新 ALREADY_INSTALLED）
    if (cmd.name !== undefined) {
      const result = await deps.installer.install(cmd.name);
      if (result.ok) {
        return {
          handled: true,
          message: {
            role: 'assistant',
            content: fmt(t().slashAgent.updateOk, {
              name: result.name,
              version: result.version,
              action: result.action,
            }),
          },
        };
      }
      if (result.code === 'ALREADY_INSTALLED') {
        return {
          handled: true,
          message: {
            role: 'assistant',
            content: fmt(t().slashAgent.updateUpToDate, { name: cmd.name }),
          },
        };
      }
      return {
        handled: true,
        message: { role: 'assistant', content: `❌ ${result.message}` },
      };
    }

    // 无参数：列出所有可更新 Agent
    const registry = await (deps.fetchRegistry ?? fetchMarketRegistry)();
    if (registry === null) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: t().slashAgent.registryUnreachable,
        },
      };
    }
    const installed = deps.installer.listInstalled();
    const updatable = installed
      .map((a) => {
        const item = registry.agents.find((x) => x.name === a.name);
        return item !== undefined && compareVersion(item.version, a.version) > 0
          ? { name: a.name, from: a.version, to: item.version }
          : undefined;
      })
      .filter((x): x is { name: string; from: string; to: string } => x !== undefined);

    if (updatable.length === 0) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: t().slashAgent.updateListUpToDate,
        },
      };
    }
    const lines = updatable.map((u) => `- **${u.name}** ${u.from} → ${u.to}`);
    return {
      handled: true,
      message: {
        role: 'assistant',
        content: fmt(t().slashAgent.updateListAvailable, {
          count: updatable.length,
          lines: lines.join('\n'),
        }),
      },
    };
  }

  // ── /agent promote <skill> ──
  if (cmd.type === 'promote') {
    if (deps.loader === undefined) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: t().slashAgent.promoteNoLoader,
        },
      };
    }
    // 每次执行前刷新技能列表，支持运行时新增技能
    deps.loader.loadAll(process.cwd());
    const result = promoteSkill({
      skillName: cmd.skillName,
      loader: deps.loader,
      registry: deps.registry,
      installDir: deps.installDir,
    });
    if (result.ok) {
      return {
        handled: true,
        message: {
          role: 'assistant',
          content: fmt(t().slashAgent.promoteOk, {
            name: result.name,
            version: result.version,
            dir: result.dir,
          }),
        },
      };
    }
    return {
      handled: true,
      message: { role: 'assistant', content: `❌ ${result.message}` },
    };
  }

  return { handled: false };
}

// ── 列表格式化 ──────────────────────────────────────────────

/** 组装 /agent list 展示文本：内置 Agent（随 ConcertoAI 分发）+ 已安装外部 Agent。 */
export function formatAgentList(deps: AgentCommandDeps): string {
  const builtin = deps.builtinItems ?? BUILTIN_AGENT_ITEMS;
  const installed = deps.installer.listInstalled();

  const builtinLines = builtin.map((b) => {
    const perms = b.permissions.map((p) => p.tool).join(', ');
    return fmt(t().slashAgent.builtinItem, {
      name: b.name,
      version: b.version,
      description: b.description,
      perms,
    });
  });

  const sections: string[] = [
    fmt(t().slashAgent.listBuiltinSection, {
      count: builtin.length,
      lines: builtinLines.join('\n'),
    }),
  ];

  if (installed.length > 0) {
    const installedLines = installed.map((a) => formatInstalledLine(a));
    sections.push(
      fmt(t().slashAgent.listInstalledSection, {
        count: installed.length,
        lines: installedLines.join('\n'),
      }),
    );
  } else {
    sections.push(t().slashAgent.listInstalledNone);
  }

  sections.push(t().slashAgent.listHint);
  return sections.join('\n\n');
}

/**
 * 带版本对比的 /agent list（v3.2 M5 / T5.4）：
 * 已安装外部 Agent 与注册表最新版本对比，落后标注「↑ 可更新到 <latest>」、最新标注「最新」。
 * 注册表中已下架的 Agent 不标注（维持原样展示）。
 */
export function formatAgentListWithLatest(
  deps: AgentCommandDeps,
  registry: MarketRegistry,
): string {
  const builtin = deps.builtinItems ?? BUILTIN_AGENT_ITEMS;
  const installed = deps.installer.listInstalled();

  const builtinLines = builtin.map((b) => {
    const perms = b.permissions.map((p) => p.tool).join(', ');
    return fmt(t().slashAgent.builtinItem, {
      name: b.name,
      version: b.version,
      description: b.description,
      perms,
    });
  });

  const sections: string[] = [
    fmt(t().slashAgent.listBuiltinSection, {
      count: builtin.length,
      lines: builtinLines.join('\n'),
    }),
  ];

  if (installed.length > 0) {
    const installedLines = installed.map((a) => {
      const item = registry.agents.find((x) => x.name === a.name);
      const status =
        item === undefined
          ? ''
          : compareVersion(item.version, a.version) > 0
            ? fmt(t().slashAgent.updatableStatus, { version: item.version })
            : t().slashAgent.latestStatus;
      const perms = a.def.permissions.map((p) => p.tool).join(', ');
      const time = new Date(a.installedAt).toLocaleString('zh-CN');
      return fmt(t().slashAgent.installedItemWithLatest, {
        name: a.name,
        version: a.version,
        status,
        perms,
        time,
      });
    });
    sections.push(
      fmt(t().slashAgent.listInstalledSection, {
        count: installed.length,
        lines: installedLines.join('\n'),
      }),
    );
  } else {
    sections.push(t().slashAgent.listInstalledNone);
  }

  sections.push(t().slashAgent.listHintWithUpdateAll);
  return sections.join('\n\n');
}

/** 格式化单个已安装 Agent 条目（含权限摘要与安装时间）。 */
function formatInstalledLine(a: InstalledAgent): string {
  const perms = a.def.permissions.map((p) => p.tool).join(', ');
  const time = new Date(a.installedAt).toLocaleString('zh-CN');
  return fmt(t().slashAgent.installedItem, {
    name: a.name,
    version: a.version,
    perms,
    time,
  });
}
