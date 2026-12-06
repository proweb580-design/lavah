"use server"

import { updateTag } from "next/cache"
import { z } from "zod"

import { promoSchema, settingsSchema, toTiyin, zoneSchema } from "@/lib/validators/admin"
import { Prisma } from "@/generated/prisma/client"
import { adminAction } from "@/server/admin"
import { db } from "@/server/db"
import { SETTINGS_TAG } from "@/server/services/settings"

const INVALID = "Проверьте поля формы"
const id = z.string().min(1).max(40)

export async function saveSettingsAction(input: unknown) {
  return adminAction(async () => {
    const parsed = settingsSchema.safeParse(input)
    if (!parsed.success) return INVALID
    const d = parsed.data
    await db.settings.update({
      where: { id: 1 },
      data: {
        ...d,
        minOrder: toTiyin(d.minOrder),
        freeDeliveryFrom: d.freeDeliveryFrom == null ? null : toTiyin(d.freeDeliveryFrom),
      },
    })
    updateTag(SETTINGS_TAG)
  })
}

/** Быстрый стоп приёма заказов (кухня перегружена, закончились продукты). */
export async function setAcceptingOrdersAction(value: unknown) {
  return adminAction(async () => {
    await db.settings.update({ where: { id: 1 }, data: { acceptingOrders: z.boolean().parse(value) } })
    updateTag(SETTINGS_TAG)
  })
}

export async function saveZoneAction(zoneId: unknown, input: unknown) {
  return adminAction(async () => {
    const parsed = zoneSchema.safeParse(input)
    if (!parsed.success) return INVALID
    const d = parsed.data
    const data = { ...d, fee: toTiyin(d.fee), minOrder: d.minOrder == null ? null : toTiyin(d.minOrder) }
    if (zoneId == null) await db.deliveryZone.create({ data })
    else await db.deliveryZone.update({ where: { id: id.parse(zoneId) }, data })
    updateTag(SETTINGS_TAG)
  })
}

/** Зону со ссылками из заказов не удаляем, а выключаем: история заказов остаётся целой. */
export async function deleteZoneAction(zoneId: unknown) {
  return adminAction(async () => {
    const zid = id.parse(zoneId)
    const used = await db.order.count({ where: { zoneId: zid } })
    if (used) await db.deliveryZone.update({ where: { id: zid }, data: { isActive: false } })
    else await db.deliveryZone.delete({ where: { id: zid } })
    updateTag(SETTINGS_TAG)
  })
}

// Промокоды проверяются по БД при каждом расчёте корзины, кеш сбрасывать не нужно.
export async function savePromoAction(promoId: unknown, input: unknown) {
  return adminAction(async () => {
    const parsed = promoSchema.safeParse(input)
    if (!parsed.success) return INVALID
    const d = parsed.data
    const data = {
      ...d,
      value: d.type === "FIXED" ? toTiyin(d.value) : d.value,
      minOrder: toTiyin(d.minOrder),
      maxDiscount: d.maxDiscount == null ? null : toTiyin(d.maxDiscount),
      // Даты по Ташкенту: с начала первого дня до конца последнего.
      startsAt: d.startsAt ? new Date(`${d.startsAt}T00:00:00+05:00`) : null,
      endsAt: d.endsAt ? new Date(`${d.endsAt}T23:59:59+05:00`) : null,
    }
    try {
      if (promoId == null) await db.promoCode.create({ data })
      else await db.promoCode.update({ where: { id: id.parse(promoId) }, data })
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return "Такой промокод уже есть"
      throw e
    }
  })
}

export async function setPromoActiveAction(promoId: unknown, value: unknown) {
  return adminAction(async () => {
    await db.promoCode.update({ where: { id: id.parse(promoId) }, data: { isActive: z.boolean().parse(value) } })
  })
}
