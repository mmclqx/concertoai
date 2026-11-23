import { describe, expect, it } from 'vitest';

import { fmt, zh } from '../../src/i18n/zh';
import { MAX_LOOP_TURNS, MAX_TURNS_CAP } from '../../src/loop/loop';

describe('fmt 占位符替换', () => {
  it('替换字符串占位符', () => {
    expect(fmt('模型调用失败：{message}', { message: 'timeout' })).toBe('模型调用失败：timeout');
  });

  it('替换数字占位符', () => {
    expect(fmt('已恢复会话 {id}（{count} 条消息）', { id: 'a-1', count: 3 })).toBe(
      '已恢复会话 a-1（3 条消息）',
    );
  });

  it('缺失参数保留原占位符', () => {
    expect(fmt('会话不存在: {id}', {})).toBe('会话不存在: {id}');
  });

  it('多处同名占位符全部替换', () => {
    expect(fmt('{name} 与 {name}', { name: 'x' })).toBe('x 与 x');
  });
});

describe('zh 文案表', () => {
  it('关键错误文案存在且含指引', () => {
    expect(zh.errors.noApiKey).toContain('DEEPSEEK_API_KEY');
    expect(zh.errors.loopMaxTurns).toContain('轮上限');
  });

  it('轮数上限文案与实际常量一致（改常量不漂移）', () => {
    // 帮助与报错都必须说出**解析器真正接受的**范围：范围写 1-100 而代码收 500，
    // 用户会以为 200 非法（见 AGENTS「常量/默认值同步」）。
    expect(zh.cli.maxTurns.description).toContain(`1-${MAX_TURNS_CAP}`);
    expect(zh.cli.maxTurns.invalid).toContain(`1-${MAX_TURNS_CAP}`);
    expect(zh.cli.maxTurns.description).toContain(String(MAX_LOOP_TURNS));
  });

  it('审批框文案齐全', () => {
    expect(zh.approval.editTitle).toBe('编辑文件');
    expect(zh.approval.shellTitle).toBe('执行命令');
    expect(zh.approval.confirm).toContain('y');
    expect(zh.approval.reject).toContain('n');
  });

  it('输入框与状态条文案存在', () => {
    expect(zh.prompt.placeholder).toContain('Enter');
    expect(zh.status.cost).toBe('成本');
    // v5.6 候选 3 ①（甲方案）：`¥` 收进模板、`yuan` 键删除。
    // 断言**行为**（给定 cost ⇒ 渲染成什么）而不是抄一份字面量：
    // 产品改措辞时这里不该假红，但「多拼一个单位」必须真红。
    expect(fmt(zh.status.costValue, { cost: '1.2345' })).toBe('¥1.2345');
  });
});
