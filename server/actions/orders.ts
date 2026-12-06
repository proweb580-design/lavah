"use server"

import { orderSchema } from "@/lib/validators/checkout"
import { getUser } from "@/server/auth"
import { paymentUrl } from "@/server/payments/config"
import { db } from "@/server/db"
import { rememberAddress } from "@/server/services/account"
import { createOrder, OrderError } from "@/server/services/orders"

export type CreateOrderResult =
  | { ok: true; trackingToken: string; number: number; payUrl: string | null }
  | { ok: false; error: string; minOrder?: number; promoStatus?: string }

export async function createOrderAction(input: unknown): Promise<CreateOrderResult> {
  const parsed = orderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "INVALID" }
  try {
    const user = await getUser()
    const order = await createOrder(parsed.data, { userId: user?.id ?? null })
    const d = parsed.data
    // Имя из первого заказа попадает в профиль.
    if (user && !user.name)
      await db.user.update({ where: { id: user.id }, data: { name: d.name } }).catch((e) => console.error("save name failed", e))
    if (user && d.type === "DELIVERY")
      // Сохранение адреса не должно ломать уже созданный заказ.
      await rememberAddress(user.id, {
        street: d.street,
        entrance: d.entrance,
        floor: d.floor,
        apartment: d.apartment,
        intercom: d.intercom,
        lat: d.lat,
        lng: d.lng,
      }).catch((e) => console.error("rememberAddress failed", e))
    // Онлайн-оплата: сразу отправляем клиента к провайдеру. Оплатить можно и позже со страницы заказа.
    const full = await db.order.findUniqueOrThrow({
      where: { trackingToken: order.trackingToken },
      select: { number: true, total: true, trackingToken: true, locale: true, paymentMethod: true, paymentStatus: true },
    })
    const payUrl = full.paymentStatus === "PENDING" ? paymentUrl(full) : null
    return { ok: true, ...order, payUrl }
  } catch (e) {
    if (e instanceof OrderError)
      return { ok: false, error: e.code, minOrder: e.detail?.minOrder, promoStatus: e.detail?.promo?.status }
    console.error("createOrder failed", e)
    return { ok: false, error: "UNKNOWN" }
  }
}
