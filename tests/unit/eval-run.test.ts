import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GENUI_PROMPT_TEXT, GENUI_PROMPT_V44_TEXT, GENUI_PROMPT_VERSION, GENUI_TOOL_PROMPT_TEXT, GENUI_TOOL_PROMPT_V44_TEXT } from '../../src/content/prompt.ts';
import {
  DEFAULT_OUT_DIR,
  DEFAULT_PROMPT_VARIANT,
  buildEvalUserPrompt,
  executeEvalRun,
  loadLocalEnvFiles,
  normalizeCompletionsUrl,
  parseEnvFileContent,
  parseRunArgs,
  resolvePromptVariant,
} from '../../eval/run.ts';
import { DEFAULT_PROMPTS_PATH, resolvePromptsPath, runEvaluationSuite } from '../../eval/score.ts';

describe('Eval API Runner', () => {
  it('解析 .env / .env.local 文本且不覆盖已有环境变量', () => {
    const parsed = parseEnvFileContent(
      [
        '# comment',
        'DEEPSEEK_API_KEY="sk-test-123"',
        "export DEEPSEEK_BASE_URL='https://api.example.com/v1/'",
        'EMPTY_VAL=',
      ].join('\n'),
    );
    expect(parsed).toEqual({
      DEEPSEEK_API_KEY: 'sk-test-123',
      DEEPSEEK_BASE_URL: 'https://api.example.com/v1/',
      EMPTY_VAL: '',
    });

    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-env-'));
    try {
      writeFileSync(join(dir, '.env'), 'DEEPSEEK_API_KEY=from-env\nDEEPSEEK_MODEL=deepseek-chat\n');
      writeFileSync(join(dir, '.env.local'), 'DEEPSEEK_API_KEY=from-local\n');

      const targetEnv: Record<string, string | undefined> = {
        DEEPSEEK_MODEL: 'already-set',
      };
      loadLocalEnvFiles(dir, targetEnv);
      expect(targetEnv.DEEPSEEK_API_KEY).toBe('from-local');
      expect(targetEnv.DEEPSEEK_MODEL).toBe('already-set');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('正确解析 CLI 参数与补全 URL，并用真实扩展链路拼接提示词', () => {
    expect(normalizeCompletionsUrl('https://api.deepseek.com')).toBe(
      'https://api.deepseek.com/chat/completions',
    );
    expect(normalizeCompletionsUrl('https://api.deepseek.com/v1/')).toBe(
      'https://api.deepseek.com/v1/chat/completions',
    );
    expect(normalizeCompletionsUrl('https://proxy.example.com/v1/chat/completions')).toBe(
      'https://proxy.example.com/v1/chat/completions',
    );

    const opts = parseRunArgs(
      [
        '--out',
        'eval/runs/custom',
        '--category',
        'clarify,grade',
        '--only',
        'C01,Q01',
        '--mode',
        'tool',
        '--model',
        'deepseek-reasoner',
        '--concurrency',
        '6',
        '--skip-existing',
      ],
      {},
    );
    expect(opts).toMatchObject({
      outDir: 'eval/runs/custom',
      categories: ['clarify', 'grade'],
      onlyIds: ['C01', 'Q01'],
      mode: 'tool',
      model: 'deepseek-reasoner',
      concurrency: 6,
      skipExisting: true,
      scoreAfter: true,
    });

    const autoPrompt = buildEvalUserPrompt('测试一下', 'auto');
    expect(autoPrompt).toBe(`测试一下\n\n${GENUI_PROMPT_TEXT}`);

    const toolPrompt = buildEvalUserPrompt('测试一下', 'tool');
    expect(toolPrompt).toBe(`测试一下\n\n${GENUI_TOOL_PROMPT_TEXT}`);
  });

  it('默认输出目录跟随当前提示词版本，_run-meta.json 记录版本与长度', () => {
    expect(DEFAULT_OUT_DIR).toBe(`eval/runs/v${GENUI_PROMPT_VERSION}`);
    expect(parseRunArgs([], {}).outDir).toBe(DEFAULT_OUT_DIR);
  });

  it('解析 --prompts 参数并保持向后兼容', () => {
    // 不传时使用默认 48 题集，行为不变
    expect(parseRunArgs([], {}).promptsPath).toBe(DEFAULT_PROMPTS_PATH);
    expect(DEFAULT_PROMPTS_PATH).toBe('eval/prompts.json');

    // 显式传入 holdout 路径
    expect(parseRunArgs(['--prompts', 'eval/prompts-holdout.json'], {}).promptsPath).toBe(
      'eval/prompts-holdout.json',
    );

    // 与位置参数 / 其他 flag 混用
    const mixed = parseRunArgs(
      ['eval/runs/custom', '--prompts', 'tmp/holdout.json', '--only', 'HP01'],
      {},
    );
    expect(mixed.outDir).toBe('eval/runs/custom');
    expect(mixed.promptsPath).toBe('tmp/holdout.json');
    expect(mixed.onlyIds).toEqual(['HP01']);

    expect(() => parseRunArgs(['--prompts'], {})).toThrow('参数 --prompts 缺少值');
    expect(() => parseRunArgs(['--prompts', '--only', 'HP01'], {})).toThrow('参数 --prompts 缺少值');

    // 相对路径按 rootDir 解析，绝对路径原样保留
    const rootDir = resolve('.');
    expect(resolvePromptsPath(undefined, rootDir)).toBe(join(rootDir, 'eval/prompts.json'));
    expect(resolvePromptsPath('eval/prompts-holdout.json', rootDir)).toBe(
      join(rootDir, 'eval/prompts-holdout.json'),
    );
    expect(resolvePromptsPath(join(rootDir, 'eval/prompts-holdout.json'), rootDir)).toBe(
      join(rootDir, 'eval/prompts-holdout.json'),
    );
  });

  it('按 --prompts 指定题集执行，统计分母随题集变化', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-holdout-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));
      writeFileSync(
        join(dir, 'eval', 'prompts-holdout.json'),
        readFileSync(resolve('eval/prompts-holdout.json'), 'utf8'),
      );

      const fakeFetch: typeof globalThis.fetch = async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '只要纯文本就好。' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      const opts = parseRunArgs([
        '--out',
        'out',
        '--prompts',
        'eval/prompts-holdout.json',
        '--category',
        'plain',
        '--concurrency',
        '2',
      ]);
      const report = await executeEvalRun(opts, {
        rootDir: dir,
        env: { DEEPSEEK_API_KEY: 'sk-mock-xyz' },
        fetchFn: fakeFetch,
        retryDelayMs: 0,
        scoreFn: (runsDir, options) => runEvaluationSuite(join(dir, runsDir), options),
        log: () => {},
      });

      // holdout 里 4 道 plain 题全部为 expectGenui:false，纯文本即通过
      expect(report.selectedCount).toBe(4);
      expect(report.errors).toEqual([]);
      expect(report.summary?.datasetTotal).toBe(20);
      expect(report.summary?.evaluatedCount).toBe(4);
      expect(report.summary?.categoryPassRate.plain).toEqual({ count: 4, total: 4, rate: 1 });
      expect(report.summary?.falsePositiveRate).toEqual({ count: 0, total: 4, rate: 0 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('scoreFn 收到与运行一致的 promptsPath / rootDir', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-scoreargs-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));
      writeFileSync(
        join(dir, 'eval', 'prompts-holdout.json'),
        readFileSync(resolve('eval/prompts-holdout.json'), 'utf8'),
      );

      const seen: Array<Record<string, unknown>> = [];
      const fakeFetch: typeof globalThis.fetch = async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '好的。' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      await executeEvalRun(
        parseRunArgs([
          '--out',
          'out',
          '--prompts',
          'eval/prompts-holdout.json',
          '--only',
          'HP01',
        ]),
        {
          rootDir: dir,
          env: { DEEPSEEK_API_KEY: 'sk-mock-xyz' },
          fetchFn: fakeFetch,
          retryDelayMs: 0,
          scoreFn: (runsDir, options) => {
            seen.push({ runsDir, ...options });
            return null;
          },
          log: () => {},
        },
      );

      expect(seen).toHaveLength(1);
      expect(seen[0].runsDir).toBe('out');
      expect(seen[0].promptsPath).toBe(join(dir, 'eval/prompts-holdout.json'));
      expect(seen[0].rootDir).toBe(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('解析 --prompt-variant 并按变体拼接历史提示词', () => {
    // 默认走当前正式版本
    expect(parseRunArgs([], {}).promptVariant).toBe(DEFAULT_PROMPT_VARIANT);
    expect(resolvePromptVariant('current', 'auto')).toEqual({
      version: GENUI_PROMPT_VERSION,
      text: GENUI_PROMPT_TEXT,
    });

    // v4.4 与 v4.5 文本必须互不相同，且与提示词模块导出一致
    const v44 = resolvePromptVariant('v4.4', 'auto');
    const v45 = resolvePromptVariant('v4.5', 'auto');
    expect(v44.version).toBe('4.4');
    expect(v44.text).toBe(GENUI_PROMPT_V44_TEXT);
    expect(v45).toEqual({ version: '4.5', text: GENUI_PROMPT_TEXT });
    expect(v44.text).not.toBe(v45.text);
    expect(v44.text.length).toBeGreaterThan(0);

    // 历史变体覆盖 v3.0 起的全部版本，tool 模式同样可切换
    for (const version of ['v3.0', 'v3.1', 'v3.2', 'v4.0', 'v4.1', 'v4.2', 'v4.3', 'v4.4']) {
      const entry = resolvePromptVariant(version, 'tool');
      expect(entry.version).toBe(version.slice(1));
      expect(entry.text.length).toBeGreaterThan(0);
    }
    expect(resolvePromptVariant('v4.4', 'tool').text).toBe(GENUI_TOOL_PROMPT_V44_TEXT);

    // 大小写不敏感，未知变体报错并列出可选项
    expect(resolvePromptVariant('V4.4', 'auto').version).toBe('4.4');
    expect(() => resolvePromptVariant('v9.9', 'auto')).toThrow('未知提示词版本');

    expect(parseRunArgs(['--prompt-variant', 'v4.4'], {}).promptVariant).toBe('v4.4');
    expect(() => parseRunArgs(['--prompt-variant'], {})).toThrow('参数 --prompt-variant 缺少值');
  });

  it('按 --prompt-variant 拼接的请求文本包含对应版本正文', () => {
    const v44Prompt = buildEvalUserPrompt('测试一下', 'auto', GENUI_PROMPT_V44_TEXT);
    expect(v44Prompt).toBe(`测试一下\n\n${GENUI_PROMPT_V44_TEXT}`);
    // 已带增强协议的文本不会被二次追加
    expect(buildEvalUserPrompt(v44Prompt, 'auto', GENUI_PROMPT_TEXT)).toBe(v44Prompt);
  });

  it('--prompt-variant 控制实际发送的增强协议正文', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-variant-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));

      const sent: string[] = [];
      const fakeFetch: typeof globalThis.fetch = async (_input, init) => {
        const body = JSON.parse(String(init?.body)) as { messages: Array<{ content: string }> };
        sent.push(body.messages[0].content);
        return new Response(JSON.stringify({ choices: [{ message: { content: '好的。' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      };

      await executeEvalRun(
        parseRunArgs([
          '--out',
          'out-v44',
          '--only',
          'C01',
          '--prompt-variant',
          'v4.4',
          '--prompts',
          'eval/prompts.json',
        ]),
        {
          rootDir: dir,
          env: { DEEPSEEK_API_KEY: 'sk-mock-xyz' },
          fetchFn: fakeFetch,
          retryDelayMs: 0,
          scoreFn: () => null,
          log: () => {},
        },
      );

      expect(sent).toHaveLength(1);
      expect(sent[0].endsWith(GENUI_PROMPT_V44_TEXT)).toBe(true);
      expect(sent[0].endsWith(GENUI_PROMPT_TEXT)).toBe(false);

      const meta = JSON.parse(readFileSync(join(dir, 'out-v44', '_run-meta.json'), 'utf8')) as {
        promptVersion: string;
        promptChars: number;
      };
      expect(meta.promptVersion).toBe('4.4');
      expect(meta.promptChars).toBe(GENUI_PROMPT_V44_TEXT.length);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('缺少 API Key 时明确报错并提示使用 .env.local', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-nokey-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));

      await expect(
        executeEvalRun(parseRunArgs(['--only', 'C01']), {
          rootDir: dir,
          env: {},
          log: () => {},
        }),
      ).rejects.toThrow('DEEPSEEK_API_KEY');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('支持并发请求、429 重试、skip-existing，并输出可被 score.ts 统计的响应目录', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-mock-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));
      mkdirSync(join(dir, 'out'), { recursive: true });
      writeFileSync(join(dir, 'out', 'C01.md'), '已有 C01 响应，应被跳过。');

      const calls: Array<{ idHint: string; auth: string | null }> = [];
      let q01Attempts = 0;

      const fakeFetch: typeof globalThis.fetch = async (_input, init) => {
        const headers = new Headers(init?.headers);
        const body = JSON.parse(String(init?.body)) as {
          messages: Array<{ content: string }>;
        };
        const content = body.messages[0].content;

        if (content.includes('HTTP 方法幂等性')) {
          q01Attempts += 1;
          calls.push({ idHint: 'Q01', auth: headers.get('Authorization') });
          if (q01Attempts === 1) {
            return new Response('rate limited', { status: 429 });
          }
          const reply = [
            '先回顾概念，下面是测验：',
            '```genui',
            JSON.stringify({
              w: 'form',
              title: '请作答',
              fields: [
                { id: 'q1', type: 'radio', label: '第 1 题', options: ['PUT 幂等', 'POST 幂等'] },
              ],
              submit: {
                label: '提交给我批改',
                prompt: '第 1 题我选择 {q1}，请帮我批改并点评理由。',
              },
            }),
            '```',
          ].join('\n');
          return new Response(
            JSON.stringify({ choices: [{ message: { content: reply } }] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        calls.push({ idHint: 'other', auth: headers.get('Authorization') });
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '普通纯文本回答。' } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      };

      const opts = parseRunArgs([
        '--out',
        'out',
        '--only',
        'C01,Q01',
        '--skip-existing',
        '--concurrency',
        '2',
      ]);
      const report = await executeEvalRun(opts, {
        rootDir: dir,
        env: { DEEPSEEK_API_KEY: 'sk-mock-xyz' },
        fetchFn: fakeFetch,
        retryDelayMs: 0,
        scoreFn: (runsDir) => runEvaluationSuite(join(dir, runsDir)),
        log: () => {},
      });

      expect(report.selectedCount).toBe(2);
      expect(report.skippedCount).toBe(1);
      expect(report.completedCount).toBe(1);
      expect(report.errors).toEqual([]);
      expect(q01Attempts).toBe(2);
      expect(calls.every((c) => c.auth === 'Bearer sk-mock-xyz')).toBe(true);
      expect(readFileSync(join(dir, 'out', 'C01.md'), 'utf8')).toBe('已有 C01 响应，应被跳过。');
      expect(existsSync(join(dir, 'out', '_run-meta.json'))).toBe(true);
      const meta = JSON.parse(readFileSync(join(dir, 'out', '_run-meta.json'), 'utf8')) as {
        promptVersion: string;
        promptChars: number;
      };
      expect(meta.promptVersion).toBe(GENUI_PROMPT_VERSION);
      expect(meta.promptChars).toBe(GENUI_PROMPT_TEXT.length);
      expect(report.summary?.evaluatedCount).toBe(2);
      expect(report.summary?.quizNoPreselectRate).toEqual({ count: 1, total: 1, rate: 1 });
      expect(report.summary?.templateSelfConsistencyRate).toEqual({ count: 1, total: 1, rate: 1 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('遇到 401 鉴权失败立即中止并抛出异常', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'genui-eval-auth-'));
    try {
      mkdirSync(join(dir, 'eval'), { recursive: true });
      writeFileSync(join(dir, 'eval', 'prompts.json'), readFileSync(resolve('eval/prompts.json'), 'utf8'));

      const fakeFetch: typeof globalThis.fetch = async () =>
        new Response('invalid api key', { status: 401 });

      await expect(
        executeEvalRun(parseRunArgs(['--out', 'out', '--only', 'C01,Q01', '--concurrency', '1']), {
          rootDir: dir,
          env: { DEEPSEEK_API_KEY: 'sk-bad' },
          fetchFn: fakeFetch,
          retryDelayMs: 0,
          log: () => {},
        }),
      ).rejects.toThrow('HTTP 401');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
