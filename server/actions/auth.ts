"use server"

import { headers } from "next/headers"
import { z } from "zod"

import { uzPhone } from "@/lib/validators/checkout"
import { createSession, destroySession } from "@/server/auth"
import { requestOtp, verifyOtp } from "@/server/services/otp"

// На Vercel первый адрес в x-forwarded-for ставит сама платформа.
async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || null
}

export async function requestOtpAction(phone: unknown) {
  const parsed = uzPhone.safeParse(phone)
  if (!parsed.success) return { ok: false as const, error: "PHONE" as const }
  return requestOtp(parsed.data, await clientIp())
}

const verifySchema = z.object({ phone: uzPhone, code: z.string().regex(/^\d{6}$/) })

export async function verifyOtpAction(input: unknown) {
  const parsed = verifySchema.safeParse(input)
  if (!parsed.success) return { ok: false as const, error: "WRONG" as const, attemptsLeft: undefined }
  const res = await verifyOtp(parsed.data.phone, parsed.data.code)
  if (!res.ok) return res
  await createSession(res.userId)
  return { ok: true as const }
}

export async function logoutAction() {
  await destroySession()
}
