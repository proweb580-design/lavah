"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getUser } from "@/server/auth"
import { db } from "@/server/db"
import { reorderLines } from "@/server/services/account"

const id = z.string().min(1).max(40)

export async function updateNameAction(name: unknown) {
  const user = await getUser()
  const parsed = z.string().trim().min(2).max(60).safeParse(name)
  if (!user || !parsed.success) return { ok: false }
  await db.user.update({ where: { id: user.id }, data: { name: parsed.data } })
  revalidatePath("/[locale]/account", "page")
  return { ok: true }
}

export async function deleteAddressAction(addressId: unknown) {
  const user = await getUser()
  const parsed = id.safeParse(addressId)
  if (!user || !parsed.success) return { ok: false }
  // Фильтр по userId: чужой адрес удалить нельзя.
  await db.address.deleteMany({ where: { id: parsed.data, userId: user.id } })
  revalidatePath("/[locale]/account", "page")
  return { ok: true }
}

export async function setDefaultAddressAction(addressId: unknown) {
  const user = await getUser()
  const parsed = id.safeParse(addressId)
  if (!user || !parsed.success) return { ok: false }
  await db.$transaction([
    db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    db.address.updateMany({ where: { id: parsed.data, userId: user.id }, data: { isDefault: true } }),
  ])
  revalidatePath("/[locale]/account", "page")
  return { ok: true }
}

export async function reorderAction(orderId: unknown) {
  const user = await getUser()
  const parsed = id.safeParse(orderId)
  if (!user || !parsed.success) return null
  return reorderLines(user, parsed.data)
}
