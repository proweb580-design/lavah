// Расчёт корзины без доступа к БД: его используют и сервер (quote, создание заказа), и тесты.
// Все суммы в тийинах, только целые числа.
import type { Product } from "@/lib/types"

export type CartLineInput = { productId: string; sizeId: string; optionIds: string[]; quantity: number }

export type PricedLine = CartLineInput & {
  status: "ok" | "unavailable"
  unitPrice: number
  lineTotal: number
}

export function priceLines(products: Product[], lines: CartLineInput[]): PricedLine[] {
  const byId = new Map(products.map((p) => [p.id, p]))
  return lines.map((line) => {
    const product = byId.get(line.productId)
    const size = product?.sizes.find((s) => s.id === line.sizeId)
    if (!product || !size || !product.isAvailable) return { ...line, status: "unavailable", unitPrice: 0, lineTotal: 0 }

    let ok = true
    let optionsPrice = 0
    for (const group of product.optionGroups) {
      const picked = group.options.filter((o) => line.optionIds.includes(o.id))
      if (picked.length > group.max) ok = false
      for (const o of picked) {
        if (!o.isAvailable) ok = false
        optionsPrice += o.price
      }
    }
    // Доп, которого нет у товара (подмена id), делает строку недействительной.
    const known = new Set(product.optionGroups.flatMap((g) => g.options.map((o) => o.id)))
    if (line.optionIds.some((id) => !known.has(id))) ok = false

    const unitPrice = size.price + optionsPrice
    return ok
      ? { ...line, status: "ok", unitPrice, lineTotal: unitPrice * line.quantity }
      : { ...line, status: "unavailable", unitPrice, lineTotal: 0 }
  })
}

export type PromoRule = {
  type: "PERCENT" | "FIXED"
  value: number
  minOrder: number
  maxDiscount: number | null
}

/** Скидка по промокоду: целые сумы вниз, не больше суммы товаров. */
export function promoDiscount(rule: PromoRule, subtotal: number) {
  if (subtotal < rule.minOrder) return 0
  let discount = rule.type === "PERCENT" ? Math.floor((subtotal * rule.value) / 100) : rule.value
  if (rule.maxDiscount != null) discount = Math.min(discount, rule.maxDiscount)
  discount = Math.min(discount, subtotal)
  return Math.floor(discount / 100) * 100
}

export type DeliveryRule = { fee: number; freeDeliveryFrom: number | null }

/** Доставка бесплатна, если сумма после скидки достигла порога. */
export function deliveryFee(rule: DeliveryRule, amountAfterDiscount: number) {
  return rule.freeDeliveryFrom != null && amountAfterDiscount >= rule.freeDeliveryFrom ? 0 : rule.fee
}
