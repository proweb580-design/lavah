import { getLocale, getTranslations } from "next-intl/server"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ReorderButton } from "@/components/shop/account-actions"
import { ButtonLink } from "@/components/shop/button-link"
import { Price } from "@/components/shop/price"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { getUserOrders } from "@/server/services/account"

type Order = Awaited<ReturnType<typeof getUserOrders>>[number]

const INTL: Record<Locale, string> = { ru: "ru-RU", uz: "uz-Latn-UZ", en: "en-GB" }
const SHOWN_ITEMS = 3

export const statusVariant = (status: string) =>
  status === "CANCELLED" ? "destructive" : status === "DELIVERED" ? "leaf" : "mustard"

export async function OrderList({ orders }: { orders: Order[] }) {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations()
  const date = new Intl.DateTimeFormat(INTL[locale], {
    timeZone: "Asia/Tashkent",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => {
        const items = o.items.slice(0, SHOWN_ITEMS).map((i) => `${l(i.productName, locale)} × ${i.quantity}`)
        if (o.items.length > SHOWN_ITEMS) items.push(t("account.more", { count: o.items.length - SHOWN_ITEMS }))
        return (
          <li key={o.id}>
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <CardTitle className="type-title">{t("order.title", { number: o.number })}</CardTitle>
                  <p className="text-sm text-muted-foreground">{date.format(o.createdAt)}</p>
                </div>
                <Badge variant={statusVariant(o.status)}>{t(`order.status.${o.status}`)}</Badge>
              </CardHeader>
              <CardContent className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm text-pretty text-muted-foreground">{items.join(", ")}</p>
                <Price value={o.total} />
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2">
                <ButtonLink href={`/orders/${o.trackingToken}`} variant="outline" size="sm">
                  {t("account.details")}
                </ButtonLink>
                <ReorderButton orderId={o.id} />
              </CardFooter>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
