import { execFileSync } from 'node:child_process';
import { existsSync, renameSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const devPorts = [
  { port: 3000, label: 'web' },
  { port: 4000, label: 'control-api' },
  { port: 4300, label: 'runtime-agent' },
];

const devAncestorPatterns = [
  /node --watch --import tsx src\/server\.ts/,
  /node --watch --import tsx src\/index\.ts/,
  /node .*node_modules\/\.bin\/next dev\b/,
  /next-server \(v\d+/,
  /node .*node_modules\/\.bin\/concurrently\b/,
  /npm run dev --workspace @jostrix\//,
];

function findPidsForPort(port) {
  try {
    const output = execFileSync('lsof', ['-ti', `tcp:${port}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    if (!output) {
      return [];
    }

    return output
      .split('\n')
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isInteger(value) && value > 0);
  } catch {
    return [];
  }
}

function loadProcessTable() {
  try {
    const output = execFileSync('ps', ['-ax', '-o', 'pid=,ppid=,command='], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });

    return new Map(
      output
        .split('\n')
        .map((line) => line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/))
        .filter(Boolean)
        .map((match) => {
          const [, pidValue, ppidValue, command] = match;
          return [
            Number(pidValue),
            {
              pid: Number(pidValue),
              ppid: Number(ppidValue),
              command,
            },
          ];
        }),
    );
  } catch {
    return new Map();
  }
}

function isRelatedDevProcess(command) {
  return devAncestorPatterns.some((pattern) => pattern.test(command));
}

function collectRelatedPids(pid, processTable) {
  const related = new Set([pid]);
  let currentPid = pid;

  while (true) {
    const current = processTable.get(currentPid);

    if (!current) {
      break;
    }

    const parent = processTable.get(current.ppid);

    if (!parent || !isRelatedDevProcess(parent.command)) {
      break;
    }

    related.add(parent.pid);
    currentPid = parent.pid;
  }

  return related;
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function stopPid(pid, signal) {
  try {
    process.kill(pid, signal);
    return true;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForPidExit(pid, timeoutMs = 3000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (!isAlive(pid)) {
      return true;
    }

    await sleep(100);
  }

  return !isAlive(pid);
}

async function waitForPortRelease(port, timeoutMs = 2500) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (findPidsForPort(port).length === 0) {
      return true;
    }

    await sleep(100);
  }

  return findPidsForPort(port).length === 0;
}

function archiveDir(targetPath) {
  const parentDir = path.dirname(targetPath);
  const baseName = path.basename(targetPath);
  let attempt = 0;

  while (attempt < 5) {
    const suffix = attempt === 0 ? String(Date.now()) : `${Date.now()}-${attempt}`;
    const archivedPath = path.join(parentDir, `${baseName}-reset-${suffix}`);

    try {
      renameSync(targetPath, archivedPath);
      return archivedPath;
    } catch (error) {
      attempt += 1;

      if (attempt >= 5) {
        throw error;
      }
    }
  }

  return null;
}

async function main() {
  const seenPids = new Set();
  const processTable = loadProcessTable();

  for (const { port, label } of devPorts) {
    const pids = findPidsForPort(port).filter((pid) => !seenPids.has(pid));

    if (pids.length === 0) {
      console.log(`No process found on port ${port} (${label}).`);
      continue;
    }

    for (const pid of pids) {
      const relatedPids = Array.from(collectRelatedPids(pid, processTable));

      for (const relatedPid of relatedPids) {
        if (seenPids.has(relatedPid)) {
          continue;
        }

        seenPids.add(relatedPid);
        const stopped = stopPid(relatedPid, 'SIGTERM');
        const processInfo = processTable.get(relatedPid);
        const suffix = processInfo ? ` [${processInfo.command}]` : '';

        console.log(
          stopped
            ? `Sent SIGTERM to PID ${relatedPid} for ${label}${suffix}.`
            : `Could not stop PID ${relatedPid} for ${label}${suffix}.`,
        );
      }
    }
  }

  for (const pid of seenPids) {
    const exited = await waitForPidExit(pid);
    if (!exited && isAlive(pid)) {
      const forced = stopPid(pid, 'SIGKILL');
      console.log(forced ? `Forced PID ${pid} to stop.` : `PID ${pid} remained running.`);
      if (forced) {
        await waitForPidExit(pid, 1500);
      }
    }
  }

  for (const { port, label } of devPorts) {
    const released = await waitForPortRelease(port);
    if (!released) {
      console.log(`Port ${port} (${label}) is still in use after reset attempt.`);
    }
  }

  const nextCacheDir = path.join(process.cwd(), 'apps/web/.next');
  if (existsSync(nextCacheDir)) {
    const archivedPath = archiveDir(nextCacheDir);
    console.log(
      archivedPath
        ? `Archived apps/web/.next cache to ${path.basename(archivedPath)}.`
        : 'Archived apps/web/.next cache.',
    );
  } else {
    console.log('No apps/web/.next cache found.');
  }
}

await main();
