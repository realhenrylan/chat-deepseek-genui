import { createRequire } from 'node:module';

globalThis.require ??= createRequire(import.meta.url);

const [, , subcommand, ...rest] = process.argv;

if (subcommand === 'score') {
  const { runEvaluationSuite } = await import('./score.ts');
  // 支持 `node eval/cli.mjs score [runsDir] [--prompts <path>]`，flag 可出现在任意位置。
  let runsDir = '';
  let promptsPath;
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--prompts') {
      const value = rest[i + 1];
      if (value === undefined || value.startsWith('--')) {
        console.error('参数 --prompts 缺少值');
        process.exit(1);
      }
      promptsPath = value;
      i += 1;
    } else if (!runsDir) {
      runsDir = arg;
    } else {
      console.error(`未知参数: ${arg}`);
      process.exit(1);
    }
  }
  try {
    runEvaluationSuite(runsDir || 'eval/runs/baseline', { promptsPath });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
} else if (subcommand === 'run') {
  const { runCli } = await import('./run.ts');
  try {
    await runCli(rest);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
} else {
  console.error('用法: node eval/cli.mjs <run|score> [参数]');
  process.exit(1);
}
