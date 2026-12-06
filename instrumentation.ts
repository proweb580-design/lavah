import { demoEnabled } from "@/lib/demo"

// При старте сервера печатает в лог, что не подключено. Ничего не блокирует: каждая часть сама
// отказывает без своих ключей (оплата скрывается, вход без SMS невозможен в production).
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const env = process.env
  const missing = [
    !env.DATABASE_URL && "DATABASE_URL — сайт не работает без базы",
    (env.OTP_SECRET ?? "").length < 16 && "OTP_SECRET — вход по SMS недоступен",
    !(env.ESKIZ_EMAIL && env.ESKIZ_PASSWORD) &&
      (demoEnabled(env.DEMO_MODE)
        ? "ESKIZ_* не заданы, DEMO_MODE: код входа показывается на экране (только для демо)"
        : "ESKIZ_EMAIL/ESKIZ_PASSWORD — SMS не отправляются"),
    !(env.PAYME_MERCHANT_ID && env.PAYME_KEY) &&
      "PAYME_MERCHANT_ID/PAYME_KEY — оплата Payme скрыта",
    !(env.CLICK_SERVICE_ID && env.CLICK_MERCHANT_ID && env.CLICK_SECRET_KEY) &&
      "CLICK_* — оплата Click скрыта",
    !env.BLOB_READ_WRITE_TOKEN &&
      "BLOB_READ_WRITE_TOKEN — фото товаров только ссылкой",
    !env.NEXT_PUBLIC_YANDEX_MAPS_KEY &&
      "NEXT_PUBLIC_YANDEX_MAPS_KEY — карта в оформлении без ключа Яндекса (возможны ограничения)",
    !env.CRON_SECRET &&
      "CRON_SECRET — ежедневная очистка сессий и кодов не работает",
    (!env.NEXT_PUBLIC_SITE_URL ||
      env.NEXT_PUBLIC_SITE_URL.includes("localhost")) &&
      "NEXT_PUBLIC_SITE_URL — ссылки возврата с оплаты, sitemap и canonical ведут не на ваш домен",
  ].filter(Boolean)
  if (
    env.NODE_ENV === "production" &&
    env.PAYME_TEST_MODE === "true" &&
    env.PAYME_KEY
  )
    missing.push(
      "PAYME_TEST_MODE=true — Payme работает в песочнице, деньги не списываются"
    )
  if (missing.length)
    console.warn(`[lavah] Не настроено:\n- ${missing.join("\n- ")}`)
}
