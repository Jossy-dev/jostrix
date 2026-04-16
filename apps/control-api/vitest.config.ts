import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@jostrix/config': resolve(rootDir, '../../packages/config/src/index.ts'),
      '@jostrix/db': resolve(rootDir, '../../packages/db/src/index.ts'),
      '@jostrix/runtime': resolve(rootDir, '../../packages/runtime/src/index.ts'),
      '@jostrix/types': resolve(rootDir, '../../packages/types/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
  },
});
