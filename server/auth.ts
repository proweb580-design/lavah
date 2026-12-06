import "server-only"

import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { cache } from "react"

import { db } from "@/server/db"

const COOKIE = "lavah_session"
const MAX_AGE_S = 30 * 24 * 60 * 60

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex")

/** Новая сессия: случайный токен в httpOnly-cookie, в БД только его хеш. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url")
  await db.session.create({
    data: { tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + MAX_AGE_S * 1000) },
  })
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  })
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } })
  jar.delete(COOKIE)
}

/** Текущий пользователь или null. Роль читается из БД, поэтому её отзыв действует сразу. */
export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: { expiresAt: true, user: { select: { id: true, phone: true, name: true, role: true } } },
  })
  if (!session || session.expiresAt < new Date()) return null
  return session.user
})

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>
