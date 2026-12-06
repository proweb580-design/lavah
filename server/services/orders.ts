import "server-only"

import { randomBytes } from "node:crypto"

import { Prisma } from "@/generated/prisma/client"
import { findZone, isOpenAt } from "@/lib/delivery"
import { canTransition, type OrderStatus } from "@/lib/order-status"
import { deliveryFee, priceLines } from "@/lib/pricing"
import type { Localized } from "@/lib/types"
import type { OrderInput } from "@/lib/validators/checkout"
import { db } from "@/server/db"
import { onlinePayments } from "@/server/payments/config"
import { fetchProductsFresh } from "@/server/services/catalog"
import { checkPromo, type PromoResult } from "@/server/services/promo"
import { fetchSettings } from "@/server/services/settings"

export type OrderErrorCode =
  | "UNAVAILABLE"
  | "NOT_ACCEPTING"
  | "CLOSED"
  | "PICKUP_DISABLED"
  | "OUT_OF_ZONE"
  | "MIN_ORDER"
  | "PROMO"
  | "PAYMENT_UNAVAILABLE"
  | "RATE_LIMIT"

export class OrderError extends Error {
  constructor(
    public code: OrderErrorCode,
    public detail?: { minOrder?: number; promo?: PromoResult }
  ) {
    super(code)
  }
}

const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_ORDERS = 5

/**
 * Создаёт заказ. Суммы считаются заново по БД; цены из браузера не используются.
 * Повтор с тем же idempotencyKey возвращает уже созданный заказ.
 */
export async function createOrder(input: OrderInput, ctx: { userId?: string | null }) {
  const existing = await db.order.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    select: { trackingToken: true, number: true },
  })
  if (existing) return existing

  const recent = await db.order.count({
    where: { phone: input.phone, createdAt: { gte: new Date(Date.now() - RATE_WINDOW_MS) } },
  })
  if (recent >= RATE_MAX_ORDERS) throw new OrderError("RATE_LIMIT")

  const [settings, products] = await Promise.all([
    fetchSettings(),
    fetchProductsFresh([...new Set(input.lines.map((l) => l.productId))]),
  ])
  if (!settings.acceptingOrders) throw new OrderError("NOT_ACCEPTING")
  if (!isOpenAt(settings, new Date())) throw new OrderError("CLOSED")

  const priced = priceLines(products, input.lines)
  if (priced.some((l) => l.status !== "ok")) throw new OrderError("UNAVAILABLE")
  const subtotal = priced.reduce((n, l) => n + l.lineTotal, 0)

  let zone: (typeof settings.zones)[number] | null = null
  if (input.type === "DELIVERY") {
    zone = findZone(settings.zones, { lat: settings.restaurantLat, lng: settings.restaurantLng }, { lat: input.lat!, lng: input.lng! })
    if (!zone) throw new OrderError("OUT_OF_ZONE")
  } else if (!settings.pickupEnabled) throw new OrderError("PICKUP_DISABLED")

  const minOrder = zone?.minOrder ?? settings.minOrder
  if (subtotal < minOrder) throw new OrderError("MIN_ORDER", { minOrder })

  let discount = 0
  if (input.promoCode) {
    const promo = await checkPromo(input.promoCode, subtotal, input.phone)
    if (promo.status !== "applied") throw new OrderError("PROMO", { promo })
    discount = promo.discount
  }

  const fee = zone ? deliveryFee({ fee: zone.fee, freeDeliveryFrom: settings.freeDeliveryFrom }, subtotal - discount) : 0
  const total = subtotal - discount + fee

  const online = input.paymentMethod === "PAYME" || input.paymentMethod === "CLICK"
  if (online && !onlinePayments()[input.paymentMethod as "PAYME" | "CLICK"]) throw new OrderError("PAYMENT_UNAVAILABLE")

  // Снимок позиций: правка каталога не меняет историю заказа.
  const byId = new Map(products.map((p) => [p.id, p]))
  const items = priced.map((line) => {
    const product = byId.get(line.productId)!
    const size = product.sizes.find((s) => s.id === line.sizeId)!
    const options = product.optionGroups
      .flatMap((g) => g.options)
      .filter((o) => line.optionIds.includes(o.id))
      .map((o) => ({ name: o.name, price: o.price }))
    return {
      productId: product.id,
      productName: product.name,
      sizeId: size.id,
      optionIds: line.optionIds,
      sizeName: product.sizes.length > 1 ? size.name : Prisma.DbNull,
      options,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    }
  })

  const trackingToken = randomBytes(18).toString("base64url")
  const delivery = input.type === "DELIVERY"

  try {
    return await db.$transaction(async (tx) => {
      let promoCodeId: string | null = null
      if (input.promoCode) {
        // Атомарно занимаем использование: не превысим maxUses при одновременных заказах.
        const promo = await tx.promoCode.findUniqueOrThrow({ where: { code: input.promoCode } })
        const taken = await tx.promoCode.updateMany({
          where: {
            id: promo.id,
            isActive: true,
            OR: [{ maxUses: null }, { usedCount: { lt: tx.promoCode.fields.maxUses } }],
          },
          data: { usedCount: { increment: 1 } },
        })
        if (taken.count === 0) throw new OrderError("PROMO", { promo: { status: "limit", code: input.promoCode } })
        promoCodeId = promo.id
      }

      const order = await tx.order.create({
        data: {
          idempotencyKey: input.idempotencyKey,
          trackingToken,
          userId: ctx.userId ?? null,
          type: input.type,
          paymentMethod: input.paymentMethod,
          paymentStatus: online ? "PENDING" : "NOT_REQUIRED",
          customerName: input.name,
          phone: input.phone,
          street: delivery ? input.street : "",
          entrance: delivery ? input.entrance : "",
          floor: delivery ? input.floor : "",
          apartment: delivery ? input.apartment : "",
          intercom: delivery ? input.intercom : "",
          lat: delivery ? input.lat : null,
          lng: delivery ? input.lng : null,
          comment: input.comment,
          locale: input.locale,
          subtotal,
          discount,
          deliveryFee: fee,
          total,
          etaMinutes: zone?.etaMinutes ?? 20,
          zoneId: zone?.id ?? null,
          promoCodeId,
          items: { create: items },
          events: { create: { status: "ACCEPTED" } },
        },
        select: { id: true, trackingToken: true, number: true },
      })
      if (promoCodeId)
        await tx.promoRedemption.create({
          data: { promoCodeId, orderId: order.id, phone: input.phone, userId: ctx.userId ?? null },
        })
      return { trackingToken: order.trackingToken, number: order.number }
    })
  } catch (e) {
    // Два одинаковых запроса одновременно: второй получает уже созданный заказ.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const dup = await db.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        select: { trackingToken: true, number: true },
      })
      if (dup) return dup
    }
    throw e
  }
}

/** Заказ для страницы отслеживания по секретному токену из ссылки. */
export async function getOrderByToken(token: string) {
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    include: { items: { orderBy: { id: "asc" } }, events: { orderBy: { createdAt: "asc" } } },
  })
  if (!order) return null
  return {
    ...order,
    items: order.items.map((i) => ({
      ...i,
      productName: i.productName as Localized,
      sizeName: i.sizeName as Localized | null,
      options: i.options as { name: Localized; price: number }[],
    })),
  }
}

export async function getOrderStatus(token: string) {
  return db.order.findUnique({
    where: { trackingToken: token },
    select: { status: true, paymentStatus: true, updatedAt: true },
  })
}

/**
 * Единственный способ сменить статус: админка, а в будущем кабинет курьера.
 * Проверка прав делается вызывающим кодом (requireAdmin / requireCourier).
 */
export async function changeOrderStatus(orderId: string, to: OrderStatus, actorId: string | null) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { status: true, type: true } })
    if (!canTransition(order.type, order.status, to)) throw new Error(`Нельзя перевести заказ из ${order.status} в ${to}`)
    // Условие по старому статусу защищает от гонки двух операторов.
    const updated = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } })
    if (updated.count === 0) throw new Error("Статус уже изменили, обновите страницу")
    await tx.orderStatusEvent.create({ data: { orderId, status: to, actorId } })
    // Отменённый заказ возвращает промокод клиенту.
    if (to === "CANCELLED") {
      const redemption = await tx.promoRedemption.findUnique({ where: { orderId } })
      if (redemption) {
        await tx.promoRedemption.delete({ where: { orderId } })
        await tx.promoCode.update({ where: { id: redemption.promoCodeId }, data: { usedCount: { decrement: 1 } } })
      }
    }
  })
}
