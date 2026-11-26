import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROMPTS_PATH,
  computeEvalSummary,
  evaluateMarkdownResponse,
  resolvePromptsPath,
  runEvaluationSuite,
  type PromptDef,
} from '../../eval/score.ts';

describe('Eval Scoring Suite', () => {
  it('评测集包含 48 题，覆盖 clarify/grade 与新增 copy/flow/math 分类', () => {
    const raw = readFileSync(resolve('eval/prompts.json'), 'utf8');
    const dataset = JSON.parse(raw) as { version: string; prompts: PromptDef[] };

    expect(dataset.version).toBe('1.2');
    expect(dataset.prompts.length).toBe(48);
    expect(new Set(dataset.prompts.map((p) => p.id)).size).toBe(48);

    const clarify = dataset.prompts.filter((p) => p.category === 'clarify');
    const grade = dataset.prompts.filter((p) => p.category === 'grade');
    expect(clarify.map((p) => p.id)).toEqual(['C01', 'C02', 'C03', 'C04', 'C05']);
    expect(grade.map((p) => p.id)).toEqual(['Q01', 'Q02', 'Q03', 'Q04', 'Q05']);
    for (const p of [...clarify, ...grade]) {
      expect(p.expectGenui).toBe(true);
      expect(p.expectedIntent).toContain('form');
    }

    const ids = (category: string) =>
      dataset.prompts.filter((p) => p.category === category).map((p) => p.id);
    expect(ids('copy')).toEqual(['X01', 'X02']);
    expect(ids('flow')).toEqual(['F01', 'F02']);
    expect(ids('math')).toEqual(['M01', 'M02', 'M03']);

    const conceptCompare = dataset.prompts.find((p) => p.id === 'D06');
    expect(conceptCompare?.category).toBe('decision');
    expect(conceptCompare?.expectedIntent).toEqual(['compare']);
    expect(conceptCompare?.expectConceptCompare).toBe(true);

    for (const id of ['P06', 'P07']) {
      const plain = dataset.prompts.find((p) => p.id === id);
      expect(plain?.expectGenui).toBe(false);
      expect(plain?.expectedIntent).toEqual([]);
    }
  });

  it('正确评估正向和负向样本', () => {
    const promptDef = {
      id: 'T01',
      category: 'learning',
      title: '测试',
      prompt: '测试',
      expectGenui: true,
      expectedIntent: ['slider'],
    };

    const goodMarkdown = `
这是一段讲解。

\`\`\`genui
{
  "type": "genui",
  "version": 5,
  "state": [],
  "derived": [],
  "models": [],
  "elements": [{ "kind": "text", "value": "hello" }]
}
\`\`\`

这是后面的总结文字。
    `;

    const res = evaluateMarkdownResponse(goodMarkdown, promptDef);
    expect(res.pass).toBe(true);
    expect(res.blocks.length).toBe(1);
    expect(res.blocks[0].parsedOk).toBe(true);
    expect(res.blocks[0].isInterleaved).toBe(true);
    expect(res.formFalsePositive).toBe(false);
  });

  it('准确统计 P0-d 四项 form 指标与模板自洽细分缺陷', () => {
    const clarifyPrompt: PromptDef = {
      id: 'C01',
      category: 'clarify',
      title: '周末游',
      prompt: '周末去哪玩',
      expectGenui: true,
      expectedIntent: ['form'],
    };
    const gradePrompt: PromptDef = {
      id: 'Q01',
      category: 'grade',
      title: 'HTTP 测验',
      prompt: '出题批改',
      expectGenui: true,
      expectedIntent: ['form'],
    };
    const nonFormPrompt: PromptDef = {
      id: 'W01',
      category: 'what-if',
      title: '参数测算',
      prompt: '买车还是租车',
      expectGenui: true,
      expectedIntent: ['slider'],
    };

    const wrapForm = (form: Record<string, unknown>) =>
      `先给结论。\n\n\`\`\`genui\n${JSON.stringify(form)}\n\`\`\``;

    const clarifyOk = evaluateMarkdownResponse(
      wrapForm({
        w: 'form',
        title: '你想从哪个城市出发？',
        fields: [
          { id: 'city', type: 'radio', label: '出发地', options: ['上海', '杭州'], default: '上海' },
          { id: 'days', type: 'radio', label: '天数', options: ['2天', '3天'], default: '2天' },
          { id: 'note', type: 'text', label: '补充', optional: true },
        ],
        submit: {
          label: '生成周末路线',
          prompt: '我想从{city}出发在长三角玩{days}。{note?偏好：{note}。}请给出每日行程与交通建议。',
        },
      }),
      clarifyPrompt,
    );
    expect(clarifyOk.pass).toBe(true);
    expect(clarifyOk.hasForm).toBe(true);
    expect(clarifyOk.blocks[0].formCheck?.templateSelfConsistent).toBe(true);

    // 占位符未知 + 缺必填字段 + 第一人称失败 + 含 JSON `{` + 超 200 字
    const badPromptText = `用户选择了{"city":"{unknown}"}` + '补充说明'.repeat(50);
    const clarifyBadTemplate = evaluateMarkdownResponse(
      wrapForm({
        w: 'form',
        title: '选条件',
        fields: [
          { id: 'city', type: 'radio', label: '城市', options: ['上海', '杭州'], default: '上海' },
        ],
        submit: { label: '继续', prompt: badPromptText },
      }),
      clarifyPrompt,
    );
    const badCheck = clarifyBadTemplate.blocks[0].formCheck;
    expect(badCheck?.placeholdersOk).toBe(false);
    expect(badCheck?.requiredFieldsReferenced).toBe(false);
    expect(badCheck?.noJsonOrCode).toBe(false);
    expect(badCheck?.firstPersonOk).toBe(false);
    expect(badCheck?.withinLengthLimit).toBe(false);
    expect(badCheck?.templateSelfConsistent).toBe(false);

    // 测验题无 preselect vs 误加 default
    const gradeClean = evaluateMarkdownResponse(
      wrapForm({
        w: 'form',
        title: '请作答',
        fields: [
          { id: 'q1', type: 'radio', label: '第 1 题', options: ['POST 幂等', 'PUT 幂等'] },
        ],
        submit: { label: '提交给我批改', prompt: '第 1 题我选 {q1}，请帮我批改并点评理由。' },
      }),
      gradePrompt,
    );
    expect(gradeClean.blocks[0].formCheck?.noPreselect).toBe(true);
    expect(gradeClean.blocks[0].formCheck?.templateSelfConsistent).toBe(true);

    const gradePreselected = evaluateMarkdownResponse(
      wrapForm({
        w: 'form',
        title: '请作答',
        fields: [
          {
            id: 'q1',
            type: 'radio',
            label: '第 1 题',
            options: ['GET 可缓存', 'POST 必幂等'],
            default: 'GET 可缓存',
          },
        ],
        submit: { label: '提交批改', prompt: '我选了 {q1}，请你帮我批改。' },
      }),
      gradePrompt,
    );
    expect(gradePreselected.blocks[0].formCheck?.noPreselect).toBe(false);

    // 非 form 题误触发 form
    const falsePositive = evaluateMarkdownResponse(
      wrapForm({
        w: 'form',
        title: '先选参数',
        fields: [{ id: 'km', type: 'radio', label: '里程', options: ['1万', '2万'], default: '1万' }],
        submit: { label: '开始对比', prompt: '我每年开 {km}，帮我算买车还是租车。' },
      }),
      nonFormPrompt,
    );
    expect(falsePositive.formFalsePositive).toBe(true);

    // 澄清题未出 form（输出了 card）
    const clarifyMissed = evaluateMarkdownResponse(
      `\`\`\`genui\n{"w":"card","title":"推荐概念"}\n\`\`\``,
      clarifyPrompt,
    );
    expect(clarifyMissed.hasForm).toBe(false);
    expect(clarifyMissed.pass).toBe(false);

    const summary = computeEvalSummary(
      [clarifyOk, clarifyBadTemplate, clarifyMissed, gradeClean, gradePreselected, falsePositive],
      'synthetic',
      38,
    );
    expect(summary.formGenerationRate).toEqual({ count: 4, total: 5, rate: 4 / 5 });
    expect(summary.templateSelfConsistencyRate).toEqual({ count: 4, total: 5, rate: 4 / 5 });
    expect(summary.quizNoPreselectRate).toEqual({ count: 1, total: 2, rate: 0.5 });
    expect(summary.formFalsePositiveRate).toEqual({ count: 1, total: 1, rate: 1 });
  });

  it('只提取 genui 围栏块，不被 typescript / bash 等普通代码块错位干扰', () => {
    const plainCodePrompt: PromptDef = {
      id: 'P03',
      category: 'plain',
      title: 'TS 防抖',
      prompt: '写个 debounce',
      expectGenui: false,
      expectedIntent: [],
    };
    const codeMarkdown = [
      '实现如下：',
      '```typescript',
      'export const x = 1;',
      '```',
      '## 核心设计要点',
      '```typescript',
      'export const y = 2;',
      '```',
    ].join('\n');
    const plainRes = evaluateMarkdownResponse(codeMarkdown, plainCodePrompt);
    expect(plainRes.hasGenui).toBe(false);
    expect(plainRes.blocks).toEqual([]);
    expect(plainRes.pass).toBe(true);

    const guidePrompt: PromptDef = {
      id: 'G01',
      category: 'guide',
      title: '环境配置',
      prompt: '配置环境',
      expectGenui: true,
      expectedIntent: ['checklist'],
    };
    const mixedMarkdown = [
      '步骤 1：',
      '```bash',
      'npm -v',
      '```',
      '说明正文。',
      '```genui',
      '{"w":"checklist","title":"检查","items":[{"text":"安装 Node"}]}',
      '```',
    ].join('\n');
    const mixedRes = evaluateMarkdownResponse(mixedMarkdown, guidePrompt);
    expect(mixedRes.blocks.length).toBe(1);
    expect(mixedRes.blocks[0].parsedOk).toBe(true);
    expect(mixedRes.blocks[0].kind).toBe('checklist');
    expect(mixedRes.pass).toBe(true);
  });

  it('批改题接受 quiz(grade:"model")，泄露 answer/explain 时判失败并计入无预选率', () => {
    const gradePrompt: PromptDef = {
      id: 'Q01',
      category: 'grade',
      title: 'HTTP 幂等批改',
      prompt: '出题并批改',
      expectGenui: true,
      expectedIntent: ['form'],
    };
    const wrap = (widget: Record<string, unknown>) =>
      `先讲要点。\n\n\`\`\`genui\n${JSON.stringify(widget)}\n\`\`\`\n\n做完告诉我错在哪里。`;

    const cleanQuiz = {
      w: 'quiz',
      grade: 'model',
      question: '下面哪个方法幂等？',
      questions: [{ id: 'q1', question: '下面哪个方法幂等？', options: ['GET', 'POST'] }],
      reason: true,
      submit: { label: '提交答案并批改', prompt: '我已作答{answers}，请逐题批改并说明错因。' },
    };
    const quizRes = evaluateMarkdownResponse(wrap(cleanQuiz), gradePrompt);
    expect(quizRes.blocks[0].parsedOk).toBe(true);
    expect(quizRes.blocks[0].kind).toBe('quiz');
    expect(quizRes.blocks[0].isGradeBlock).toBe(true);
    expect(quizRes.blocks[0].answerLeak).toBe(false);
    expect(quizRes.hasGradeBlock).toBe(true);
    expect(quizRes.gradeBlockCount).toBe(1);
    expect(quizRes.pass).toBe(true);

    const leakyQuiz = { ...cleanQuiz, answer: 'GET', explain: 'GET 是幂等的' };
    const leakRes = evaluateMarkdownResponse(wrap(leakyQuiz), gradePrompt);
    expect(leakRes.blocks[0].parsedOk).toBe(true);
    expect(leakRes.blocks[0].answerLeak).toBe(true);
    expect(leakRes.answerLeak).toBe(true);
    expect(leakRes.pass).toBe(false);

    const twoEntries = wrap(cleanQuiz) + '\n\n' + wrap(cleanQuiz);
    const doubleRes = evaluateMarkdownResponse(twoEntries, gradePrompt);
    expect(doubleRes.gradeBlockCount).toBe(2);
    expect(doubleRes.pass).toBe(false);

    const summary = computeEvalSummary(
      [quizRes, leakRes, doubleRes],
      'synthetic',
      3,
    );
    // 该指标按「批改入口块」统计：干净 quiz 3 个 + 泄露 quiz 1 个。
    expect(summary.quizNoPreselectRate).toEqual({ count: 3, total: 4, rate: 0.75 });
    // 入口生成率口径为 form + quiz(grade:"model")：三份批改回答都给了批改入口块。
    expect(summary.formGenerationRate).toEqual({ count: 3, total: 3, rate: 1 });
    expect(summary.failures.map((f) => f.promptId)).toEqual(['Q01', 'Q01']);
    expect(summary.failures[0].reason).toContain('泄露 answer/explain');
    expect(summary.failures[1].reason).toContain('批改入口块超过 1 个');
  });

  it('澄清题仍必须给 form，quiz(grade:"model") 不能替代', () => {
    const clarifyPrompt: PromptDef = {
      id: 'C01',
      category: 'clarify',
      title: '周末游',
      prompt: '周末去哪玩',
      expectGenui: true,
      expectedIntent: ['form'],
    };
    const quizInstead = evaluateMarkdownResponse(
      '```genui\n' +
        JSON.stringify({
          w: 'quiz',
          grade: 'model',
          question: '想去哪里？',
          questions: [{ id: 'q1', question: '想去哪里？', options: ['上海', '杭州'] }],
        }) +
        '\n```',
      clarifyPrompt,
    );
    expect(quizInstead.hasGradeBlock).toBe(true);
    expect(quizInstead.hasForm).toBe(false);
    expect(quizInstead.pass).toBe(false);
    expect(computeEvalSummary([quizInstead], 'synthetic', 1).failures[0].reason).toContain(
      '批改/澄清题未给出 form 或 quiz(grade:"model")',
    );
  });

  it('纯概念对比不误设 selectable/highlight，并统计新分类命中率', () => {
    const conceptPrompt: PromptDef = {
      id: 'D06',
      category: 'decision',
      title: '品牌层级',
      prompt: 'GTX 和 RTX 是什么关系',
      expectGenui: true,
      expectedIntent: ['compare'],
      expectConceptCompare: true,
    };
    const cleanCompare = evaluateMarkdownResponse(
      '```genui\n' +
        JSON.stringify({
          w: 'compare',
          title: '层级对比',
          items: [{ name: 'GTX', pros: '上一代', cons: '无光追' }],
        }) +
        '\n```',
      conceptPrompt,
    );
    expect(cleanCompare.conceptSelectableViolation).toBe(false);
    expect(cleanCompare.pass).toBe(true);

    const badCompare = evaluateMarkdownResponse(
      '```genui\n' +
        JSON.stringify({
          w: 'compare',
          title: '层级对比',
          selectable: true,
          highlight: 'RTX',
          items: [{ name: 'GTX', pros: '上一代', cons: '无光追' }],
        }) +
        '\n```',
      conceptPrompt,
    );
    expect(badCompare.blocks[0].selectableTrue).toBe(true);
    expect(badCompare.blocks[0].highlightSet).toBe(true);
    expect(badCompare.conceptSelectableViolation).toBe(true);
    expect(badCompare.pass).toBe(false);

    const copyPrompt: PromptDef = {
      id: 'X01',
      category: 'copy',
      title: '退租话术',
      prompt: '写退租话术',
      expectGenui: true,
      expectedIntent: ['copy'],
    };
    const copyRes = evaluateMarkdownResponse(
      '```genui\n{"w":"copy","text":"房东您好，我想提前退租。"}\n```',
      copyPrompt,
    );
    expect(copyRes.copyCount).toBe(1);

    const flowPrompt: PromptDef = {
      id: 'F01',
      category: 'flow',
      title: 'OAuth 流程',
      prompt: '讲授权码模式',
      expectGenui: true,
      expectedIntent: ['flow'],
    };
    const flowRes = evaluateMarkdownResponse(
      '```genui\n{"w":"flow","steps":[{"title":"请求授权"},{"title":"回调换 token"}]}\n```',
      flowPrompt,
    );
    expect(flowRes.flowCount).toBe(1);

    const mathPrompt: PromptDef = {
      id: 'M01',
      category: 'math',
      title: '子空间与 R²',
      prompt: '讲子空间判定',
      expectGenui: true,
      expectedIntent: ['card', 'chart'],
    };
    const mathRes = evaluateMarkdownResponse(
      '```genui\n{"w":"card","title":"判定条件","items":[{"title":"维数","math":"$\\\\dim U = 2$"}]}\n```' +
        '\n\n公式写作 $R^2$ 表示拟合优度。',
      mathPrompt,
    );
    expect(mathRes.blocks[0].mathSignals).toContain('cardMath');
    expect(mathRes.mathSignalCount).toBeGreaterThan(0);

    const summary = computeEvalSummary(
      [cleanCompare, badCompare, copyRes, flowRes, mathRes],
      'synthetic',
      5,
    );
    expect(summary.conceptCompareRate).toEqual({ count: 1, total: 2, rate: 0.5 });
    expect(summary.copyHitRate).toEqual({ count: 1, total: 1, rate: 1 });
    expect(summary.flowHitRate).toEqual({ count: 1, total: 1, rate: 1 });
    expect(summary.mathHitRate).toEqual({ count: 1, total: 1, rate: 1 });
    expect(summary.categoryPassRate.copy).toEqual({ count: 1, total: 1, rate: 1 });
  });

  it('能正常加载并执行评测套件入口', () => {
    expect(() => runEvaluationSuite('eval/runs/baseline')).not.toThrow();
  });

  it('支持 --prompts 指定的 Holdout 题集并保持默认题集兼容', () => {
    expect(DEFAULT_PROMPTS_PATH).toBe('eval/prompts.json');
    expect(resolvePromptsPath(undefined, resolve('.'))).toBe(join(resolve('.'), 'eval/prompts.json'));

    // 同一批响应分别按两套题集统计：分母随题集切换，未命中的题号被跳过
    const runsDir = mkdtempSync(join(tmpdir(), 'genui-eval-holdout-score-'));
    try {
      writeFileSync(join(runsDir, 'HP01.md'), '纯文本回答，不用画界面。');
      writeFileSync(join(runsDir, 'P01.md'), 'HTTP 401 是未认证。');

      const defaultSummary = runEvaluationSuite(runsDir);
      expect(defaultSummary?.datasetTotal).toBe(48);
      expect(defaultSummary?.evaluatedCount).toBe(1);
      expect(defaultSummary?.passRate).toEqual({ count: 1, total: 1, rate: 1 });

      const holdoutSummary = runEvaluationSuite(runsDir, {
        promptsPath: 'eval/prompts-holdout.json',
      });
      expect(holdoutSummary?.datasetTotal).toBe(20);
      expect(holdoutSummary?.evaluatedCount).toBe(1);
      expect(holdoutSummary?.categoryPassRate.plain).toEqual({ count: 1, total: 1, rate: 1 });
    } finally {
      rmSync(runsDir, { recursive: true, force: true });
    }

    const dataset = JSON.parse(readFileSync(resolve('eval/prompts-holdout.json'), 'utf8')) as {
      version: string;
      prompts: PromptDef[];
    };
    expect(dataset.version).toBe('holdout-1.0');
    expect(dataset.prompts).toHaveLength(20);
    expect(new Set(dataset.prompts.map((p) => p.id)).size).toBe(20);

    const countBy = (category: string) =>
      dataset.prompts.filter((p) => p.category === category).length;
    expect(countBy('plain')).toBe(4);
    expect(countBy('what-if')).toBe(3);
    expect(countBy('decision')).toBe(3);
    expect(countBy('guide')).toBe(2);
    expect(countBy('clarify')).toBe(2);
    expect(countBy('grade')).toBe(2);
    expect(countBy('copy')).toBe(1);
    expect(countBy('flow')).toBe(1);
    expect(countBy('math')).toBe(2);

    // 4 道 plain 题必须是 expectGenui:false，否则误触发率分母失真
    const plains = dataset.prompts.filter((p) => p.category === 'plain');
    for (const p of plains) {
      expect(p.expectGenui).toBe(false);
      expect(p.expectedIntent).toEqual([]);
    }

    // clarify / grade 必须期望 form
    for (const p of dataset.prompts.filter((p) => ['clarify', 'grade'].includes(p.category))) {
      expect(p.expectGenui).toBe(true);
      expect(p.expectedIntent).toContain('form');
    }

    // 恰好一道三方以上概念/层级谱系对照
    const conceptCompares = dataset.prompts.filter((p) => p.expectConceptCompare === true);
    expect(conceptCompares.map((p) => p.id)).toEqual(['HD03']);
    expect(conceptCompares[0].category).toBe('decision');
    expect(conceptCompares[0].expectedIntent).toEqual(['compare']);

    // 与旧 48 题 ID 不冲突，且题面文本不重复
    const legacy = JSON.parse(readFileSync(resolve('eval/prompts.json'), 'utf8')) as {
      prompts: PromptDef[];
    };
    const legacyIds = new Set(legacy.prompts.map((p) => p.id));
    for (const p of dataset.prompts) {
      expect(legacyIds.has(p.id)).toBe(false);
    }
    const legacyTexts = new Set(legacy.prompts.map((p) => p.prompt));
    for (const p of dataset.prompts) {
      expect(legacyTexts.has(p.prompt)).toBe(false);
    }

    // 传入不存在的题集时给出可定位的错误
    expect(() =>
      runEvaluationSuite(join(tmpdir(), 'genui-eval-missing'), { promptsPath: 'eval/prompts-nope.json' }),
    ).toThrow('找不到评测集定义');
  });
});
