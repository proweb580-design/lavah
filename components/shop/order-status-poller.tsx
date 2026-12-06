"use client"

import { useTranslations } from "next-intl"
import { useEffect, useRef } from "react"
import { toast } from "sonner"

import { useRouter } from "@/i18n/navigation"
import { FINAL_STATUSES, type OrderStatus } from "@/lib/order-status"

type PaymentStatus = "NOT_REQUIRED" | "PENDING" | "PAID" | "CANCELLED" | "REFUNDED"

const INTERVAL_MS = 15_000

/** Опрашивает статус, пока заказ не завершён; при смене обновляет страницу и показывает уведомление. */
export function OrderStatusPoller({
  token,
  status,
  paymentStatus,
}: {
  token: string
  status: OrderStatus
  paymentStatus: PaymentStatus
}) {
  const t = useTranslations("order")
  const router = useRouter()
  const known = useRef({ status, paymentStatus })

  useEffect(() => {
    known.current = { status, paymentStatus }
  }, [status, paymentStatus])

  useEffect(() => {
    if (FINAL_STATUSES.includes(status)) return
    let stopped = false
    const tick = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/orders/${token}/status`, { cache: "no-store" })
        if (!res.ok || stopped) return
        const data = (await res.json()) as { status: OrderStatus; paymentStatus: PaymentStatus }
        const before = known.current
        if (data.status === before.status && data.paymentStatus === before.paymentStatus) return
        known.current = data
        if (data.status !== before.status) toast.info(t("statusChanged", { status: t(`status.${data.status}`) }))
        // Оплата подтверждается провайдером на сервере: страница узнаёт об этом опросом, а не из ссылки возврата.
        else toast.info(t("paymentChanged", { status: t(`paymentStatus.${data.paymentStatus}`) }))
        router.refresh()
      } catch {
        // Сеть пропала: попробуем на следующем шаге.
      }
    }
    const id = setInterval(tick, INTERVAL_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      stopped = true
      clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [status, token, router, t])

  return null
}
