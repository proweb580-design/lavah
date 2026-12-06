import "server-only"

import { demoEnabled } from "@/lib/demo"

// Адрес меняется только для e2e (поддельный Eskiz из e2e/fake-sms.ts).
const ESKIZ = process.env.ESKIZ_API_URL || "https://notify.eskiz.uz/api"
let eskizToken: string | null = null

async function eskizLogin() {
  const body = new FormData()
  body.set("email", process.env.ESKIZ_EMAIL!)
  body.set("password", process.env.ESKIZ_PASSWORD!)
  const res = await fetch(`${ESKIZ}/auth/login`, { method: "POST", body })
  if (!res.ok) throw new Error(`Eskiz login: ${res.status}`)
  const data = await res.json()
  eskizToken = data?.data?.token
  if (!eskizToken) throw new Error("Eskiz login: no token")
  return eskizToken
}

async function eskizSend(phone: string, text: string, retry = true): Promise<void> {
  const token = eskizToken ?? (await eskizLogin())
  const body = new FormData()
  body.set("mobile_phone", phone.replace("+", ""))
  body.set("message", text)
  body.set("from", process.env.ESKIZ_FROM || "4546")
  const res = await fetch(`${ESKIZ}/message/sms/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  })
  // Токен Eskiz живёт 30 дней: при 401 входим заново один раз.
  if (res.status === 401 && retry) {
    eskizToken = null
    return eskizSend(phone, text, false)
  }
  if (!res.ok) throw new Error(`Eskiz send: ${res.status} ${await res.text()}`)
}

export const smsConfigured = () => Boolean(process.env.ESKIZ_EMAIL && process.env.ESKIZ_PASSWORD)

/**
 * Демо-режим для портфолио (DEMO_MODE="true" без ключей Eskiz): SMS не отправляется, код показывается на экране входа.
 * Код всё равно случайный, одноразовый и с теми же лимитами. Для настоящего магазина переменную не задавайте.
 */
export const demoMode = () => demoEnabled() && !smsConfigured()

/**
 * Отправка SMS. В production только Eskiz; без ключей вход недоступен.
 * В разработке без ключей текст печатается в консоль сервера.
 */
export async function sendSms(phone: string, text: string) {
  if (smsConfigured()) return eskizSend(phone, text)
  if (process.env.NODE_ENV === "production") throw new Error("SMS provider is not configured")
  console.info(`[sms] ${phone}: ${text}`)
}
