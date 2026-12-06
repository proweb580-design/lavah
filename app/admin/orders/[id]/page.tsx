import { ArrowLeftIcon, ExternalLinkIcon, MapPinIcon, PhoneIcon } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { AutoRefresh } from "@/components/admin/client"
import { OrderActions } from "@/components/admin/order-actions"
import { AdminHeader, dateTime, money, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL, StatusBadge } from "@/components/admin/ui"
import type { Localized } from "@/lib/types"
import { formatPhone } from "@/lib/phone"
import { cn } from "@/lib/utils"
import { adminPage } from "@/server/admin"
import { db } from "@/server/db"

export const metadata = { title: "Заказ" }

const TX_STATE: Record<number, string> = { 1: "создана", 2: "оплачена", [-1]: "отменена", [-2]: "возврат" }

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params
  await adminPage(`/admin/orders/${id}`)
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: { orderBy: { id: "asc" } },
      events: { orderBy: { createdAt: "asc" }, include: { actor: { select: { name: true, phone: true } } } },
      promoCode: { select: { code: true } },
      zone: { select: { name: true } },
      payments: { orderBy: { createdAt: "asc" } },
    },
  })
  if (!order) notFound()

  const details = [
    order.entrance && `подъезд ${order.entrance}`,
    order.floor && `этаж ${order.floor}`,
    order.apartment && `кв. ${order.apartment}`,
    order.intercom && `домофон ${order.intercom}`,
  ].filter(Boolean)

  return (
    <>
      <AutoRefresh seconds={30} />
      <Link href="/admin/orders" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit")}>
        <ArrowLeftIcon data-icon="inline-start" />
        Заказы
      </Link>
      <AdminHeader
        title={`Заказ №${order.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {dateTime(order.createdAt)} · <StatusBadge status={order.status} />
            <Badge variant="secondary">{order.type === "PICKUP" ? "Самовывоз" : "Доставка"}</Badge>
          </span>
        }
      >
        <Link href={`/orders/${order.trackingToken}`} target="_blank" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          Страница клиента
          <ExternalLinkIcon data-icon="inline-end" />
        </Link>
      </AdminHeader>

      <OrderActions
        orderId={order.id}
        number={order.number}
        type={order.type}
        status={order.status}
        labels={STATUS_LABEL}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="type-title">Клиент</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{order.customerName}</span>
                <a href={`tel:${order.phone}`} className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}>
                  <PhoneIcon data-icon="inline-start" />
                  {formatPhone(order.phone)}
                </a>
              </div>
              {order.type === "DELIVERY" && (
                <div className="flex items-start gap-2">
                  <MapPinIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{order.street}</span>
                    {details.length > 0 && <span className="text-muted-foreground">{details.join(", ")}</span>}
                    <span className="text-sm text-muted-foreground">
                      Зона: {order.zone?.name ?? "—"} · ожидание {order.etaMinutes ?? "—"} мин
                    </span>
                    {order.lat != null && order.lng != null && (
                      <a
                        className="w-fit text-sm text-primary underline underline-offset-4"
                        href={`https://yandex.uz/maps/?pt=${order.lng},${order.lat}&z=17&l=map`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Точка на карте
                      </a>
                    )}
                  </div>
                </div>
              )}
              {order.comment && (
                <p className="rounded-lg bg-secondary p-3">
                  <span className="font-medium">Комментарий: </span>
                  {order.comment}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="type-title">Состав</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="flex flex-col gap-3">
                {order.items.map((i) => {
                  const options = i.options as { name: Localized; price: number }[]
                  return (
                    <li key={i.id} className="flex justify-between gap-4">
                      <div>
                        <span className="font-medium">
                          {(i.productName as Localized).ru}
                          {i.sizeName && `, ${(i.sizeName as Localized).ru}`}
                        </span>{" "}
                        <span className="text-muted-foreground">× {i.quantity}</span>
                        {options.length > 0 && (
                          <div className="text-sm text-muted-foreground">+ {options.map((o) => o.name.ru).join(", ")}</div>
                        )}
                      </div>
                      <span className="tabular-nums">{money(i.lineTotal)}</span>
                    </li>
                  )
                })}
              </ul>
              <Separator />
              <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm tabular-nums">
                <dt className="text-muted-foreground">Товары</dt>
                <dd className="text-right">{money(order.subtotal)}</dd>
                {order.discount > 0 && (
                  <>
                    <dt className="text-muted-foreground">Скидка {order.promoCode?.code}</dt>
                    <dd className="text-right">−{money(order.discount)}</dd>
                  </>
                )}
                {order.type === "DELIVERY" && (
                  <>
                    <dt className="text-muted-foreground">Доставка</dt>
                    <dd className="text-right">{order.deliveryFee ? money(order.deliveryFee) : "бесплатно"}</dd>
                  </>
                )}
                <dt className="pt-1 text-base font-semibold">Итого</dt>
                <dd className="pt-1 text-right text-base font-semibold">{money(order.total)}</dd>
              </dl>
              <p className="text-sm">
                Оплата: {PAYMENT_LABEL[order.paymentMethod]}, {PAYMENT_STATUS_LABEL[order.paymentStatus]}
              </p>
              {order.payments.length > 0 && (
                <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                  {order.payments.map((p) => (
                    <li key={p.id}>
                      {p.provider} №{p.providerTxId}: {money(p.amount)}, {TX_STATE[p.state] ?? p.state} · {dateTime(p.createdAt)}
                    </li>
                  ))}
                </ul>
              )}
              {order.status === "CANCELLED" && order.paymentStatus === "PAID" && (
                <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  Заказ отменён, но оплачен онлайн: верните деньги через кабинет {PAYMENT_LABEL[order.paymentMethod]}.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">История</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-3">
              {order.events.map((e) => (
                <li key={e.id} className="flex flex-col">
                  <span className="font-medium">{STATUS_LABEL[e.status]}</span>
                  <span className="text-sm text-muted-foreground">
                    {dateTime(e.createdAt)} · {e.actor ? (e.actor.name ?? formatPhone(e.actor.phone)) : e.status === "ACCEPTED" ? "клиент" : "система"}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
