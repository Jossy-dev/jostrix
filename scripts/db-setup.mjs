import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const repoRoot = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)));

function getExecutionRoot() {
  if (!repoRoot.includes(' ')) {
    return repoRoot;
  }

  const mirrorRoot = '/tmp/jostrix-dev-root';
  const mirrorLink = path.join(mirrorRoot, 'root');

  spawnSync('mkdir', ['-p', mirrorRoot], { stdio: 'ignore' });
  spawnSync('ln', ['-sfn', repoRoot, mirrorLink], { stdio: 'ignore' });

  return mirrorLink;
}

function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const executionRoot = getExecutionRoot();
const dbCwd = path.join(executionRoot, 'packages', 'db');
const envFilePath = path.join(executionRoot, '.env');

if (!existsSync(envFilePath)) {
  console.error('Missing .env at the repo root. Copy .env.example to .env first.');
  process.exit(1);
}

run(process.execPath, [path.join(executionRoot, 'scripts', 'prisma-local.mjs'), 'generate'], dbCwd);
run(process.execPath, [path.join(executionRoot, 'scripts', 'prisma-local.mjs'), 'migrate', 'deploy'], dbCwd);
run(process.execPath, ['--env-file=../../.env', '--import', 'tsx', 'src/bootstrap-cli.ts'], dbCwd);

console.log('JoStrix local database is ready.');
