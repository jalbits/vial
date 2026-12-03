import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/preparar-base.ts'],
    testTimeout: 30_000,
    hookTimeout: 120_000,
    // Los archivos de integración comparten una sola base: se ejecutan uno tras otro.
    fileParallelism: false,
  },
});
