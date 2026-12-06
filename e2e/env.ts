// Тестовые значения только для локального прогона e2e. С реальными кассами не связаны.
export const E2E_PORT = 3100
export const E2E_BASE_URL =
  process.env.E2E_BASE_URL ?? `http://localhost:${E2E_PORT}`

export const E2E_PAYMENTS = {
  PAYME_MERCHANT_ID: "e2e-merchant",
  PAYME_KEY: "e2e-payme-key",
  PAYME_TEST_MODE: "true",
  CLICK_SERVICE_ID: "4242",
  CLICK_MERCHANT_ID: "4343",
  CLICK_SECRET_KEY: "e2e-click-secret",
  CRON_SECRET: "e2e-cron-secret",
}

/** Поддельный Eskiz (e2e/fake-sms.ts): принимает любые SMS и ничего не отправляет. */
export const E2E_SMS = {
  ESKIZ_EMAIL: "e2e@example.com",
  ESKIZ_PASSWORD: "e2e",
  ESKIZ_API_URL: "http://127.0.0.1:3101/api",
}

/** Номера тестовых клиентов: +998 90 000 2xxx. По этому префиксу всё созданное тестами удаляется. */
export const PHONE_PREFIX = "+998900002"
export const testPhone = (n: number) =>
  `${PHONE_PREFIX}${String(n).padStart(3, "0")}`
export const ADMIN_PHONE = testPhone(999)
