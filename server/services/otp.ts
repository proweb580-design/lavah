import "server-only"

import { hashOtp, newOtpCode, sameHash } from "@/lib/otp"
import { site } from "@/lib/site"
import { db } from "@/server/db"
import { demoMode, sendSms } from "@/server/sms"

const TTL_MS = 5 * 60 * 1000
const RESEND_MS = 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const MAX_PER_PHONE_HOUR = 5
const MAX_PER_IP_HOUR = 20
export const MAX_ATTEMPTS = 5

function secret() {
  const s = process.env.OTP_SECRET
  if (!s || s.length < 16) throw new Error("OTP_SECRET не задан (минимум 16 символов). См. .env.example")
  return s
}

export type RequestOtpResult =
  | { ok: true; retryIn: number; demoCode?: string }
  | { ok: false; error: "WAIT"; retryIn: number }
  | { ok: false; error: "LIMIT" | "SMS_FAILED" }

/** Отправляет код входа с лимитами: 1 в минуту и 5 в час на номер, 20 в час на IP. */
export async function requestOtp(phone: string, ip: string | null): Promise<RequestOtpResult> {
  const now = Date.now()
  const hourAgo = new Date(now - HOUR_MS)
  const [last, perPhone, perIp] = await Promise.all([
    db.otpCode.findFirst({ where: { phone }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    db.otpCode.count({ where: { phone, createdAt: { gte: hourAgo } } }),
    ip ? db.otpCode.count({ where: { ip, createdAt: { gte: hourAgo } } }) : 0,
  ])
  const since = last ? now - last.createdAt.getTime() : Infinity
  if (since < RESEND_MS) return { ok: false, error: "WAIT", retryIn: Math.ceil((RESEND_MS - since) / 1000) }
  if (perPhone >= MAX_PER_PHONE_HOUR || perIp >= MAX_PER_IP_HOUR) return { ok: false, error: "LIMIT" }

  const code = newOtpCode()
  const otp = await db.otpCode.create({
    data: { phone, ip, codeHash: hashOtp(secret(), phone, code), expiresAt: new Date(now + TTL_MS) },
  })
  if (demoMode()) return { ok: true, retryIn: RESEND_MS / 1000, demoCode: code }
  try {
    // Текст должен совпадать с шаблоном, одобренным в кабинете Eskiz.
    await sendSms(phone, `${site.name}: код для входа ${code}. Никому его не сообщайте.`)
  } catch (e) {
    console.error("sendSms failed", e)
    await db.otpCode.delete({ where: { id: otp.id } })
    return { ok: false, error: "SMS_FAILED" }
  }
  // Старые коды удаляет ежедневный cron: app/api/cron/cleanup.
  return { ok: true, retryIn: RESEND_MS / 1000 }
}

export type VerifyOtpResult =
  | { ok: true; userId: string }
  | { ok: false; error: "EXPIRED" | "TOO_MANY" }
  | { ok: false; error: "WRONG"; attemptsLeft: number }

/** Проверяет последний действующий код номера; при успехе гасит его и создаёт пользователя при первом входе. */
export async function verifyOtp(phone: string, code: string): Promise<VerifyOtpResult> {
  const otp = await db.otpCode.findFirst({
    where: { phone, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  })
  if (!otp) return { ok: false, error: "EXPIRED" }

  // Попытка засчитывается атомарно, параллельный перебор не обойдёт лимит.
  const counted = await db.otpCode.updateMany({
    where: { id: otp.id, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  })
  if (counted.count === 0) return { ok: false, error: "TOO_MANY" }

  if (!sameHash(otp.codeHash, hashOtp(secret(), phone, code))) {
    const attemptsLeft = MAX_ATTEMPTS - otp.attempts - 1
    return attemptsLeft > 0 ? { ok: false, error: "WRONG", attemptsLeft } : { ok: false, error: "TOO_MANY" }
  }

  const consumed = await db.otpCode.updateMany({
    where: { id: otp.id, consumedAt: null },
    data: { consumedAt: new Date() },
  })
  if (consumed.count === 0) return { ok: false, error: "EXPIRED" }

  const user = await db.user.upsert({ where: { phone }, update: {}, create: { phone }, select: { id: true } })
  return { ok: true, userId: user.id }
}
