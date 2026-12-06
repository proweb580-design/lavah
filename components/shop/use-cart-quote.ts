"use client"

import { useTranslations } from "next-intl"
import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"

import type { CartQuote } from "@/server/services/cart"
import { useCart } from "@/stores/cart"

/** Пересчитывает корзину на сервере при каждом изменении и подтягивает актуальные цены. */
export function useCartQuote(
  delivery?: {
    type: "DELIVERY" | "PICKUP"
    lat: number | null
    lng: number | null
  } | null
) {
  const t = useTranslations("cart")
  const lines = useCart((s) => s.lines)
  const promoCode = useCart((s) => s.promoCode)
  const syncPrices = useCart((s) => s.syncPrices)
  const [quote, setQuote] = useState<CartQuote | null>(null)
  const [pending, startTransition] = useTransition()

  // Цены не входят в запрос: сервер считает их сам.
  const payload = {
    lines: lines.map(({ productId, sizeId, optionIds, quantity }) => ({
      productId,
      sizeId,
      optionIds,
      quantity,
    })),
    promoCode,
    delivery: delivery ?? null,
  }
  const signature = JSON.stringify(payload)

  useEffect(() => {
    if (payload.lines.length === 0) return
    const abort = new AbortController()
    const id = setTimeout(
      () =>
        startTransition(async () => {
          const res: { ok: boolean; quote: CartQuote } | null = await fetch(
            "/api/cart/quote",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: signature,
              signal: abort.signal,
            }
          )
            .then((r) => r.json())
            .catch(() => null)
          if (abort.signal.aborted || !res?.ok) return
          setQuote(res.quote)
          const changed: Record<string, number> = {}
          res.quote.lines.forEach((q, i) => {
            const line = lines[i]
            if (line && q.status === "ok" && q.unitPrice !== line.unitPrice)
              changed[line.key] = q.unitPrice
          })
          if (Object.keys(changed).length) {
            syncPrices(changed)
            toast.info(t("pricesUpdated"))
          }
        }),
      250
    )
    return () => {
      abort.abort()
      clearTimeout(id)
    }
    // Пересчёт только при изменении состава корзины или промокода.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  // Пока ответ не пришёл или корзина изменилась, старый расчёт не показываем как точный.
  const fresh = quote && quote.lines.length === lines.length ? quote : null
  return { quote: lines.length ? fresh : null, pending }
}
