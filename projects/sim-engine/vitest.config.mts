import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Keep Vite's cache in the workspace node_modules, not inside the library folder.
  cacheDir: resolve(import.meta.dirname, '../../node_modules/.vite/sim-engine'),
  test: {
    root: import.meta.dirname,
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
