import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  GENUI_PLAIN_PROMPT_NOTE,
  GENUI_PROMPT_END,
  GENUI_PROMPT_START,
  GENUI_PROMPT_TEXT,
  GENUI_PROMPT_TOOL_START,
  GENUI_PROMPT_VERSION,
  GENUI_PROMPT_V44_START,
  GENUI_PROMPT_V44_TEXT,
  GENUI_PROMPT_TOOL_V44_START,
  GENUI_TOOL_PROMPT_V44_TEXT,
  GENUI_PROMPT_V43_START,
  GENUI_PROMPT_V43_TEXT,
  GENUI_PROMPT_TOOL_V43_START,
  GENUI_TOOL_PROMPT_V43_TEXT,
  GENUI_PROMPT_V42_START,
  GENUI_PROMPT_V42_TEXT,
  GENUI_PROMPT_TOOL_V42_START,
  GENUI_TOOL_PROMPT_V42_TEXT,
  GENUI_PROMPT_V41_START,
  GENUI_PROMPT_V41_TEXT,
  GENUI_PROMPT_TOOL_V41_START,
  GENUI_TOOL_PROMPT_V41_TEXT,
  GENUI_PROMPT_V40_START,
  GENUI_PROMPT_V40_TEXT,
  GENUI_PROMPT_TOOL_V40_START,
  GENUI_TOOL_PROMPT_V40_TEXT,
  GENUI_PROMPT_V32_TEXT,
  GENUI_TOOL_PROMPT_TEXT,
  GENUI_TOOL_PROMPT_V32_TEXT,
  GENUI_PROMPT_V31_TEXT,
  GENUI_TOOL_PROMPT_V31_TEXT,
  GENUI_PROMPT_V30_START,
  GENUI_PROMPT_TOOL_V30_START,
  GENUI_PROMPT_V30_TEXT,
  GENUI_TOOL_PROMPT_V30_TEXT,
  GENUI_REPAIR_DETAIL_END,
  GENUI_REPAIR_DETAIL_START,
  SHORT_REPAIR_TRIGGER_TEXT,
  appendGenuiPrompt,
  describeGenuiDraftPrompt,
  getGenuiPromptTextForMode,
  hasGenuiPrompt,
  mergeRepairDetails,
  stripGenuiPrompt,
} from '../../src/content/prompt';
import { parseGenui } from '../../src/protocol/validate';

/**
 * 阶段 7：默认增强提示词是用户可见文本，必须可识别、可去重、不改动原草稿，
 * 并且只描述扩展真实支持的 v5 协议能力（含语义模型与函数曲线系列）。
 */

const USER_DRAFT = '帮我算一下每月能存多少钱';

describe('默认增强提示词', () => {
  it('保留旧版提示词的原文，避免把未编辑草稿当成用户修改', () => {
    const hash = (value: string) => createHash('sha256').update(value).digest('hex');
    expect(hash(GENUI_PROMPT_V31_TEXT)).toBe('668c3181f9a238768f2d2ed807b117c97e809727979cb7f8916b9aa27b132bb3');
    expect(hash(GENUI_TOOL_PROMPT_V31_TEXT)).toBe('c818f37eadcbf63a18190d0286f315bedfcca11cf51a4d4b4716ba81ad630d63');
    expect(hash(GENUI_PROMPT_V41_TEXT)).toBe('46846af88b3aa4def83f6ab67ac9209cab6c8388bb8694fa961e96f3b0c444d6');
    expect(hash(GENUI_TOOL_PROMPT_V41_TEXT)).toBe('9c6f8375781dba70209f63556e6851111b125ad4e9d00f55b211abd17afd3dc4');
    expect(hash(GENUI_PROMPT_V42_TEXT)).toBe('f712f7a7def8b7c0c9a1f440cfde93037b646ba295cd7a338990eb9c07ada2b4');
    expect(hash(GENUI_TOOL_PROMPT_V42_TEXT)).toBe('5371993d9bc04436479ba27c38b54f915f64fa712663925729127b4b7f0f687b');
    expect(hash(GENUI_PROMPT_V43_TEXT)).toBe('fa138fb49d13ca6eb3da9932ebc104ec1275b57c9ac60e814e2bf503f51a26cd');
    expect(hash(GENUI_TOOL_PROMPT_V43_TEXT)).toBe('909621db19300f2e7db8f66454eb0f6f7c381eb8e405c2f7a6460cea561b6671');
    expect(hash(GENUI_PROMPT_V44_TEXT)).toBe('cc187ca7c1ca10833e80e5875bd69de135b4b072a8e2871b1cc893a888f109ec');
    expect(hash(GENUI_TOOL_PROMPT_V44_TEXT)).toBe('3cd836de23d143f264d352c2bfb12342bf3e1d195c430bf28dab89da37260e5f');
    for (const text of [
      GENUI_PROMPT_V31_TEXT,
      GENUI_TOOL_PROMPT_V31_TEXT,
      GENUI_PROMPT_V41_TEXT,
      GENUI_TOOL_PROMPT_V41_TEXT,
      GENUI_PROMPT_V42_TEXT,
      GENUI_TOOL_PROMPT_V42_TEXT,
      GENUI_PROMPT_V43_TEXT,
      GENUI_TOOL_PROMPT_V43_TEXT,
      GENUI_PROMPT_V44_TEXT,
      GENUI_TOOL_PROMPT_V44_TEXT,
    ]) {
      expect(describeGenuiDraftPrompt(`${USER_DRAFT}\n\n${text}`).kind).toBe('intact');
      expect(appendGenuiPrompt(`${USER_DRAFT}\n\n${text}`).inserted).toBe(false);
      expect(describeGenuiDraftPrompt(`${USER_DRAFT}\n\n${text}修改`).kind).toBe('edited');
    }
  });

  it('版本化标记与完整文本首尾一致', () => {
    expect(GENUI_PROMPT_VERSION).toBe('4.5');
    expect(GENUI_PROMPT_START).toContain(`v${GENUI_PROMPT_VERSION}`);
    expect(GENUI_PROMPT_TEXT.startsWith(GENUI_PROMPT_START)).toBe(true);
    expect(GENUI_PROMPT_TEXT.endsWith(GENUI_PROMPT_END)).toBe(true);
    expect(hasGenuiPrompt(GENUI_PROMPT_TEXT)).toBe(true);
  });

  it('明确 section/columns 组合原则与容器可用宽度自适应说明', () => {
    expect(GENUI_PROMPT_TEXT).toContain('通过标题与留白组织逻辑分组');
    expect(GENUI_PROMPT_TEXT).toContain('按卡片实际宽度自动切换并列或单列');
    expect(GENUI_PROMPT_TEXT).toContain('推荐把可调参数与核心结果放 2 列并列对照');
    expect(GENUI_PROMPT_TEXT).toContain('关键说明、警告与假设保持直接可见');
  });

  it('只把显式 primary 描述为展示强调', () => {
    expect(GENUI_PROMPT_TEXT).toContain('emphasis 只标核心 1–2 个 primary');
  });

  it('包含真实协议的核心组件、绑定、运算与限制说明', () => {
    const required = [
      'version',
      'state',
      'derived',
      'models',
      'budget',
      'cost',
      'preference',
      'explain',
      '"model"',
      'elements',
      'number',
      'select',
      'slider',
      'number-input',
      'value',
      'emphasis',
      'primary',
      'visibleIf',
      'section',
      'columns',
      'chart',
      'smooth',
      'function',
      '"op":"x"',
      '"zero"',
      'table',
      'add',
      'subtract',
      'multiply',
      'divide',
      '64KiB',
    ];
    for (const token of required) expect(GENUI_PROMPT_TEXT).toContain(token);
    expect(GENUI_PROMPT_TEXT).toContain('"initialSort"');
    expect(GENUI_PROMPT_TEXT).toContain('"selectable"');
    expect(GENUI_PROMPT_TEXT).toContain('不能写 direction');
    expect(GENUI_PROMPT_TEXT).toContain('elements 必填，且至少包含 1 个元素');
    expect(GENUI_PROMPT_TEXT).toContain('不要为了展示而强行生成界面');
    expect(GENUI_PROMPT_TEXT).toContain('可见');
  });

  it('空草稿不追加，已有提示词不重复追加', () => {
    expect(appendGenuiPrompt('')).toEqual({ value: '', inserted: false, userLength: 0 });
    expect(appendGenuiPrompt('  \n  ')).toEqual({
      value: '  \n  ',
      inserted: false,
      userLength: 5,
    });

    const first = appendGenuiPrompt(USER_DRAFT);
    expect(first.inserted).toBe(true);
    expect(first.userLength).toBe(USER_DRAFT.length);
    expect(first.value.startsWith(USER_DRAFT)).toBe(true);
    expect(first.value).toContain(GENUI_PROMPT_TEXT);

    const second = appendGenuiPrompt(first.value);
    expect(second.inserted).toBe(false);
    expect(second.value).toBe(first.value);
  });

  it('用户草稿逐字节保留，只在末尾按需补换行', () => {
    for (const draft of ['abc', 'abc\n', 'abc\n\n', '  草稿  ']) {
      const result = appendGenuiPrompt(draft);
      expect(result.inserted).toBe(true);
      expect(result.value.startsWith(draft)).toBe(true);
      expect(result.value.slice(result.userLength)).toContain(GENUI_PROMPT_START);
    }
  });

  it('提示词中的示例是合法 v5 文档，可被本地协议直接解析', () => {
    const match = /```genui\n([\s\S]*?)\n```/.exec(GENUI_PROMPT_TEXT);
    expect(match).not.toBeNull();
    const example = parseGenui(match?.[1] ?? '');
    expect(example).toMatchObject({ ok: true });
    if (example.ok) {
      expect(example.document.version).toBe(5);
      expect(example.document.elements.length).toBeGreaterThan(0);
    }
  });
});

describe('issue7 本轮模式变体', () => {
  const NL = String.fromCharCode(10);
  const OPEN = '```genui' + NL;
  const CLOSE = NL + '```';

  function parseFirstExample(text: string): ReturnType<typeof parseGenui> {
    const startIdx = text.indexOf(OPEN);
    expect(startIdx).toBeGreaterThanOrEqual(0);
    const endIdx = text.indexOf(CLOSE, startIdx + OPEN.length);
    expect(endIdx).toBeGreaterThan(startIdx);
    return parseGenui(text.slice(startIdx + OPEN.length, endIdx));
  }

  it('auto 默认文本、tool 文本与 plain 说明按模式取值', () => {
    expect(getGenuiPromptTextForMode('auto')).toBe(GENUI_PROMPT_TEXT);
    expect(getGenuiPromptTextForMode('tool')).toBe(GENUI_TOOL_PROMPT_TEXT);
    expect(getGenuiPromptTextForMode('plain')).toBeNull();
    expect(GENUI_PLAIN_PROMPT_NOTE).toContain('普通回答');
    expect(GENUI_PLAIN_PROMPT_NOTE).toContain('不会在后台附加');
  });

  it('tool 文本独立标记，且与 auto 逐字节共享协议主体', () => {
    expect(GENUI_TOOL_PROMPT_TEXT.startsWith(GENUI_PROMPT_TOOL_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_TEXT.endsWith(GENUI_PROMPT_END)).toBe(true);
    expect(hasGenuiPrompt(GENUI_TOOL_PROMPT_TEXT)).toBe(true);
    const sharedTail = (text: string): string => text.slice(text.indexOf('内容分工'));
    // 只有第一段表达策略不同；协议主体（内容分工→结束标记）逐字节一致。
    expect(sharedTail(GENUI_TOOL_PROMPT_TEXT)).toBe(sharedTail(GENUI_PROMPT_TEXT));
    expect(GENUI_TOOL_PROMPT_TEXT).toContain('本轮回答工具');
    expect(GENUI_TOOL_PROMPT_TEXT).toContain('不要硬造界面');
    expect(GENUI_PROMPT_TEXT).not.toContain('本轮回答工具');
  });

  it('tool 模式按标记追加且可去重；auto/tool 文本互不重复', () => {
    const toolFirst = appendGenuiPrompt(USER_DRAFT, 'tool');
    expect(toolFirst.inserted).toBe(true);
    expect(toolFirst.userLength).toBe(USER_DRAFT.length);
    expect(toolFirst.value.startsWith(USER_DRAFT)).toBe(true);
    expect(toolFirst.value).toContain(GENUI_TOOL_PROMPT_TEXT);

    expect(appendGenuiPrompt(toolFirst.value, 'tool').inserted).toBe(false);
    expect(appendGenuiPrompt(toolFirst.value, 'auto').inserted).toBe(false);

    const autoFirst = appendGenuiPrompt(USER_DRAFT, 'auto');
    expect(appendGenuiPrompt(autoFirst.value, 'tool').inserted).toBe(false);

    const toolSuffix = toolFirst.value.slice(USER_DRAFT.length);
    expect(toolSuffix).toContain(GENUI_PROMPT_TOOL_START);
    expect(toolSuffix).toContain(GENUI_PROMPT_END);
  });

  it('plain 模式不追加任何文本', () => {
    for (const draft of ['', USER_DRAFT, USER_DRAFT + NL]) {
      const result = appendGenuiPrompt(draft, 'plain');
      expect(result.inserted).toBe(false);
      expect(result.value).toBe(draft);
      expect(hasGenuiPrompt(result.value)).toBe(false);
    }
  });

  it('tool 文本中的示例同样可被本地协议解析', () => {
    const example = parseFirstExample(GENUI_TOOL_PROMPT_TEXT);
    expect(example).toMatchObject({ ok: true });
    if (example.ok) {
      expect(example.document.version).toBe(5);
      expect(example.document.elements.length).toBeGreaterThan(0);
    }
  });
});

describe('issue7 草稿说明识别', () => {
  const NL = String.fromCharCode(10);
  const SEP = NL + NL;

  it('无标记时报 none', () => {
    expect(describeGenuiDraftPrompt('随便写的内容')).toEqual({ kind: 'none' });
    expect(describeGenuiDraftPrompt('')).toEqual({ kind: 'none' });
  });

  it('末尾是完整 auto/tool 文本时报 intact，并给出尾部内容', () => {
    const auto = describeGenuiDraftPrompt(`草稿${SEP}${GENUI_PROMPT_TEXT}`);
    expect(auto.kind).toBe('intact');
    expect(auto.suffix).toBe(GENUI_PROMPT_TEXT);
    expect(auto.start).toBe(GENUI_PROMPT_START);

    const tool = describeGenuiDraftPrompt(`草稿${SEP}${GENUI_TOOL_PROMPT_TEXT}`);
    expect(tool.kind).toBe('intact');
    expect(tool.suffix).toBe(GENUI_TOOL_PROMPT_TEXT);
    expect(tool.start).toBe(GENUI_PROMPT_TOOL_START);
  });

  it('说明在中间但不完整时报 edited', () => {
    const edited = describeGenuiDraftPrompt(`草稿${SEP}${GENUI_PROMPT_TEXT.slice(0, 80)}`);
    expect(edited.kind).toBe('edited');
    expect(edited.start).toBe(GENUI_PROMPT_START);

    const toolEdited = describeGenuiDraftPrompt(`草稿${SEP}${GENUI_TOOL_PROMPT_TEXT}尾注`);
    expect(toolEdited.kind).toBe('edited');
    expect(toolEdited.start).toBe(GENUI_PROMPT_TOOL_START);
  });
});

describe('旧版 v3.0 兼容草稿识别与平滑切换', () => {
  const NL = String.fromCharCode(10);
  const SEP = NL + NL;

  it('旧版 v3.0 auto 与 tool 说明均能被 hasGenuiPrompt 正确识别', () => {
    expect(hasGenuiPrompt(GENUI_PROMPT_V30_TEXT)).toBe(true);
    expect(hasGenuiPrompt(GENUI_TOOL_PROMPT_V30_TEXT)).toBe(true);
    expect(hasGenuiPrompt(`草稿${SEP}${GENUI_PROMPT_V30_START}`)).toBe(true);
    expect(hasGenuiPrompt(`草稿${SEP}${GENUI_PROMPT_TOOL_V30_START}`)).toBe(true);
  });

  it('草稿包含旧版 v3.0 说明（无论完整还是已编辑）时不重复追加 v3.1', () => {
    const intactV30Draft = `${USER_DRAFT}${SEP}${GENUI_PROMPT_V30_TEXT}`;
    const autoResult = appendGenuiPrompt(intactV30Draft, 'auto');
    expect(autoResult.inserted).toBe(false);
    expect(autoResult.value).toBe(intactV30Draft);

    const toolResult = appendGenuiPrompt(intactV30Draft, 'tool');
    expect(toolResult.inserted).toBe(false);
    expect(toolResult.value).toBe(intactV30Draft);

    const intactV30ToolDraft = `${USER_DRAFT}${SEP}${GENUI_TOOL_PROMPT_V30_TEXT}`;
    expect(appendGenuiPrompt(intactV30ToolDraft, 'auto').inserted).toBe(false);
    expect(appendGenuiPrompt(intactV30ToolDraft, 'tool').inserted).toBe(false);

    const editedV30Draft = `${USER_DRAFT}${SEP}${GENUI_PROMPT_V30_TEXT.slice(0, 100)}`;
    expect(appendGenuiPrompt(editedV30Draft, 'auto').inserted).toBe(false);
    expect(appendGenuiPrompt(editedV30Draft, 'tool').inserted).toBe(false);
  });

  it('完整 v3.0 自动模式与工具模式提示词识别为 intact，并提供精确后缀', () => {
    const autoInfo = describeGenuiDraftPrompt(`${USER_DRAFT}${SEP}${GENUI_PROMPT_V30_TEXT}`);
    expect(autoInfo.kind).toBe('intact');
    expect(autoInfo.suffix).toBe(GENUI_PROMPT_V30_TEXT);
    expect(autoInfo.start).toBe(GENUI_PROMPT_V30_START);

    const toolInfo = describeGenuiDraftPrompt(`${USER_DRAFT}${SEP}${GENUI_TOOL_PROMPT_V30_TEXT}`);
    expect(toolInfo.kind).toBe('intact');
    expect(toolInfo.suffix).toBe(GENUI_TOOL_PROMPT_V30_TEXT);
    expect(toolInfo.start).toBe(GENUI_PROMPT_TOOL_V30_START);
  });

  it('被用户修改过的 v3.0 提示词识别为 edited，保护用户编辑不被误覆盖', () => {
    const editedAuto = describeGenuiDraftPrompt(`${USER_DRAFT}${SEP}${GENUI_PROMPT_V30_TEXT}用户补充要求`);
    expect(editedAuto.kind).toBe('edited');
    expect(editedAuto.start).toBe(GENUI_PROMPT_V30_START);

    const partialTool = describeGenuiDraftPrompt(`${USER_DRAFT}${SEP}${GENUI_TOOL_PROMPT_V30_TEXT.slice(0, 150)}`);
    expect(partialTool.kind).toBe('edited');
    expect(partialTool.start).toBe(GENUI_PROMPT_TOOL_V30_START);
  });
});


describe('v4.0 智能界面内联穿插协议提示词特性', () => {
  it('覆盖 7 种 w1 原子小组件语法与自然穿插引导', () => {
    expect(GENUI_PROMPT_TEXT).toContain('穿插排版');
    expect(GENUI_PROMPT_TEXT).toContain('1 到 3 个小组件');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"quiz"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"card"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"compare"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"checklist"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"slider"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"result"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"note"');
  });

  it('提示词中的所有示例代码块均能被 parseGenui 正确解析', () => {
    const regex = /```genui\r?\n([\s\S]*?)\r?\n```/g;
    const blocks: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(GENUI_PROMPT_TEXT)) !== null) {
      blocks.push(match[1]);
    }
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    for (const block of blocks) {
      const parsed = parseGenui(block);
      expect(parsed.ok).toBe(true);
    }
  });
});

describe('v4.1 / v4.2 内联组件、回流表单与历史版本兼容', () => {
  it('新增 timeline/spoiler/poll 与 v4.2 form 语法、双交互及回流约束', () => {
    expect(GENUI_PROMPT_TEXT).toContain('"w":"timeline"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"spoiler"');
    expect(GENUI_PROMPT_TEXT).toContain('"w":"poll"');
    expect(GENUI_PROMPT_TEXT).toContain('演进脉络与故障时序配 timeline');

    expect(GENUI_PROMPT_START).toContain(`v${GENUI_PROMPT_VERSION}`);
    expect(GENUI_PROMPT_TOOL_START).toContain(`v${GENUI_PROMPT_VERSION}`);
    expect(GENUI_PROMPT_TEXT).toContain('**本地交互**');
    expect(GENUI_PROMPT_TEXT).toContain('**回流交互**');
    expect(GENUI_PROMPT_TEXT).toContain('每次回答最多 1 个 form');
    expect(GENUI_PROMPT_TEXT).toContain('- 回流表单 form:');
    expect(GENUI_PROMPT_TEXT).toContain('测验和批改类**不写 default**');
    expect(GENUI_PROMPT_TEXT).toContain('不要再生成同一个 form');
    expect(GENUI_PROMPT_TEXT).toContain('"w": "form"');
    expect(GENUI_PROMPT_TEXT.includes('"highlight": "方案B"')).toBe(false);

    expect(GENUI_TOOL_PROMPT_TEXT).toContain('每次回答最多 1 个 form');
    expect(GENUI_TOOL_PROMPT_TEXT).toContain('- 回流表单 form:');
    expect(GENUI_TOOL_PROMPT_TEXT).toContain('不要再生成同一个 form');
  });

  it('v4.3 compare 新增 selectable 语法与取值规则，v4.2 文本不含', () => {
    for (const text of [GENUI_PROMPT_TEXT, GENUI_TOOL_PROMPT_TEXT]) {
      expect(text).toContain('"selectable":true|false?');
      expect(text).toContain('compare 规则：');
      expect(text).toContain('三个及以上名称的关系定位必须给 card + compare 谱系');
      expect(text).toContain('绝不写 highlight');
    }
    for (const text of [GENUI_PROMPT_V42_TEXT, GENUI_TOOL_PROMPT_V42_TEXT]) {
      expect(text.includes('"selectable":true|false?')).toBe(false);
      expect(text.includes('compare 规则：')).toBe(false);
    }
    expect(GENUI_PROMPT_V42_TEXT.startsWith(GENUI_PROMPT_V42_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_V42_TEXT.startsWith(GENUI_PROMPT_TOOL_V42_START)).toBe(true);
    expect(GENUI_PROMPT_V43_TEXT.startsWith(GENUI_PROMPT_V43_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_V43_TEXT.startsWith(GENUI_PROMPT_TOOL_V43_START)).toBe(true);

    // v4.4 新增 copy/flow/formula/vectors/minLabel 语法，v4.3 不含
    for (const text of [GENUI_PROMPT_TEXT, GENUI_TOOL_PROMPT_TEXT]) {
      expect(text).toContain('"w":"copy"');
      expect(text).toContain('"w":"flow"');
      expect(text).toContain('"kind":"formula"');
      expect(text).toContain('"vectors"');
      expect(text).toContain('"minLabel"');
    }
    expect(GENUI_PROMPT_V43_TEXT.includes('"w":"copy"')).toBe(false);
    expect(GENUI_PROMPT_V43_TEXT.includes('"w":"flow"')).toBe(false);
  });

  it('v4.0 与 v4.1 完整文本逐字保留且仍可识别为未编辑草稿', () => {
    expect(GENUI_PROMPT_V40_TEXT.includes('"w":"timeline"')).toBe(false);
    expect(GENUI_PROMPT_V40_TEXT.startsWith(GENUI_PROMPT_V40_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_V40_TEXT.startsWith(GENUI_PROMPT_TOOL_V40_START)).toBe(true);

    expect(GENUI_PROMPT_V41_TEXT.includes('- 回流表单 form:')).toBe(false);
    expect(GENUI_PROMPT_V41_TEXT.startsWith(GENUI_PROMPT_V41_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_V41_TEXT.startsWith(GENUI_PROMPT_TOOL_V41_START)).toBe(true);

    for (const legacyText of [
      GENUI_PROMPT_V40_TEXT,
      GENUI_TOOL_PROMPT_V40_TEXT,
      GENUI_PROMPT_V41_TEXT,
      GENUI_TOOL_PROMPT_V41_TEXT,
      GENUI_PROMPT_V42_TEXT,
      GENUI_TOOL_PROMPT_V42_TEXT,
      GENUI_PROMPT_V43_TEXT,
      GENUI_TOOL_PROMPT_V43_TEXT,
      GENUI_PROMPT_V44_TEXT,
      GENUI_TOOL_PROMPT_V44_TEXT,
    ]) {
      expect(describeGenuiDraftPrompt(`${USER_DRAFT}\n\n${legacyText}`).kind).toBe('intact');
      expect(hasGenuiPrompt(legacyText)).toBe(true);
    }

    // v4.4 完整文本逐字保留，且仍带 copy/flow 语法
    expect(GENUI_PROMPT_V44_TEXT.startsWith(GENUI_PROMPT_V44_START)).toBe(true);
    expect(GENUI_TOOL_PROMPT_V44_TEXT.startsWith(GENUI_PROMPT_TOOL_V44_START)).toBe(true);
    expect(GENUI_PROMPT_V44_TEXT.includes('"w":"copy"')).toBe(true);
    expect(GENUI_PROMPT_V44_TEXT.includes('"w":"flow"')).toBe(true);
    expect(hasGenuiPrompt(GENUI_PROMPT_TEXT)).toBe(true);
    expect(hasGenuiPrompt(GENUI_TOOL_PROMPT_TEXT)).toBe(true);
  });
});

describe('v4.5 精简协议与批改开放', () => {
  it('新增三选一门控，明确纯文字、穿插小组件与综合看板的分流', () => {
    expect(GENUI_PROMPT_TEXT).toContain('先判断本轮类型');
    expect(GENUI_PROMPT_TEXT).toContain('只用普通文字');
    expect(GENUI_PROMPT_TEXT).toContain('1 到 3 个小组件');
    expect(GENUI_PROMPT_TEXT).toContain('综合看板');
  });

  it('quiz 开放 grade:"model" 批改形态，并禁止泄露本地答案', () => {
    for (const text of [GENUI_PROMPT_TEXT, GENUI_TOOL_PROMPT_TEXT]) {
      expect(text).toContain('"grade":"model"');
      expect(text).toContain('不要写 answer/explain');
      expect(text).toContain('"questions"');
    }
  });

  it('补充 JSON 中文引号避坑与本地公式渲染说明', () => {
    for (const text of [GENUI_PROMPT_TEXT, GENUI_TOOL_PROMPT_TEXT]) {
      expect(text).toContain('字符串里的中文引号用「」或“”');
      expect(text).toContain('不要未转义的英文双引号');
      expect(text).toContain('$$');
    }
  });

  it('显式说明表达式不支持乘方与对数，含幂公式改用表格或文字', () => {
    expect(GENUI_PROMPT_TEXT).toContain('没有乘方/开方/对数/三角函数');
    expect(GENUI_PROMPT_TEXT).toContain('含幂运算的公式改用 table 或文字');
  });

  it('首段对普通问答给出强拦截，明确跳过全部组件', () => {
    expect(GENUI_PROMPT_TEXT).toContain('跳过下方所有组件');
    expect(GENUI_PROMPT_TEXT).toContain('简短二元概念问答');
    expect(GENUI_PROMPT_TEXT).toContain('泛泛开放的个人建议');
    expect(GENUI_PROMPT_TEXT).not.toContain('概念解释后配');
  });

  it('补回模型标量键清单，并约束 explain 只在 models 非空时可用', () => {
    for (const token of [
      'income/expenses/balance/overspend/usage/itemCount',
      'horizon/planCount/lowestTotalCost/lowestUnitCost',
      'candidateCount/eligibleCount/rankedCount/topScore/weightTotal/dimensionCount',
    ]) {
      expect(GENUI_PROMPT_TEXT).toContain(token);
    }
    expect(GENUI_PROMPT_TEXT).toContain('仅在 models 非空时可用');
    expect(GENUI_PROMPT_TEXT).toContain('model 必须引用已声明的 model id');
  });

  it('把滑块元素与数值项的标签字段分开，避免防串味失败', () => {
    expect(GENUI_PROMPT_TEXT).toContain('slider 元素只写 kind 与 bind');
    expect(GENUI_PROMPT_TEXT).toContain('minLabel/maxLabel 属于 state 数值项');
    expect(GENUI_PROMPT_TEXT).toContain('不要放不联动的写死静态图');
  });

  it('写死批改场景：只输出 1 个 quiz(grade:"model")，禁止本地判分与纯文本出题', () => {
    expect(GENUI_PROMPT_TEXT).toContain('用户的选择不会传回给你');
    expect(GENUI_PROMPT_TEXT).toContain('禁止纯文本出题');
    expect(GENUI_PROMPT_TEXT).toContain('禁止带 answer/explain 的本地 quiz');
    expect(GENUI_PROMPT_TEXT).toContain('仅输出 1 个 quiz(grade:"model")');
    expect(GENUI_PROMPT_TEXT).toContain('不要再补第二个批改块或 form');
    expect(GENUI_PROMPT_TEXT).toContain('用户要求你批改时必选');
  });

  it('澄清缺口改为文末 1 个 form，而不是文字反问句', () => {
    expect(GENUI_PROMPT_TEXT).toContain('不要写文字反问句');
    expect(GENUI_PROMPT_TEXT).toContain('直接把这些维度做成文末 1 个 form');
  });

  it('三方及以上概念谱系对照一律 selectable:false，保住 D06 又不误伤普通问答', () => {
    expect(GENUI_PROMPT_TEXT).toContain('三方及以上的概念、品牌、层级谱系对照');
  });

  it('恢复数学与向量图解的触发语境', () => {
    expect(GENUI_PROMPT_TEXT).toContain('items[].math');
    expect(GENUI_PROMPT_TEXT).toContain('result.formula');
    expect(GENUI_PROMPT_TEXT).toContain('画受控图解');
    expect(GENUI_PROMPT_TEXT).toContain('series 可空，空则须给 vectors 或 annotations，禁发空图');
  });

  it('穿插小组件范围要覆盖清单、对比、测算与图解，且不受①限制', () => {
    expect(GENUI_PROMPT_TEXT).toContain('不要退回纯文字或 Markdown 表格');
    expect(GENUI_PROMPT_TEXT).toContain('流程梳理');
    expect(GENUI_PROMPT_TEXT).toContain('不受①限制');
  });

  it('穿插小组件范围细化为可识别的触发条件', () => {
    for (const token of [
      '测算与成本对比',
      '多方案选型或三方及以上的概念、品牌、层级谱系对照',
      '数学公式与图解',
    ]) {
      expect(GENUI_PROMPT_TEXT).toContain(token);
    }
  });

  it('补上 filters 形状与括号配对的避坑提示', () => {
    expect(GENUI_PROMPT_TEXT).toContain('"filters"?:');
    expect(GENUI_PROMPT_TEXT).toContain('"dimension":"维度id"');
    expect(GENUI_PROMPT_TEXT).toContain('别套一层 "id"');
    expect(GENUI_PROMPT_TEXT).toContain('每个块写完核对括号配对');
  });

  it('已有足够参数时直接给结果与界面，不再用 form 索要偏好', () => {
    expect(GENUI_PROMPT_TEXT).toContain('已给足参数，或清单/测算/对比/讲解/概念对照能作答时');
    expect(GENUI_PROMPT_TEXT).toContain('严禁文末再附 form 或索要偏好');
    expect(GENUI_PROMPT_TEXT).toContain('每次回答最多 1 个 form');
    expect(GENUI_PROMPT_TEXT).toContain('收齐，不要只给泛泛方案');
  });

  it('堵住三类 schema 踩坑：table 无 caption、columns 至少 2 列、unit 不填空串', () => {
    expect(GENUI_PROMPT_TEXT).toContain('table 也没有 caption');
    expect(GENUI_PROMPT_TEXT).toContain('columns 只含 kind 与 columns 且至少 2 列');
    expect(GENUI_PROMPT_TEXT).toContain('多写即非法');
    expect(GENUI_PROMPT_TEXT).toContain('unit 与 minLabel/maxLabel 别填空串');
    expect(GENUI_PROMPT_TEXT).toContain('没有就整条省略');
  });

  it('补两处实测踩坑：chart domain 必须是对象、可复制模板必须用 copy 块', () => {
    expect(GENUI_PROMPT_TEXT).toContain('domain 必须是 {"start","end"} 对象，不能写数组');
    expect(GENUI_PROMPT_TEXT).toContain('要可复制粘贴的模板必须用它');
  });

  it('批改题不受强拦截限制，且多道小题只放在同一个 questions 里', () => {
    expect(GENUI_PROMPT_TEXT).toContain('不受①限制');
    expect(GENUI_PROMPT_TEXT).toContain('多题同一个 questions');
  });

  it('泛泛生活建议即使讲条理也不插 checklist', () => {
    expect(GENUI_PROMPT_TEXT).toContain('泛泛开放的个人建议');
    expect(GENUI_PROMPT_TEXT).toContain('用户要「清单」「检查项」时必须用它');
  });

  it('堵住 r5 实测的其余踩坑：单 fence 单对象、函数曲线不带 smooth、derived 每节点都要 op', () => {
    expect(GENUI_PROMPT_TEXT).toContain('一个 fence 只放 1 个 JSON 对象');
    expect(GENUI_PROMPT_TEXT).toContain('函数曲线只写 label 与 function');
    expect(GENUI_PROMPT_TEXT).toContain('每个节点都要有 op');
    expect(GENUI_PROMPT_TEXT).toContain('凑不满就放顶层');
    expect(GENUI_PROMPT_TEXT).toContain('必须真的输出该块');
  });

  it('堵住 r6 实测踩坑：samples 上限、caption 引号、数组元素完整对象、flow 不被 timeline 顶替', () => {
    expect(GENUI_PROMPT_TEXT).toContain('"samples"?:5–50');
    expect(GENUI_PROMPT_TEXT).toContain('caption、desc 同');
    expect(GENUI_PROMPT_TEXT).toContain('数组元素必须是完整对象');
    expect(GENUI_PROMPT_TEXT).toContain('长链表达式拆成多条 derived');
    expect(GENUI_PROMPT_TEXT).toContain('流程链路架构必须配 flow');
    expect(GENUI_PROMPT_TEXT).toContain('别用 timeline 顶替');
  });

  it('文末追问一律改成 form，含参函数题必须给交互', () => {
    expect(GENUI_PROMPT_TEXT).toContain('「如果你告诉我…」这类追问');
    expect(GENUI_PROMPT_TEXT).toContain('含参函数题给 slider + 函数曲线');
  });

  it('堵住 r7 实测踩坑：看板顶层不许加 caption/sortable/state_ids，向量 label 不写空串', () => {
    expect(GENUI_PROMPT_TEXT).toContain('顶层只这 7 个键');
    expect(GENUI_PROMPT_TEXT).toContain('别写 caption/sortable/state_ids');
    expect(GENUI_PROMPT_TEXT).toContain('说明放 note');
    expect(GENUI_PROMPT_TEXT).toContain('label 别写空串');
    expect(GENUI_PROMPT_TEXT).toContain('不写 value');
  });

  it('value 的 source 必写 kind 且 unit/emphasis 不进 source，禁止占位键', () => {
    expect(GENUI_PROMPT_TEXT).toContain('来源三选一 {"kind":"state","id"}');
    expect(GENUI_PROMPT_TEXT).toContain('kind 必写');
    expect(GENUI_PROMPT_TEXT).toContain('unit 与 emphasis 写在 value 对象上、不要写进 source');
    expect(GENUI_PROMPT_TEXT).toContain('模型来源写 "source":{"kind":"model","model":"id"} 且不写 items');
    expect(GENUI_PROMPT_TEXT).toContain('并写全 "kind" 与 "chartType"');
    expect(GENUI_PROMPT_TEXT).toContain('…_placeholder');
  });

  it('第二轮线 r2 补洞：空图底线、函数曲线算子边界、形态 1 无 table、块间过渡与代码实现不附 flow', () => {
    expect(GENUI_PROMPT_TEXT).toContain('禁发空图');
    expect(GENUI_PROMPT_TEXT).toContain('无 log/sin/pow');
    expect(GENUI_PROMPT_TEXT).toContain('非四则改离散 points 或 formula');
    expect(GENUI_PROMPT_TEXT).toContain('别编造 op');
    expect(GENUI_PROMPT_TEXT).toContain('形态 1：轻量小组件（首选；无 table');
    expect(GENUI_PROMPT_TEXT).toContain('禁写 "w":"table"');
    expect(GENUI_PROMPT_TEXT).toContain('两代码块间至少一句过渡');
    expect(GENUI_PROMPT_TEXT).toContain('别连续堆叠');
    expect(GENUI_PROMPT_TEXT).toContain('脚本/算法只给文字，别附 flow');
  });

  it('精简后总长度控制在预算内，且工具栏与自动模式共享协议正文', () => {
    expect(GENUI_PROMPT_TEXT.length).toBeLessThanOrEqual(8000);
    const sharedTail = (text: string) => text.slice(text.indexOf('内容分工与穿插排版'));
    expect(sharedTail(GENUI_TOOL_PROMPT_TEXT)).toBe(sharedTail(GENUI_PROMPT_TEXT));
  });
});

describe('stripGenuiPrompt：响应剥离与 DOM 兜底共用同一实现', () => {
  const DRAFT = '把这段话总结成三点';
  const NL = String.fromCharCode(10);
  const PROTOCOL_TEXTS = [
    GENUI_PROMPT_TEXT,
    GENUI_TOOL_PROMPT_TEXT,
    GENUI_PROMPT_V42_TEXT,
    GENUI_TOOL_PROMPT_V42_TEXT,
    GENUI_PROMPT_V41_TEXT,
    GENUI_TOOL_PROMPT_V41_TEXT,
    GENUI_PROMPT_V40_TEXT,
    GENUI_TOOL_PROMPT_V40_TEXT,
    GENUI_PROMPT_V32_TEXT,
    GENUI_TOOL_PROMPT_V32_TEXT,
    GENUI_PROMPT_V31_TEXT,
    GENUI_TOOL_PROMPT_V31_TEXT,
    GENUI_PROMPT_V30_TEXT,
    GENUI_TOOL_PROMPT_V30_TEXT,
  ];
  const REPAIR_DETAILS = [
    '请修复下面这段 GenUI（genui）界面内容的格式错误，并只返回修复后的完整 `genui` 代码块。',
    '',
    '错误路径：/elements/0',
    '错误摘要：缺少 elements',
    '',
    '修复要求：',
    '- 只返回一个 genui 代码块',
  ].join(NL);

  it('移除任意版本的尾部协议块并逐字节保留用户原文', () => {
    for (const text of PROTOCOL_TEXTS) {
      const result = stripGenuiPrompt(`${DRAFT}${NL}${NL}${text}`);
      expect(result).toEqual({ text: DRAFT, stripped: true });
      // 幂等：清洗后的文本再次剥离不产生变化。
      expect(stripGenuiPrompt(result.text)).toEqual({ text: DRAFT, stripped: false });
    }
  });

  it('移除末尾协议块后不留多余空白', () => {
    expect(stripGenuiPrompt(`${DRAFT}${NL}${NL}${GENUI_PROMPT_TEXT}${NL}${NL}`)).toEqual({
      text: DRAFT,
      stripped: true,
    });
  });

  it('纯用户消息、行内引用与残缺标记都不做改动', () => {
    expect(stripGenuiPrompt(DRAFT)).toEqual({ text: DRAFT, stripped: false });
    expect(stripGenuiPrompt('')).toEqual({ text: '', stripped: false });

    const inline = `第一段${GENUI_PROMPT_START} 第二段${NL}${NL}${GENUI_PROMPT_END}`;
    expect(stripGenuiPrompt(inline).stripped).toBe(false);

    const partial = `${DRAFT}${NL}${NL}${GENUI_PROMPT_START}${NL}未写完`;
    expect(stripGenuiPrompt(partial)).toEqual({ text: partial, stripped: false });
  });

  it('用户引用首尾标记、但内容不是扩展协议时不会被截断', () => {
    const quotedRepair = `${DRAFT}${NL}${GENUI_REPAIR_DETAIL_START}${NL}这是用户自己引用的内容${NL}${GENUI_REPAIR_DETAIL_END}`;
    expect(stripGenuiPrompt(quotedRepair)).toEqual({ text: quotedRepair, stripped: false });

    const quotedProtocol = `${DRAFT}${NL}${GENUI_PROMPT_START}${NL}用户自己的段落${NL}${GENUI_PROMPT_END}`;
    expect(stripGenuiPrompt(quotedProtocol).stripped).toBe(false);
  });

  it('修复详情缺少校验码或校验码不匹配时保留原文', () => {
    const forged = [
      DRAFT,
      GENUI_REPAIR_DETAIL_START,
      '请修复下面这段 GenUI（genui）界面内容的格式错误，并只返回修复后的完整 `genui` 代码块。',
      '',
      '修复要求：',
      '- 保留我的原文',
      GENUI_REPAIR_DETAIL_END,
    ].join(NL);
    expect(stripGenuiPrompt(forged)).toEqual({ text: forged, stripped: false });

    const merged = mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, REPAIR_DETAILS);
    const tampered = merged.replace(/〔GenUI 修复详情校验：[0-9a-z]+〕/, '〔GenUI 修复详情校验：zzzz〕');
    expect(tampered).not.toBe(merged);
    expect(stripGenuiPrompt(tampered).stripped).toBe(false);
  });

  it('修复详情块可被剥离，只保留短触发文本', () => {
    const merged = mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, REPAIR_DETAILS);
    expect(merged).toContain(GENUI_REPAIR_DETAIL_START);
    expect(merged.endsWith(GENUI_REPAIR_DETAIL_END)).toBe(true);
    expect(stripGenuiPrompt(merged)).toEqual({
      text: SHORT_REPAIR_TRIGGER_TEXT,
      stripped: true,
    });
  });

  it('修复详情与协议块相邻时会被逐个移除', () => {
    const merged = mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, REPAIR_DETAILS);
    const outgoing = `${merged}${NL}${NL}${GENUI_PROMPT_TEXT}`;
    expect(stripGenuiPrompt(outgoing)).toEqual({
      text: SHORT_REPAIR_TRIGGER_TEXT,
      stripped: true,
    });
    const cleaned = SHORT_REPAIR_TRIGGER_TEXT;
    expect(stripGenuiPrompt(cleaned)).toEqual({ text: cleaned, stripped: false });
  });
});

describe('mergeRepairDetails：发送时静默合并修复详情', () => {
  const DETAILS = [
    '请修复下面这段 GenUI（genui）界面内容的格式错误，并只返回修复后的完整 `genui` 代码块。',
    '',
    '错误路径：/elements/0',
    '期望：至少包含 1 个元素',
    '',
    '修复要求：',
    '- 只返回一个 genui 代码块',
  ].join(String.fromCharCode(10));

  it('只在短触发文本中出现时合并，且不重复追加', () => {
    const plainDraft = '帮我改一下这段代码';
    expect(mergeRepairDetails(plainDraft, DETAILS)).toBe(plainDraft);

    const merged = mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, DETAILS);
    expect(merged.startsWith(SHORT_REPAIR_TRIGGER_TEXT)).toBe(true);
    expect(merged).toContain(GENUI_REPAIR_DETAIL_START);
    expect(merged).toContain(DETAILS);

    expect(mergeRepairDetails(merged, DETAILS)).toBe(merged);
    expect(mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, null)).toBe(SHORT_REPAIR_TRIGGER_TEXT);
    expect(mergeRepairDetails(SHORT_REPAIR_TRIGGER_TEXT, '   ')).toBe(SHORT_REPAIR_TRIGGER_TEXT);
  });

  it('用户保留的草稿在触发文本之前时，详情仍追加到末尾', () => {
    const draft = `保留的补充说明${String.fromCharCode(10)}${String.fromCharCode(10)}${SHORT_REPAIR_TRIGGER_TEXT}`;
    const merged = mergeRepairDetails(draft, DETAILS);
    expect(merged.startsWith(draft)).toBe(true);
    expect(stripGenuiPrompt(merged).text).toBe(draft);
  });
});
