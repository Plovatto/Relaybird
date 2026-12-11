import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const nodeTests = [
  'proxy.test.ts',
  'workflows.test.ts',
  'messages/**/*.test.ts',
  'lib/**/*.test.ts',
  'app/embed/**/*.test.ts',
];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': import.meta.dirname },
  },
  test: {
    globals: true,
    exclude: ['node_modules/**', '.next/**', 'e2e/**'],
    setupFiles: ['./vitest.setup.ts'],
    server: {
      deps: {
        inline: ['next-intl'],
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['**/*.test.{ts,tsx}'],
          exclude: ['node_modules/**', '.next/**', 'e2e/**', ...nodeTests],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: nodeTests,
        },
      },
    ],
  },
});
