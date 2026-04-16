import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

function applyEnvFile(filePath) {
  const source = readFileSync(filePath, 'utf8');

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function loadNearestEnv(startDir) {
  let currentDir = startDir;

  for (let depth = 0; depth < 5; depth += 1) {
    const envPath = path.join(currentDir, '.env');
    const envLocalPath = path.join(currentDir, '.env.local');

    if (existsSync(envPath) || existsSync(envLocalPath)) {
      if (existsSync(envPath)) {
        applyEnvFile(envPath);
      }

      if (existsSync(envLocalPath)) {
        applyEnvFile(envLocalPath);
      }

      return;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return;
    }

    currentDir = parentDir;
  }
}

function findPrismaEntrypoint(startDir) {
  let currentDir = startDir;

  for (let depth = 0; depth < 5; depth += 1) {
    const candidate = path.join(currentDir, 'node_modules', 'prisma', 'build', 'index.js');
    if (existsSync(candidate)) {
      return candidate;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }

    currentDir = parentDir;
  }

  throw new Error('Could not locate Prisma CLI entrypoint from the current workspace.');
}

function findRepoRoot(startDir) {
  let currentDir = startDir;

  for (let depth = 0; depth < 6; depth += 1) {
    const packageJsonPath = path.join(currentDir, 'package.json');
    const nodeModulesPath = path.join(currentDir, 'node_modules');
    if (existsSync(packageJsonPath) && existsSync(nodeModulesPath)) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }

    currentDir = parentDir;
  }

  return startDir;
}

function getExecutionCwd(startDir) {
  if (!startDir.includes(' ')) {
    return startDir;
  }

  const repoRoot = findRepoRoot(startDir);
  const mirrorRoot = '/tmp/jostrix-prisma-root';
  const mirrorLink = path.join(mirrorRoot, 'root');
  const relativeCwd = path.relative(repoRoot, startDir);

  spawnSync('mkdir', ['-p', mirrorRoot], { stdio: 'ignore' });
  spawnSync('ln', ['-sfn', repoRoot, mirrorLink], { stdio: 'ignore' });

  return path.join(mirrorLink, relativeCwd);
}

function getMirroredScriptPath(startDir) {
  const repoRoot = findRepoRoot(startDir);
  const mirrorRoot = '/tmp/jostrix-prisma-root';
  const mirrorLink = path.join(mirrorRoot, 'root');
  const relativeScriptPath = path.relative(repoRoot, fileURLToPath(import.meta.url));

  spawnSync('mkdir', ['-p', mirrorRoot], { stdio: 'ignore' });
  spawnSync('ln', ['-sfn', repoRoot, mirrorLink], { stdio: 'ignore' });

  return path.join(mirrorLink, relativeScriptPath);
}

loadNearestEnv(process.cwd());

if (process.cwd().includes(' ') && process.env.JOSTRIX_PRISMA_MIRROR !== '1') {
  const mirroredCwd = getExecutionCwd(process.cwd());
  const mirroredScriptPath = getMirroredScriptPath(process.cwd());
  const args = process.argv.slice(2);

  const mirrorResult = spawnSync(process.execPath, [mirroredScriptPath, ...args], {
    stdio: 'inherit',
    env: {
      ...process.env,
      JOSTRIX_PRISMA_MIRROR: '1',
    },
    cwd: mirroredCwd,
  });

  process.exit(mirrorResult.status ?? 1);
}

const executionCwd = getExecutionCwd(process.cwd());
const prismaEntrypoint = findPrismaEntrypoint(executionCwd);
const args = process.argv.slice(2);

const result = spawnSync(process.execPath, [prismaEntrypoint, ...args], {
  stdio: 'inherit',
  env: process.env,
  cwd: executionCwd,
});

process.exit(result.status ?? 1);
