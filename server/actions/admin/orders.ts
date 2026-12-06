"use server"

import { z } from "zod"

import { ORDER_STATUSES } from "@/lib/order-status"
import { adminAction } from "@/server/admin"
import { db } from "@/server/db"
import { changeOrderStatus } from "@/server/services/orders"

export async function changeOrderStatusAction(orderId: unknown, to: unknown) {
  return adminAction(async (admin) => {
    const parsed = z.object({ orderId: z.string().min(1).max(40), to: z.enum(ORDER_STATUSES) }).safeParse({ orderId, to })
    if (!parsed.success) return "Неизвестный статус"
    try {
      await changeOrderStatus(parsed.data.orderId, parsed.data.to, admin.id)
    } catch (e) {
      // changeOrderStatus объясняет отказ человеческим текстом (не тот шаг, гонка двух операторов).
      if (e instanceof Error && !("code" in e)) return e.message
      throw e
    }
  })
}

/** Роль меняет только админ и не себе: так нельзя случайно остаться без администратора. */
export async function setUserRoleAction(userId: unknown, role: unknown) {
  return adminAction(async (admin) => {
    const parsed = z.object({ userId: z.string().min(1).max(40), role: z.enum(["CUSTOMER", "ADMIN", "COURIER"]) }).safeParse({ userId, role })
    if (!parsed.success) return "Неизвестная роль"
    if (parsed.data.userId === admin.id) return "Свою роль поменять нельзя"
    await db.user.update({ where: { id: parsed.data.userId }, data: { role: parsed.data.role } })
  })
}
