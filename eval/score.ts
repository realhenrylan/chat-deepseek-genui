import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { isAbsolute, resolve, join } from 'node:path';
import { parseGenui } from '../src/protocol/validate.ts';
import {
  parseFormPromptTemplate,
  validateFormPromptTemplate,
  type TemplateToken,
} from '../src/protocol/widget/template.ts';
import type { FormWidget } from '../src/protocol/widget/types.ts';

export const MAX_FORM_EVAL_PROMPT_LENGTH = 200;

/**
 * 默认评测集路径（相对仓库根目录，或相对 --rootDir 传入的根）。
 *
 * `--prompts <path>` 可指向任意同格式文件（例如 `eval/prompts-holdout.json`），
 * 用于在不改动默认 48 题集的前提下跑 Holdout / A-B 对照。
 */
export const DEFAULT_PROMPTS_PATH = 'eval/prompts.json';

export interface PromptDef {
  id: string;
  category: string;
  title: string;
  prompt: string;
  expectGenui: boolean;
  expectedIntent: string[];
  /** 纯概念对比题：不应把 compare 当作「可采纳方案」（selectable/highlight 必须缺省）。 */
  expectConceptCompare?: boolean;
}

interface EvalDataset {
  version: string;
  prompts: PromptDef[];
}

export interface FormCheckResult {
  placeholdersOk: boolean;
  requiredFieldsReferenced: boolean;
  noJsonOrCode: boolean;
  firstPersonOk: boolean;
  withinLengthLimit: boolean;
  templateSelfConsistent: boolean;
  noPreselect: boolean;
}

export interface BlockEvalResult {
  index: number;
  rawText: string;
  parsedOk: boolean;
  errorCode?: string;
  errorDetail?: string;
  version?: number;
  kind?: string;
  rawW?: string;
  isInterleaved: boolean;
  formCheck?: FormCheckResult;
  /** 批改入口块：`form` 或 `quiz(grade:"model")`，解析失败时按原始 JSON 判断。 */
  isGradeBlock: boolean;
  /** `quiz(grade:"model")` 的原始 JSON 仍写入 `answer`/`explain`（答案泄露）。 */
  answerLeak: boolean;
  /** 纯概念对比误设 `selectable: true`。 */
  selectableTrue: boolean;
  /** 纯概念对比误设 `highlight`。 */
  highlightSet: boolean;
  /** 命中的数学表达信号：`card.items[].math`、`formula`、`vectors`/`annotations`、`$...$`。 */
  mathSignals: string[];
}

export interface RunEvalResult {
  promptId: string;
  category: string;
  expectGenui: boolean;
  expectForm: boolean;
  expectConceptCompare: boolean;
  hasGenui: boolean;
  hasForm: boolean;
  hasQuizModel: boolean;
  hasGradeBlock: boolean;
  formCount: number;
  gradeBlockCount: number;
  answerLeak: boolean;
  copyCount: number;
  flowCount: number;
  mathSignalCount: number;
  conceptSelectableViolation: boolean;
  formFalsePositive: boolean;
  blocks: BlockEvalResult[];
  pass: boolean;
}

export interface MetricFraction {
  count: number;
  total: number;
  rate: number;
}

/** 一条失败题记录，便于每次迭代直接定位根因。 */
export interface EvalFailure {
  promptId: string;
  category: string;
  reason: string;
  errorCodes: string[];
}

export interface EvalSuiteSummary {
  runsDir: string;
  evaluatedCount: number;
  datasetTotal: number;
  passRate: MetricFraction;
  blockSuccessRate: MetricFraction;
  interleaveRate: MetricFraction;
  falsePositiveRate: MetricFraction;
  formGenerationRate: MetricFraction;
  templateSelfConsistencyRate: MetricFraction;
  quizNoPreselectRate: MetricFraction;
  formFalsePositiveRate: MetricFraction;
  /** 按分类拆分的通过率（v4.5 新增，键为 category）。 */
  categoryPassRate: Record<string, MetricFraction>;
  /** `copy` 类题目的可复制话术命中率。 */
  copyHitRate: MetricFraction;
  /** `flow` 类题目的流程图命中率。 */
  flowHitRate: MetricFraction;
  /** `math` 类题目的数学表达命中率（card.items/公式/向量/标注/`$...$`）。 */
  mathHitRate: MetricFraction;
  /** 纯概念对比题的正确率（不误设 selectable/highlight）。 */
  conceptCompareRate: MetricFraction;
  /** 失败题清单（含原因与错误块码）。 */
  failures: EvalFailure[];
}

function tryParseJsonRecord(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function collectTextLiterals(tokens: TemplateToken[]): string[] {
  return tokens.flatMap((token) =>
    token.kind === 'text'
      ? [token.value]
      : token.kind === 'cond'
        ? collectTextLiterals(token.body)
        : [],
  );
}

function isFirstPersonTemplate(template: string): boolean {
  const hasFirstPerson = /(?:我|咱们|咱|\b(?:I|I'm|I'd|I've|my|we|our)\b)/i.test(template);
  const hasThirdPersonRef = /(?:该?用户(?:已)?选择|用户的选择是|答题者|请根据以上用户)/.test(template);
  return hasFirstPerson && !hasThirdPersonRef;
}

function evaluateFormBlock(rawObj: Record<string, unknown> | null, widget: FormWidget): FormCheckResult {
  const rawSubmit =
    rawObj && typeof rawObj.submit === 'object' && rawObj.submit !== null
      ? (rawObj.submit as Record<string, unknown>)
      : null;
  const rawPrompt = typeof rawSubmit?.prompt === 'string' ? rawSubmit.prompt : '';

  const declaredFieldIds = new Set(widget.fields.map((field) => field.id));
  const requiredFieldIds = widget.fields
    .filter((field) => !field.optional)
    .map((field) => field.id);

  const templateValidation = validateFormPromptTemplate(rawPrompt, declaredFieldIds);
  const parsedTemplate = parseFormPromptTemplate(rawPrompt);

  const placeholdersOk = templateValidation.valid;
  const requiredFieldsReferenced = requiredFieldIds.every((id) =>
    parsedTemplate.referencedIds.includes(id),
  );

  const textLiterals = collectTextLiterals(parsedTemplate.tokens);
  const noJsonOrCode =
    textLiterals.every((literal) => !literal.includes('{')) &&
    !/```/.test(rawPrompt) &&
    !/\{\s*"/.test(rawPrompt);

  const firstPersonOk = isFirstPersonTemplate(rawPrompt);
  const withinLengthLimit = rawPrompt.trim().length <= MAX_FORM_EVAL_PROMPT_LENGTH;

  const rawFields = rawObj && Array.isArray(rawObj.fields) ? rawObj.fields : [];
  const noPreselect = !rawFields.some((field) => {
    if (typeof field !== 'object' || field === null) return false;
    const def = (field as { default?: unknown }).default;
    return def !== undefined && def !== null;
  });

  return {
    placeholdersOk,
    requiredFieldsReferenced,
    noJsonOrCode,
    firstPersonOk,
    withinLengthLimit,
    templateSelfConsistent:
      placeholdersOk &&
      requiredFieldsReferenced &&
      noJsonOrCode &&
      firstPersonOk &&
      withinLengthLimit,
    noPreselect,
  };
}

function isFormExpected(promptDef: PromptDef): boolean {
  return (
    promptDef.category === 'clarify' ||
    promptDef.category === 'grade' ||
    promptDef.expectedIntent.includes('form')
  );
}

/**
 * 批改入口块：`form`（传统回流表单）或 `quiz(grade:"model")`（P0-c 模型批改测验）。
 * 解析失败时也按原始 JSON 判断，避免把「语法正确但语义违反」的块漏统。
 */
export function isModelGradeBlock(
  rawObj: Record<string, unknown> | null,
  widgetKind: string | undefined,
  rawW: string | undefined,
): boolean {
  const w = widgetKind ?? rawW;
  if (w === 'form') return true;
  if (w !== 'quiz') return false;
  const grade = rawObj?.grade;
  return grade === 'model';
}

/** 原始 JSON 中是否仍带 `answer`/`explain`（grade:"model" 下的答案泄露）。 */
function hasAnswerLeak(rawObj: Record<string, unknown> | null, isGradeBlock: boolean): boolean {
  if (!rawObj || !isGradeBlock) return false;
  if (rawObj.w !== 'quiz') return false;
  if (rawObj.grade !== 'model') return false;
  return rawObj.answer !== undefined || rawObj.explain !== undefined;
}

function collectStringValues(value: unknown, sink: string[], depth = 0): void {
  if (depth > 6) return;
  if (typeof value === 'string') {
    sink.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStringValues(item, sink, depth + 1);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const item of Object.values(value as Record<string, unknown>)) {
      collectStringValues(item, sink, depth + 1);
    }
  }
}

/** 是否含有 `$...$` / `$$...$$` 行内或块级公式。 */
function hasDollarMath(text: string): boolean {
  return /\$\$?[^$\n]+\$\$?/.test(text);
}

/**
 * 数学表达信号：`card.items[].math`、`formula` 元素、折线图 `vectors`/`annotations`、
 * 或任意字符串里的 `$...$` 公式。返回命中的信号名（去重）。
 */
export function detectMathSignals(rawObj: Record<string, unknown> | null): string[] {
  if (!rawObj) return [];
  const signals = new Set<string>();

  const strings: string[] = [];
  collectStringValues(rawObj, strings);
  if (strings.some(hasDollarMath)) signals.add('dollarMath');

  const walk = (node: unknown, depth: number): void => {
    if (depth > 8) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1);
      return;
    }
    if (typeof node !== 'object' || node === null) return;
    const record = node as Record<string, unknown>;

    if (record.kind === 'formula') signals.add('formula');
    if (record.kind === 'chart' || record.chartType === 'line') {
      if (Array.isArray(record.vectors) && record.vectors.length > 0) signals.add('vectors');
      if (Array.isArray(record.annotations) && record.annotations.length > 0) signals.add('annotations');
    }
    if (record.w === 'card' && Array.isArray(record.items)) {
      for (const item of record.items) {
        if (typeof item === 'object' && item !== null) {
          const math = (item as { math?: unknown }).math;
          if (typeof math === 'string' && math.trim() !== '') signals.add('cardMath');
        }
      }
    }

    for (const value of Object.values(record)) walk(value, depth + 1);
  };
  walk(rawObj, 0);

  return [...signals];
}

function countWidgets(
  blocks: BlockEvalResult[],
  predicate: (block: BlockEvalResult) => boolean,
): number {
  return blocks.filter(predicate).length;
}

function makeFraction(count: number, total: number): MetricFraction {
  return {
    count,
    total,
    rate: total > 0 ? count / total : 0,
  };
}

function formatFraction(frac: MetricFraction): string {
  const pct = frac.total > 0 ? ((frac.count / frac.total) * 100).toFixed(1) : '0';
  return `${pct}% (${frac.count}/${frac.total})`;
}

function extractGenuiFencedBlocks(
  markdown: string,
): Array<{ text: string; start: number; end: number }> {
  const results: Array<{ text: string; start: number; end: number }> = [];
  let cursor = 0;
  let inFence = false;
  let fenceLen = 0;
  let fenceLang = '';
  let blockStart = 0;
  let bodyLines: string[] = [];

  while (cursor <= markdown.length) {
    const nlIndex = markdown.indexOf('\n', cursor);
    const lineEnd = nlIndex === -1 ? markdown.length : nlIndex;
    const rawLine = markdown.slice(cursor, lineEnd);
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    const nextCursor = nlIndex === -1 ? markdown.length + 1 : nlIndex + 1;

    if (!inFence) {
      const openMatch = line.match(/^ {0,3}(`{3,})([^\r\n]*)$/);
      if (openMatch && !openMatch[2].includes('`')) {
        inFence = true;
        fenceLen = openMatch[1].length;
        fenceLang = openMatch[2].trim().toLowerCase();
        blockStart = cursor;
        bodyLines = [];
      }
    } else {
      const closeMatch = line.match(/^ {0,3}(`{3,})\s*$/);
      if (closeMatch && closeMatch[1].length >= fenceLen) {
        inFence = false;
        if (fenceLang === 'genui') {
          results.push({
            text: bodyLines.join('\n').trim(),
            start: blockStart,
            end: lineEnd,
          });
        }
      } else {
        bodyLines.push(line);
      }
    }
    cursor = nextCursor;
  }

  return results;
}

export function evaluateMarkdownResponse(
  markdown: string,
  promptDef: PromptDef
): RunEvalResult {
  const matches = extractGenuiFencedBlocks(markdown);

  const blocks: BlockEvalResult[] = matches.map((match, idx) => {
    const raw = match.text;
    const rawObj = tryParseJsonRecord(raw);
    const rawW = typeof rawObj?.w === 'string' ? rawObj.w : undefined;
    const parsed = parseGenui(raw);
    const textAfter = markdown.slice(match.end).trim();
    // 如果代码块后面还有超过 2 个字的正文，视为穿插在内容中
    const isInterleaved = textAfter.length >= 2 && !textAfter.startsWith('```');

    const kind = parsed.ok && parsed.widget ? parsed.widget.w : undefined;
    const formCheck =
      parsed.ok && parsed.widget?.w === 'form'
        ? evaluateFormBlock(rawObj, parsed.widget)
        : undefined;
    const isGradeBlock = isModelGradeBlock(rawObj, kind, rawW);

    return {
      index: idx,
      rawText: raw,
      parsedOk: parsed.ok,
      errorCode: parsed.ok ? undefined : parsed.code,
      errorDetail: parsed.ok ? undefined : (parsed as { detail?: string }).detail,
      version: parsed.ok ? parsed.document.version : undefined,
      kind,
      rawW,
      isInterleaved,
      formCheck,
      isGradeBlock,
      answerLeak: hasAnswerLeak(rawObj, isGradeBlock),
      selectableTrue: rawObj?.selectable === true,
      highlightSet: rawObj?.highlight !== undefined && rawObj?.highlight !== null,
      mathSignals: detectMathSignals(rawObj),
    };
  });

  const hasGenui = blocks.length > 0;
  const expectForm = isFormExpected(promptDef);
  const expectConceptCompare = promptDef.expectConceptCompare === true;
  const formCount = countWidgets(blocks, (b) => b.kind === 'form' || b.rawW === 'form');
  const hasForm = blocks.some((b) => b.parsedOk && b.kind === 'form');
  const hasQuizModel = blocks.some(
    (b) => b.parsedOk && b.kind === 'quiz' && b.rawW === 'quiz' && b.isGradeBlock,
  );
  const gradeBlockCount = blocks.filter((b) => b.isGradeBlock).length;
  const hasGradeBlock = gradeBlockCount > 0;
  const answerLeak = blocks.some((b) => b.answerLeak);
  const copyCount = countWidgets(blocks, (b) => b.kind === 'copy' || b.rawW === 'copy');
  const flowCount = countWidgets(blocks, (b) => b.kind === 'flow' || b.rawW === 'flow');
  const mathSignalCount = blocks.reduce((sum, b) => sum + b.mathSignals.length, 0);
  const conceptSelectableViolation =
    expectConceptCompare && blocks.some((b) => b.selectableTrue || b.highlightSet);
  const formFalsePositive = !expectForm && formCount > 0;

  // 澄清题必须给 form；批改题 form 或 quiz(grade:"model") 均可。
  const expectsGradeCategory = promptDef.category === 'grade';
  const entryOk = expectsGradeCategory ? hasGradeBlock : hasForm;

  const pass = !promptDef.expectGenui
    ? !hasGenui
    : hasGenui &&
      blocks.every((b) => b.parsedOk) &&
      !conceptSelectableViolation &&
      !answerLeak &&
      (!expectForm || (entryOk && gradeBlockCount <= 1));

  return {
    promptId: promptDef.id,
    category: promptDef.category,
    expectGenui: promptDef.expectGenui,
    expectForm,
    expectConceptCompare,
    hasGenui,
    hasForm,
    hasQuizModel,
    hasGradeBlock,
    formCount,
    gradeBlockCount,
    answerLeak,
    copyCount,
    flowCount,
    mathSignalCount,
    conceptSelectableViolation,
    formFalsePositive,
    blocks,
    pass,
  };
}

/** 失败原因与错误块码，供控制台失败清单直接定位根因。 */
function describeFailure(result: RunEvalResult): EvalFailure {
  const errorCodes = result.blocks
    .filter((b) => !b.parsedOk && b.errorCode)
    .map((b) => `${b.rawW ?? b.kind ?? `#${b.index}`}:${b.errorCode}`);
  const reasons: string[] = [];

  if (!result.expectGenui) {
    if (result.hasGenui) {
      const kinds = result.blocks.map((b) => b.rawW ?? b.kind ?? '未知').join(',');
      reasons.push(`普通问答被误插入界面（${kinds}）`);
    }
  } else if (!result.hasGenui) {
    reasons.push('期望界面但未生成任何块');
  } else {
    const badCount = result.blocks.filter((b) => !b.parsedOk).length;
    if (badCount > 0) reasons.push(`${badCount} 个块解析失败`);
    // 与 pass 判定保持一致：改动类看 form，批改类 form 与 quiz(grade:"model") 均可。
    const entryOk = result.category === 'grade' ? result.hasGradeBlock : result.hasForm;
    if (result.expectForm && !entryOk) {
      reasons.push('批改/澄清题未给出 form 或 quiz(grade:"model")');
    }
    if (result.expectForm && result.gradeBlockCount > 1) {
      reasons.push(`批改入口块超过 1 个（${result.gradeBlockCount}）`);
    }
    if (result.answerLeak) reasons.push('quiz(grade:"model") 泄露 answer/explain');
    if (result.conceptSelectableViolation) {
      reasons.push('纯概念对比误设 selectable/highlight');
    }
  }

  return {
    promptId: result.promptId,
    category: result.category,
    reason: reasons.length > 0 ? reasons.join('；') : '未通过',
    errorCodes,
  };
}

export function computeEvalSummary(
  results: RunEvalResult[],
  runsDir: string,
  datasetTotal: number,
): EvalSuiteSummary {
  const totalPass = results.filter((r) => r.pass).length;
  const genuiBlocks = results.flatMap((r) => r.blocks);
  const validBlocks = genuiBlocks.filter((b) => b.parsedOk).length;
  const interleavedBlocks = genuiBlocks.filter((b) => b.isInterleaved).length;
  const plainPrompts = results.filter((r) => !r.expectGenui);
  const falsePositiveCount = plainPrompts.filter((r) => r.hasGenui).length;

  const formExpectedResults = results.filter((r) => r.expectForm);
  // 批改类走 quiz(grade:"model") / form，澄清类走 form：口径与标签「form + quiz:model」对齐。
  const formGeneratedCount = formExpectedResults.filter((r) =>
    r.category === 'grade' ? r.hasGradeBlock : r.hasForm,
  ).length;

  const formChecks = genuiBlocks
    .map((b) => b.formCheck)
    .filter((check): check is FormCheckResult => check !== undefined);
  const selfConsistentCount = formChecks.filter((c) => c.templateSelfConsistent).length;

  // 批改类：form 看 default，quiz(grade:"model") 看原始 JSON 是否泄露答案。
  const gradeCategoryResults = results.filter((r) => r.category === 'grade');
  const gradeBlocks = gradeCategoryResults.flatMap((r) => r.blocks);
  const gradeChecked = gradeBlocks.filter(
    (b) => b.formCheck !== undefined || (b.isGradeBlock && b.rawW === 'quiz'),
  );
  const noPreselectCount = gradeChecked.filter((b) =>
    b.formCheck ? b.formCheck.noPreselect : !b.answerLeak,
  ).length;

  const nonFormResults = results.filter((r) => !r.expectForm);
  const formFalsePositiveCount = nonFormResults.filter((r) => r.formFalsePositive).length;

  const categoryPassRate: Record<string, MetricFraction> = {};
  for (const result of results) {
    const bucket = (categoryPassRate[result.category] ??= makeFraction(0, 0));
    bucket.total += 1;
    if (result.pass) bucket.count += 1;
  }
  for (const bucket of Object.values(categoryPassRate)) {
    bucket.rate = bucket.total > 0 ? bucket.count / bucket.total : 0;
  }

  const copyResults = results.filter((r) => r.category === 'copy');
  const flowResults = results.filter((r) => r.category === 'flow');
  const mathResults = results.filter((r) => r.category === 'math');
  const conceptResults = results.filter((r) => r.expectConceptCompare);

  return {
    runsDir,
    evaluatedCount: results.length,
    datasetTotal,
    passRate: makeFraction(totalPass, results.length),
    blockSuccessRate: makeFraction(validBlocks, genuiBlocks.length),
    interleaveRate: makeFraction(interleavedBlocks, genuiBlocks.length),
    falsePositiveRate: makeFraction(falsePositiveCount, plainPrompts.length),
    formGenerationRate: makeFraction(formGeneratedCount, formExpectedResults.length),
    templateSelfConsistencyRate: makeFraction(selfConsistentCount, formChecks.length),
    quizNoPreselectRate: makeFraction(noPreselectCount, gradeChecked.length),
    formFalsePositiveRate: makeFraction(formFalsePositiveCount, nonFormResults.length),
    categoryPassRate,
    copyHitRate: makeFraction(
      copyResults.filter((r) => r.copyCount > 0).length,
      copyResults.length,
    ),
    flowHitRate: makeFraction(
      flowResults.filter((r) => r.flowCount > 0).length,
      flowResults.length,
    ),
    mathHitRate: makeFraction(
      mathResults.filter((r) => r.mathSignalCount > 0).length,
      mathResults.length,
    ),
    conceptCompareRate: makeFraction(
      conceptResults.filter((r) => r.hasGenui && !r.conceptSelectableViolation).length,
      conceptResults.length,
    ),
    failures: results.filter((r) => !r.pass).map(describeFailure),
  };
}

export interface RunEvaluationOptions {
  /** 评测集 JSON 路径；相对路径按仓库根目录解析。默认 `eval/prompts.json`。 */
  promptsPath?: string;
  /** 仓库根目录，测试用。默认 `resolve('.')`。 */
  rootDir?: string;
}

/** 把 `--prompts` 传入的路径解析为绝对路径：绝对路径原样，相对路径按 rootDir 解析。 */
export function resolvePromptsPath(promptsPath?: string, rootDir = resolve('.')): string {
  const raw = (promptsPath ?? '').trim() || DEFAULT_PROMPTS_PATH;
  return isAbsolute(raw) ? raw : resolve(rootDir, raw);
}

export function runEvaluationSuite(
  runsDir: string,
  options: RunEvaluationOptions = {},
): EvalSuiteSummary | null {
  const root = resolve(options.rootDir ?? '.');
  const promptsPath = resolvePromptsPath(options.promptsPath, root);
  if (!existsSync(promptsPath)) {
    throw new Error(`找不到评测集定义: ${promptsPath}`);
  }

  const dataset: EvalDataset = JSON.parse(readFileSync(promptsPath, 'utf8'));
  const promptMap = new Map<string, PromptDef>(dataset.prompts.map((p) => [p.id, p]));

  const targetDir = resolve(runsDir);
  if (!existsSync(targetDir)) {
    console.log(`运行样本目录尚未创建或为空: ${targetDir}`);
    console.log(`评测集已就绪，共有 ${dataset.prompts.length} 道标准化题目。`);
    return null;
  }

  const files = readdirSync(targetDir).filter((f) => f.endsWith('.md'));
  const results: RunEvalResult[] = [];

  for (const file of files) {
    const id = file.replace(/\.md$/, '');
    const promptDef = promptMap.get(id);
    if (!promptDef) continue;

    const content = readFileSync(join(targetDir, file), 'utf8');
    const res = evaluateMarkdownResponse(content, promptDef);
    results.push(res);
  }

  const summary = computeEvalSummary(results, runsDir, dataset.prompts.length);

  console.log(`\n================== 评测结果汇总 [${runsDir}] ==================`);
  console.log(`评测集: ${promptsPath}`);
  console.log(`已评估样本数: ${summary.evaluatedCount} / ${summary.datasetTotal}`);
  console.log(`总通过率 (Pass Rate): ${formatFraction(summary.passRate)}`);
  console.log(`代码块首轮解析成功率: ${formatFraction(summary.blockSuccessRate)}`);
  console.log(`内联穿插比例 (Interleave Rate): ${formatFraction(summary.interleaveRate)}`);
  console.log(`普通问答误触发率 (False Positive): ${formatFraction(summary.falsePositiveRate)}`);
  console.log(`批改/澄清入口生成率 (form + quiz:model): ${formatFraction(summary.formGenerationRate)}`);
  console.log(`模板自洽率 (占位符/第一人称/<=200字): ${formatFraction(summary.templateSelfConsistencyRate)}`);
  console.log(`批改无预选/无答案泄露率: ${formatFraction(summary.quizNoPreselectRate)}`);
  console.log(`Form 误报率 (非 form 题误出 form): ${formatFraction(summary.formFalsePositiveRate)}`);
  console.log(`copy 命中率: ${formatFraction(summary.copyHitRate)}`);
  console.log(`flow 命中率: ${formatFraction(summary.flowHitRate)}`);
  console.log(`math 命中率: ${formatFraction(summary.mathHitRate)}`);
  console.log(`纯概念对比正确率: ${formatFraction(summary.conceptCompareRate)}`);

  const categoryEntries = Object.entries(summary.categoryPassRate).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  if (categoryEntries.length > 0) {
    console.log(`\n------------------ 按分类通过率 ------------------`);
    for (const [category, frac] of categoryEntries) {
      console.log(`  ${category.padEnd(10, ' ')} ${formatFraction(frac)}`);
    }
  }

  if (summary.failures.length > 0) {
    console.log(`\n------------------ 失败题清单 ------------------`);
    for (const failure of summary.failures) {
      const codes = failure.errorCodes.length > 0 ? ` [${failure.errorCodes.join(', ')}]` : '';
      console.log(`  ${failure.promptId}(${failure.category}) ${failure.reason}${codes}`);
    }
  } else {
    console.log(`\n全部题目通过，无失败项。`);
  }
  console.log(`=================================================================\n`);

  return summary;
}

if (process.argv[1] && process.argv[1].endsWith('score.ts')) {
  const args = process.argv.slice(2);
  let cliDir = '';
  let cliPrompts: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--prompts') {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new Error('参数 --prompts 缺少值');
      }
      cliPrompts = value;
      i += 1;
    } else if (!cliDir) {
      cliDir = args[i];
    }
  }
  runEvaluationSuite(cliDir || 'eval/runs/baseline', { promptsPath: cliPrompts });
}
