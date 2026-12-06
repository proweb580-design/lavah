import { CheckIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { STATUS_FLOW, type OrderStatus, type OrderType } from "@/lib/order-status"
import { cn } from "@/lib/utils"

/** Шкала статусов заказа: свой путь для доставки и самовывоза. */
export function OrderStatusTimeline({
  type,
  status,
  times,
}: {
  type: OrderType
  status: OrderStatus
  times: Partial<Record<OrderStatus, string>>
}) {
  const t = useTranslations("order.status")
  if (status === "CANCELLED")
    return (
      <p className="flex items-center gap-3 font-medium text-destructive">
        <span className="grid size-8 place-items-center rounded-full bg-destructive/10">
          <XIcon className="size-4" aria-hidden />
        </span>
        {t("CANCELLED")}
      </p>
    )

  const flow = STATUS_FLOW[type]
  const current = flow.indexOf(status)
  return (
    <ol className="flex flex-col">
      {flow.map((step, i) => {
        const done = i < current || (i === current && step === "DELIVERED")
        const active = i === current && !done
        return (
          <li key={step} className="relative flex gap-4 pb-6 last:pb-0" aria-current={active ? "step" : undefined}>
            {i < flow.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-8 bottom-0 left-[15px] w-0.5 transition-colors duration-500",
                  i < current ? "bg-primary" : "bg-border"
                )}
              />
            )}
            <span
              className={cn(
                "relative grid size-8 shrink-0 place-items-center rounded-full ring-2 transition-colors duration-500",
                done && "bg-primary text-primary-foreground ring-primary",
                active && "bg-card text-primary ring-primary",
                !done && !active && "bg-card text-muted-foreground ring-border"
              )}
            >
              {done ? <CheckIcon className="size-4" aria-hidden /> : <span className="text-xs font-semibold">{i + 1}</span>}
              {active && (
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full ring-2 ring-primary/40 motion-reduce:hidden" />
              )}
            </span>
            <span className="flex flex-1 items-baseline justify-between gap-3 pt-1">
              <span className={cn("font-medium", !done && !active && "text-muted-foreground")}>{t(step)}</span>
              {times[step] && <span className="text-sm text-muted-foreground tabular-nums">{times[step]}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
