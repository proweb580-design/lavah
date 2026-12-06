import "server-only"

import { findZone, isOpenAt } from "@/lib/delivery"
import { deliveryFee, priceLines, type CartLineInput } from "@/lib/pricing"
import { getProducts } from "@/server/services/catalog"
import { checkPromo } from "@/server/services/promo"
import { getSettings } from "@/server/services/settings"

/** Расчёт корзины по ценам из БД. Цены из браузера не используются. */
export async function quoteCart(input: {
  lines: CartLineInput[]
  promoCode?: string | null
  // Есть только при оформлении: тогда доставка считается точно по точке на карте.
  delivery?: { type: "DELIVERY" | "PICKUP"; lat: number | null; lng: number | null } | null
}) {
  const [products, settings] = await Promise.all([getProducts(), getSettings()])
  const lines = priceLines(products, input.lines)
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0)
  const promo = input.promoCode ? await checkPromo(input.promoCode, subtotal) : null
  const discount = promo?.status === "applied" ? promo.discount : 0
  const afterDiscount = subtotal - discount

  // Точная стоимость доставки зависит от адреса (этап 6); здесь минимальная по зонам.
  const minZoneFee = settings.zones.length ? Math.min(...settings.zones.map((z) => z.fee)) : 0
  const feeFrom = deliveryFee({ fee: minZoneFee, freeDeliveryFrom: settings.freeDeliveryFrom }, afterDiscount)

  // Точный расчёт для оформления.
  let checkout = null
  if (input.delivery) {
    const { type, lat, lng } = input.delivery
    const zone =
      type === "DELIVERY" && lat != null && lng != null
        ? findZone(settings.zones, { lat: settings.restaurantLat, lng: settings.restaurantLng }, { lat, lng })
        : null
    const fee = zone ? deliveryFee({ fee: zone.fee, freeDeliveryFrom: settings.freeDeliveryFrom }, afterDiscount) : 0
    checkout = {
      type,
      hasLocation: lat != null && lng != null,
      outOfZone: type === "DELIVERY" && lat != null && lng != null && !zone,
      fee,
      etaMinutes: type === "DELIVERY" ? (zone?.etaMinutes ?? null) : 20,
      minOrder: zone?.minOrder ?? settings.minOrder,
      total: afterDiscount + fee,
    }
  }

  return {
    checkout,
    isOpen: isOpenAt(settings, new Date()),
    hours: { opensAt: settings.opensAt, closesAt: settings.closesAt },
    lines: lines.map(({ status, unitPrice, lineTotal }) => ({ status, unitPrice, lineTotal })),
    subtotal,
    discount,
    promo,
    total: afterDiscount,
    delivery: {
      feeFrom,
      freeDeliveryFrom: settings.freeDeliveryFrom,
      leftToFree: settings.freeDeliveryFrom == null ? null : Math.max(0, settings.freeDeliveryFrom - afterDiscount),
    },
    minOrder: settings.minOrder,
    acceptingOrders: settings.acceptingOrders,
    hasUnavailable: lines.some((l) => l.status === "unavailable"),
  }
}

export type CartQuote = Awaited<ReturnType<typeof quoteCart>>
