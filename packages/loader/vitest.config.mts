import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: {
    RELAYBIRD_API_URL: JSON.stringify('https://api.relaybird.test'),
  },
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
    environment: 'jsdom',
  },
});
