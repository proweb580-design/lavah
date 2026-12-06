"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

import type { Localized } from "@/lib/types"
import { MAX_QTY } from "@/lib/validators/cart"

/**
 * В корзине лежит выбор клиента и снимок для показа.
 * Цены здесь только для интерфейса: сервер пересчитывает всё по БД при оформлении.
 */
export type CartLine = {
  key: string
  productId: string
  slug: string
  sizeId: string
  optionIds: string[]
  quantity: number
  name: Localized
  sizeName: Localized | null // null, если у товара один размер
  optionNames: Localized[]
  image: string
  unitPrice: number // тийины: размер + допы
}

export { MAX_QTY }

export const lineKey = (
  productId: string,
  sizeId: string,
  optionIds: string[]
) => [productId, sizeId, ...optionIds.toSorted()].join("|")

type CartState = {
  lines: CartLine[]
  promoCode: string | null
  lastAddedAt: number
  add: (line: Omit<CartLine, "key">) => void
  setQuantity: (key: string, quantity: number) => void
  replace: (key: string, line: Omit<CartLine, "key">) => void
  remove: (key: string) => void
  /** Возвращает удалённую позицию на прежнее место (кнопка «Вернуть» в уведомлении). */
  restore: (line: CartLine, index: number) => void
  clear: () => void
  setPromoCode: (code: string | null) => void
  syncPrices: (prices: Record<string, number>) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      promoCode: null,
      lastAddedAt: 0,
      add: (line) =>
        set((s) => {
          const key = lineKey(line.productId, line.sizeId, line.optionIds)
          const existing = s.lines.find((x) => x.key === key)
          const lines = existing
            ? s.lines.map((x) =>
                x.key === key
                  ? {
                      ...x,
                      quantity: Math.min(MAX_QTY, x.quantity + line.quantity),
                    }
                  : x
              )
            : [
                ...s.lines,
                { ...line, key, quantity: Math.min(MAX_QTY, line.quantity) },
              ]
          return { lines, lastAddedAt: Date.now() }
        }),
      setQuantity: (key, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((x) => x.key !== key)
              : s.lines.map((x) =>
                  x.key === key
                    ? { ...x, quantity: Math.min(MAX_QTY, quantity) }
                    : x
                ),
        })),
      // Смена допов или размера: строка может слиться с уже существующей такой же.
      replace: (key, line) =>
        set((s) => {
          const newKey = lineKey(line.productId, line.sizeId, line.optionIds)
          const rest = s.lines.filter((x) => x.key !== key)
          const twin = rest.find((x) => x.key === newKey)
          if (twin)
            return {
              lines: rest.map((x) =>
                x.key === newKey
                  ? {
                      ...x,
                      quantity: Math.min(MAX_QTY, x.quantity + line.quantity),
                    }
                  : x
              ),
            }
          const index = s.lines.findIndex((x) => x.key === key)
          const lines = [...rest]
          lines.splice(index, 0, { ...line, key: newKey })
          return { lines }
        }),
      remove: (key) =>
        set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
      restore: (line, index) =>
        set((s) =>
          s.lines.some((x) => x.key === line.key)
            ? s
            : {
                lines: [
                  ...s.lines.slice(0, index),
                  line,
                  ...s.lines.slice(index),
                ],
              }
        ),
      clear: () => set({ lines: [], promoCode: null }),
      setPromoCode: (promoCode) => set({ promoCode }),
      syncPrices: (prices) =>
        set((s) => ({
          lines: s.lines.map((x) =>
            prices[x.key] != null ? { ...x, unitPrice: prices[x.key] } : x
          ),
        })),
    }),
    {
      name: "lavah-cart",
      // v2: id товаров стали id из БД; старые корзины не совпадают с каталогом, сбрасываем.
      version: 2,
      migrate: () => ({ lines: [], promoCode: null }),
      partialize: (s) => ({ lines: s.lines }),
      // Промокоды на сайте отключены: ранее сохранённый код не восстанавливаем.
      merge: (saved, current) => ({ ...current, ...(saved as Partial<CartState>), promoCode: null }),
    }
  )
)

export const cartCount = (lines: CartLine[]) =>
  lines.reduce((n, x) => n + x.quantity, 0)
export const cartSubtotal = (lines: CartLine[]) =>
  lines.reduce((n, x) => n + x.unitPrice * x.quantity, 0)
