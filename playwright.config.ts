import { defineConfig, devices } from "@playwright/test"

import { E2E_BASE_URL, E2E_PAYMENTS, E2E_PORT, E2E_SMS } from "./e2e/env"

/**
 * Сквозные тесты основных сценариев. Запуск: `npm run test:e2e`.
 * Собирает production-версию и поднимает её на порту 3100 с тестовыми ключами оплаты.
 * Нужна запущенная база (`npm run db:local` или DATABASE_URL на тестовую базу).
 * Браузер — установленный Microsoft Edge (channel "msedge"), скачивать браузеры не нужно.
 */
export default defineConfig({
  testDir: "e2e",
  // База одна на все тесты: идём последовательно.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e/report" }]],
  outputDir: "e2e/results",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: E2E_BASE_URL,
    channel: "msedge",
    locale: "ru-RU",
    timezoneId: "Asia/Tashkent",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], channel: "msedge" }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "msedge" }, testMatch: /mobile\.spec/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: `npx tsx e2e/prepare.ts && npx next build && npx next start -p ${E2E_PORT}`,
          url: E2E_BASE_URL,
          timeout: 600_000,
          reuseExistingServer: false,
          env: { ...E2E_PAYMENTS, ...E2E_SMS, NEXT_PUBLIC_SITE_URL: E2E_BASE_URL },
        },
        // В production-сборке SMS без провайдера не уходят: подставляем поддельный Eskiz.
        { command: "npx tsx e2e/fake-sms.ts", url: `${E2E_SMS.ESKIZ_API_URL}/health`, reuseExistingServer: false },
      ],
})
