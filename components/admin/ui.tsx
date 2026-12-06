import { Badge } from "@/components/ui/badge"
import { formatMoneyText } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"

/** Админка только на русском: подписи и форматы здесь, без next-intl. */
export const money = (tiyin: number) => formatMoneyText(tiyin, "ru")

const dateTimeFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Tashkent",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})
export const dateTime = (d: Date) => dateTimeFmt.format(d)

export const STATUS_LABEL: Record<OrderStatus, string> = {
  ACCEPTED: "Принят",
  COOKING: "Готовится",
  READY_FOR_COURIER: "Ждёт курьера",
  READY_FOR_PICKUP: "Готов к выдаче",
  PICKED_UP: "Курьер забрал",
  ON_THE_WAY: "В пути",
  DELIVERED: "Доставлен",
  CANCELLED: "Отменён",
}

export const PAYMENT_LABEL = {
  CASH: "Наличные",
  CARD_ON_DELIVERY: "Карта курьеру",
  PAYME: "Payme",
  CLICK: "Click",
} as const

export const PAYMENT_STATUS_LABEL = {
  NOT_REQUIRED: "при получении",
  PENDING: "ждёт оплаты",
  PAID: "оплачен",
  CANCELLED: "оплата отменена",
  REFUNDED: "возврат",
} as const

export function StatusBadge({ status }: { status: OrderStatus }) {
  const variant = status === "CANCELLED" ? "destructive" : status === "DELIVERED" ? "leaf" : status === "ACCEPTED" ? "default" : "mustard"
  return <Badge variant={variant}>{STATUS_LABEL[status]}</Badge>
}

export function AdminHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="type-display-md text-balance">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
