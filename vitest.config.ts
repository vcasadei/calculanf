import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/**/*.test.ts', 'workers/**/*.test.ts'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**/*.ts', 'src/data/**/*.ts', 'src/comparativo/**/*.ts', 'src/pme/**/*.ts', 'src/empresa/**/*.ts', 'src/assistente/**/*.ts', 'src/itens/**/*.ts'],
      exclude: ['**/*.test.ts', 'src/components/**/*.tsx'],
      thresholds: { lines: 90, branches: 90 },
      // json-summary feeds the README coverage badge (scripts/badges.ts).
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
