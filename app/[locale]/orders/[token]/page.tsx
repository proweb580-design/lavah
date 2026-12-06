import type { Metadata } from "next"
import { BikeIcon, MapPinIcon, PackageSearchIcon, StoreIcon, UserIcon, WalletIcon } from "lucide-react"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { cache } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { ButtonLink } from "@/components/shop/button-link"
import { OrderStatusPoller } from "@/components/shop/order-status-poller"
import { OrderStatusTimeline } from "@/components/shop/order-status-timeline"
import { Price } from "@/components/shop/price"
import { Container } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { formatMoneyText } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"
import { formatPhone } from "@/lib/phone"
import { paymentUrl } from "@/server/payments/config"
import { getOrderByToken } from "@/server/services/orders"
import { getSettings } from "@/server/services/settings"

export const dynamic = "force-dynamic"
// Одна выборка на запрос: и для заголовка вкладки, и для страницы.
const loadOrder = cache((token: string) => (/^[\w-]{20,40}$/.test(token) ? getOrderByToken(token) : null))

export async function generateMetadata({ params }: PageProps<"/[locale]/orders/[token]">): Promise<Metadata> {
  const { locale, token } = await params
  const [t, order] = await Promise.all([getTranslations({ locale, namespace: "order" }), loadOrder(token)])
  return { title: order ? t("title", { number: order.number }) : t("notFoundTitle"), robots: { index: false, follow: false } }
}

const INTL: Record<Locale, string> = { ru: "ru-RU", uz: "uz-Latn-UZ", en: "en-GB" }

export default async function OrderPage({ params }: PageProps<"/[locale]/orders/[token]">) {
  const { locale, token } = (await params) as { locale: Locale; token: string }
  setRequestLocale(locale)
  const t = await getTranslations()
  const order = await loadOrder(token)
  if (!order) return <OrderNotFound />
  const settings = order.type === "PICKUP" ? await getSettings() : null

  const time = (d: Date) =>
    new Intl.DateTimeFormat(INTL[locale], { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" }).format(d)
  const date = new Intl.DateTimeFormat(INTL[locale], {
    timeZone: "Asia/Tashkent",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(order.createdAt)
  const times = Object.fromEntries(order.events.map((e) => [e.status, time(e.createdAt)])) as Partial<Record<OrderStatus, string>>
  const eta = order.etaMinutes ? new Date(order.createdAt.getTime() + order.etaMinutes * 60_000) : null
  const money = (v: number) => formatMoneyText(v, locale)
  const finished = order.status === "DELIVERED" || order.status === "CANCELLED"
  const awaitingPayment = order.paymentStatus === "PENDING" && order.status !== "CANCELLED"
  const payUrl = awaitingPayment ? paymentUrl(order) : null
  const address = [
    order.street,
    order.entrance && t("order.entrance", { value: order.entrance }),
    order.floor && t("order.floor", { value: order.floor }),
    order.apartment && t("order.apartment", { value: order.apartment }),
    order.intercom && t("order.intercom", { value: order.intercom }),
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <Container className="grid gap-6 pt-8 md:pt-12 lg:grid-cols-[1fr_400px] lg:items-start lg:gap-10">
      <OrderStatusPoller token={token} status={order.status} paymentStatus={order.paymentStatus} />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground">{t("order.placedAt", { date })}</p>
          <h1 className="type-display-lg text-balance">{t("order.title", { number: order.number })}</h1>
          <div className="flex flex-wrap gap-2">
            <Badge variant={order.status === "CANCELLED" ? "destructive" : order.status === "DELIVERED" ? "leaf" : "mustard"}>
              {t(`order.status.${order.status}`)}
            </Badge>
            {eta && !finished && (
              <Badge variant="secondary">
                {t(order.type === "DELIVERY" ? "order.eta" : "order.etaPickup", { time: time(eta) })}
              </Badge>
            )}
          </div>
        </div>

        <Card>
          <CardContent className="pt-2">
            <OrderStatusTimeline type={order.type} status={order.status} times={times} />
          </CardContent>
        </Card>

        {order.status === "CANCELLED" && (
          <Alert variant="destructive">
            <AlertDescription>{t("order.cancelled")}</AlertDescription>
          </Alert>
        )}
        {order.status === "DELIVERED" && (
          <Alert>
            <AlertDescription>{t("order.delivered")}</AlertDescription>
          </Alert>
        )}
        {awaitingPayment && (
          <Alert>
            <WalletIcon />
            <AlertDescription className="flex flex-col items-start gap-3">
              {payUrl ? t("order.awaitingPayment") : t("order.payUnavailable")}
              {payUrl && (
                <a href={payUrl} className={buttonVariants({ size: "lg" })}>
                  {t("order.pay", { provider: order.paymentMethod === "PAYME" ? "Payme" : "Click" })}
                </a>
              )}
            </AlertDescription>
          </Alert>
        )}
        {!finished && <p className="text-sm text-muted-foreground">{t("order.saveLink")}</p>}

        <dl className="grid gap-3 sm:grid-cols-2">
          <InfoTile icon={order.type === "DELIVERY" ? MapPinIcon : StoreIcon} title={order.type === "DELIVERY" ? t("order.deliveryTo") : t("order.pickupAt")}>
            {order.type === "DELIVERY" ? address : settings && l(settings.pickupAddress, locale)}
          </InfoTile>
          <InfoTile icon={UserIcon} title={t("order.contact")}>
            {order.customerName}, {formatPhone(order.phone)}
          </InfoTile>
          <InfoTile icon={WalletIcon} title={t("order.payment")}>
            {t(
              `checkout.${({ CASH: "cash", CARD_ON_DELIVERY: "card", PAYME: "payme", CLICK: "click" } as const)[order.paymentMethod]}`
            )}
            , {t(`order.paymentStatus.${order.paymentStatus}`)}
          </InfoTile>
          {order.comment && (
            <InfoTile icon={BikeIcon} title={t("order.comment")}>
              {order.comment}
            </InfoTile>
          )}
        </dl>
      </div>

      <Card className="lg:sticky lg:top-28">
        <CardHeader>
          <CardTitle className="type-title">{t("order.items")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="flex flex-col gap-3">
            {order.items.map((item) => {
              const details = [item.sizeName && l(item.sizeName, locale), ...item.options.map((o) => `+ ${l(o.name, locale)}`)].filter(Boolean)
              return (
                <li key={item.id} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {l(item.productName, locale)} <span className="text-muted-foreground">× {item.quantity}</span>
                    </span>
                    {details.length > 0 && <span className="block text-sm text-muted-foreground">{details.join(", ")}</span>}
                  </span>
                  <Price value={item.lineTotal} className="font-sans text-sm font-semibold" />
                </li>
              )
            })}
          </ul>
          <Separator />
          <dl className="flex flex-col gap-2 text-sm">
            <Row label={t("cart.subtotal")} value={money(order.subtotal)} />
            {order.discount > 0 && <Row label={t("cart.discount")} value={`−${money(order.discount)}`} className="text-leaf" />}
            {order.type === "DELIVERY" && (
              <Row label={t("cart.delivery")} value={order.deliveryFee ? money(order.deliveryFee) : t("cart.deliveryFree")} />
            )}
          </dl>
          <Separator />
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">{t("cart.total")}</span>
            <Price value={order.total} className="text-2xl" />
          </div>
          {finished && (
            <ButtonLink href="/menu" variant="secondary">
              {t("order.newOrder")}
            </ButtonLink>
          )}
        </CardContent>
      </Card>
    </Container>
  )
}

function InfoTile({ icon: Icon, title, children }: { icon: typeof MapPinIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg bg-card p-4 ring-1 ring-border">
      <span className="shrink-0 pt-0.5 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="type-caption-upper text-muted-foreground">{title}</dt>
        <dd className="text-sm font-medium break-words">{children}</dd>
      </div>
    </div>
  )
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between ${className ?? ""}`}>
      <dt className={className ? undefined : "text-muted-foreground"}>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}

async function OrderNotFound() {
  const t = await getTranslations()
  return (
    <Container className="py-12">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PackageSearchIcon />
          </EmptyMedia>
          <EmptyTitle>{t("order.notFoundTitle")}</EmptyTitle>
          <EmptyDescription>{t("order.notFoundText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <ButtonLink href="/account/orders">{t("nav.orders")}</ButtonLink>
        </EmptyContent>
      </Empty>
    </Container>
  )
}

