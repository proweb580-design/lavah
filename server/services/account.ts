import "server-only"

import type { Localized } from "@/lib/types"
import type { CurrentUser } from "@/server/auth"
import { db } from "@/server/db"
import { fetchProductsFresh } from "@/server/services/catalog"

const MAX_ADDRESSES = 10

export type SavedAddress = {
  id: string
  street: string
  entrance: string
  floor: string
  apartment: string
  intercom: string
  lat: number | null
  lng: number | null
  isDefault: boolean
}

export function getAddresses(userId: string): Promise<SavedAddress[]> {
  return db.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      street: true,
      entrance: true,
      floor: true,
      apartment: true,
      intercom: true,
      lat: true,
      lng: true,
      isDefault: true,
    },
  })
}

/** Адрес из заказа с доставкой попадает в профиль, если такого ещё нет. Первый становится основным. */
export async function rememberAddress(userId: string, a: Omit<SavedAddress, "id" | "isDefault">) {
  const existing = await db.address.findMany({ where: { userId }, select: { street: true, apartment: true } })
  const same = existing.some(
    (x) => x.street.toLowerCase() === a.street.toLowerCase() && x.apartment.toLowerCase() === a.apartment.toLowerCase()
  )
  if (same || existing.length >= MAX_ADDRESSES) return
  await db.address.create({ data: { ...a, userId, isDefault: existing.length === 0 } })
}

/** Заказы пользователя: оформленные под входом и прежние гостевые на тот же (подтверждённый кодом) номер. */
export async function getUserOrders(user: CurrentUser) {
  const orders = await db.order.findMany({
    where: { OR: [{ userId: user.id }, { phone: user.phone }] },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      trackingToken: true,
      status: true,
      type: true,
      total: true,
      createdAt: true,
      items: { select: { productName: true, quantity: true }, orderBy: { id: "asc" } },
    },
  })
  return orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i, productName: i.productName as Localized })) }))
}

/** Позиции прошлого заказа для корзины по текущему каталогу; недоступные пропускаются. */
export async function reorderLines(user: CurrentUser, orderId: string) {
  const order = await db.order.findFirst({
    where: { id: orderId, OR: [{ userId: user.id }, { phone: user.phone }] },
    select: { items: { select: { productId: true, sizeId: true, optionIds: true, quantity: true }, orderBy: { id: "asc" } } },
  })
  if (!order) return null
  const products = new Map((await fetchProductsFresh([...new Set(order.items.map((i) => i.productId))])).map((p) => [p.id, p]))

  let skipped = 0
  const lines = order.items.flatMap((item) => {
    const product = products.get(item.productId)
    // У заказов до этапа 7 размер не сохранён: берём размер по умолчанию.
    const size = item.sizeId
      ? product?.sizes.find((s) => s.id === item.sizeId)
      : (product?.sizes.find((s) => s.isDefault) ?? product?.sizes[0])
    const options = product?.optionGroups.flatMap((g) => g.options).filter((o) => item.optionIds.includes(o.id)) ?? []
    if (!product || !product.isAvailable || !size || options.length !== item.optionIds.length || options.some((o) => !o.isAvailable)) {
      skipped++
      return []
    }
    return [
      {
        productId: product.id,
        slug: product.slug,
        sizeId: size.id,
        optionIds: options.map((o) => o.id),
        quantity: item.quantity,
        name: product.name,
        sizeName: product.sizes.length > 1 ? size.name : null,
        optionNames: options.map((o) => o.name),
        image: product.image,
        unitPrice: size.price + options.reduce((n, o) => n + o.price, 0),
      },
    ]
  })
  return { lines, skipped }
}
