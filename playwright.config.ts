import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    // Must run synchronously before HTML and Allure copy trace attachments.
    ['./src/reporters/TraceRedactionReporter.ts'],
    ['list'],
    ['html', { open: 'never' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          SUT: 'Toolshop v5 (Dockerized Angular + Laravel + MariaDB)',
          UI_URL: env.UI_URL,
          API_URL: env.API_URL,
          Node: process.version,
          Platform: process.platform,
        },
      },
    ],
  ],
  use: {
    testIdAttribute: 'data-test',
    trace: {
      mode: 'retain-on-failure',
      screenshots: false,
      sources: false,
      attachments: false,
    },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: './tests/setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: env.API_URL,
        extraHTTPHeaders: {
          Accept: 'application/json',
        },
      },
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        baseURL: env.UI_URL,
      },
    },
    {
      name: 'mocked',
      testDir: './tests/mocked',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: env.UI_URL,
      },
    },
  ],
});
