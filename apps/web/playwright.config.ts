import { defineConfig, devices } from '@playwright/test';
import { API_KEY } from './e2e/api-key';

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must name a database ending in _test');
}

// Two runs can go side by side, given their own ports and databases.
const API_PORT = Number(process.env.E2E_API_PORT ?? 4100);
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 3100);
const DEMO_PASSWORD = 'e2e-tests-only';

/** Runs the production build against the API and database of the tests. */
export default defineConfig({
  testDir: 'e2e',
  // Not *.spec.ts, which Vitest would pick up.
  testMatch: '**/*.e2e.ts',
  // The tests change stock that they share.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  webServer: [
    {
      command:
        'node dist/database/migrate.js && node dist/database/seed/run.js && node dist/main.js',
      cwd: '../api',
      env: {
        DATABASE_URL: databaseUrl,
        PORT: String(API_PORT),
        API_KEY,
        BANK_WEBHOOK_SECRET: 'e2e-tests-only-secret-000000000000',
        DEMO_PASSWORD,
      },
      url: `http://localhost:${API_PORT}/health`,
    },
    {
      command: `pnpm start -p ${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}`, API_KEY, DEMO_PASSWORD },
      url: `http://localhost:${WEB_PORT}`,
    },
  ],
});
