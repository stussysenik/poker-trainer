import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const pkg = (name: string) => `${root}packages/${name}/src/index.ts`;

export default defineConfig({
  resolve: {
    alias: {
      '@poker/domain': pkg('domain'),
      '@poker/state': pkg('state'),
      '@poker/data': pkg('data'),
      '@poker/design': pkg('design'),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'scripts/**/*.test.mjs'],
    reporters: 'default',
  },
});
