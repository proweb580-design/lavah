import "server-only"

import { notFound, redirect } from "next/navigation"

import { getUser } from "@/server/auth"

/** Для страниц админки: гостя на вход, не-админа на 404 (не раскрываем, что раздел есть). */
export async function adminPage(next = "/admin") {
  const user = await getUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  if (user.role !== "ADMIN") notFound()
  return user
}

export class ForbiddenError extends Error {}

/** Для Server Actions админки: каждое действие проверяет роль заново, роль читается из БД. */
export async function requireAdmin() {
  const user = await getUser()
  if (user?.role !== "ADMIN") throw new ForbiddenError("FORBIDDEN")
  return user
}

export type ActionResult = { ok: true } | { ok: false; error: string }

/** Обёртка действия админки: проверка роли, понятная ошибка вместо падения. */
export async function adminAction(fn: (admin: Awaited<ReturnType<typeof requireAdmin>>) => Promise<void | string>): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    const error = await fn(admin)
    return error ? { ok: false, error } : { ok: true }
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Нет доступа" }
    console.error("admin action failed", e)
    return { ok: false, error: "Не удалось сохранить. Попробуйте ещё раз." }
  }
}
