import "server-only"

import { promoDiscount } from "@/lib/pricing"
import { db } from "@/server/db"

export type PromoResult =
  | { status: "applied"; code: string; discount: number; firstOrderOnly: boolean }
  | { status: "invalid" | "expired" | "limit" | "used" | "firstOrderOnly"; code: string }
  | { status: "minOrder"; code: string; minOrder: number }

/**
 * Проверяет промокод для суммы товаров. Ограничения «первый заказ» и «раз на клиента»
 * проверяются, только когда известен телефон (при оформлении).
 */
export async function checkPromo(code: string, subtotal: number, phone?: string): Promise<PromoResult> {
  const promo = await db.promoCode.findUnique({ where: { code } })
  if (!promo || !promo.isActive) return { status: "invalid", code }
  const now = new Date()
  if ((promo.startsAt && promo.startsAt > now) || (promo.endsAt && promo.endsAt <= now)) return { status: "expired", code }
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) return { status: "limit", code }
  if (subtotal < promo.minOrder) return { status: "minOrder", code, minOrder: promo.minOrder }

  if (phone) {
    if (promo.firstOrderOnly) {
      const previous = await db.order.count({ where: { phone, status: { not: "CANCELLED" } } })
      if (previous > 0) return { status: "firstOrderOnly", code }
    }
    if (promo.perUserLimit != null) {
      const uses = await db.promoRedemption.count({ where: { promoCodeId: promo.id, phone } })
      if (uses >= promo.perUserLimit) return { status: "used", code }
    }
  }

  return { status: "applied", code, discount: promoDiscount(promo, subtotal), firstOrderOnly: promo.firstOrderOnly }
}
