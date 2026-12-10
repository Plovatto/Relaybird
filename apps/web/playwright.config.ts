import { defineConfig, devices } from '@playwright/test';
import { HOST_RESOLVER_RULES } from './e2e/host-page';

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const MOBILE_SPEC = /.*\.mobile\.spec\.ts/;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/host-page.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: [`--host-resolver-rules=${HOST_RESOLVER_RULES}`] },
      },
      testIgnore: MOBILE_SPEC,
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: MOBILE_SPEC,
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testIgnore: MOBILE_SPEC,
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      testMatch: MOBILE_SPEC,
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: { NEXT_TELEMETRY_DISABLED: '1' },
  },
});
