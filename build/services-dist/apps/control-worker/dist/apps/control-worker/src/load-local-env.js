import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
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
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        process.env[key] = value;
    }
}
export function loadLocalEnv(startDir = process.cwd()) {
    let currentDir = startDir;
    for (let depth = 0; depth < 4; depth += 1) {
        const envPath = path.join(currentDir, '.env');
        const envLocalPath = path.join(currentDir, '.env.local');
        const foundAny = existsSync(envPath) || existsSync(envLocalPath);
        if (foundAny) {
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
//# sourceMappingURL=load-local-env.js.map