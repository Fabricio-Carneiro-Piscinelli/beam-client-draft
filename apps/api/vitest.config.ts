import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // The checks test runs real tsc and esbuild on the template.
    testTimeout: 60_000,
  },
});
