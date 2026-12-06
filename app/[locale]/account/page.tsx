import type { Metadata } from "next"
import { ArrowRightIcon, MapPinIcon } from "lucide-react"
import NextLink from "next/link"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AddressActions, LogoutButton, NameForm } from "@/components/shop/account-actions"
import { ButtonLink } from "@/components/shop/button-link"
import { OrderList, statusVariant } from "@/components/shop/order-list"
import { Container, PageHeader } from "@/components/shop/section"
import { redirect } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { FINAL_STATUSES, type OrderStatus } from "@/lib/order-status"
import { formatPhone } from "@/lib/phone"
import { getUser } from "@/server/auth"
import { getAddresses, getUserOrders } from "@/server/services/account"

const RECENT = 3

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "account" })
  return { title: t("title"), robots: { index: false } }
}

export default async function Page({ params }: PageProps<"/[locale]/account">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const user = await getUser()
  if (!user) return redirect({ href: { pathname: "/login", query: { next: "/account" } }, locale })
  const t = await getTranslations()
  const [addresses, orders] = await Promise.all([getAddresses(user.id), getUserOrders(user)])
  const active = orders.filter((o) => !FINAL_STATUSES.includes(o.status as OrderStatus))

  const addressLine = (a: (typeof addresses)[number]) =>
    [
      a.entrance && t("order.entrance", { value: a.entrance }),
      a.floor && t("order.floor", { value: a.floor }),
      a.apartment && t("order.apartment", { value: a.apartment }),
    ]
      .filter(Boolean)
      .join(", ")

  return (
    <>
      <PageHeader title={user.name ? t("account.greetingName", { name: user.name }) : t("account.greeting")} />
      <Container className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
        <div className="flex flex-col gap-8">
          {active.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="type-title">{t("account.current")}</h2>
              {active.map((o) => (
                <ButtonLink
                  key={o.id}
                  href={`/orders/${o.trackingToken}`}
                  variant="outline"
                  size="lg"
                  className="h-auto justify-between gap-3 py-4"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    {t("order.title", { number: o.number })}
                    <Badge variant={statusVariant(o.status)}>{t(`order.status.${o.status}`)}</Badge>
                  </span>
                  <ArrowRightIcon data-icon="inline-end" />
                </ButtonLink>
              ))}
            </section>
          )}

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="type-title">{t("account.orders")}</h2>
              {orders.length > 0 && (
                <ButtonLink href="/account/orders" variant="ghost" size="sm">
                  {t("account.allOrders")}
                  <ArrowRightIcon data-icon="inline-end" />
                </ButtonLink>
              )}
            </div>
            {orders.length === 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>{t("account.noOrders")}</CardTitle>
                  <CardDescription>{t("account.noOrdersText")}</CardDescription>
                </CardHeader>
                <CardFooter>
                  <ButtonLink href="/menu">{t("common.toMenu")}</ButtonLink>
                </CardFooter>
              </Card>
            ) : (
              <OrderList orders={orders.slice(0, RECENT)} />
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="type-title">{t("account.title")}</CardTitle>
              <CardDescription>
                {formatPhone(user.phone)} · {t("account.phoneHint")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NameForm name={user.name ?? ""} />
            </CardContent>
            <CardFooter className="flex flex-wrap gap-2">
              {user.role === "ADMIN" && (
                // Админка вне языковых путей: next/link без префикса локали.
                <NextLink href="/admin" className={buttonVariants({ variant: "secondary" })}>
                  Админка
                </NextLink>
              )}
              <LogoutButton />
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="type-title">{t("account.addresses")}</CardTitle>
              {addresses.length === 0 && <CardDescription>{t("account.noAddresses")}</CardDescription>}
            </CardHeader>
            {addresses.length > 0 && (
              <CardContent>
                <ul className="flex flex-col gap-3">
                  {addresses.map((a) => (
                    <li key={a.id} className="flex items-start gap-3">
                      <MapPinIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="font-medium break-words">{a.street}</span>
                        {addressLine(a) && <span className="text-sm text-muted-foreground">{addressLine(a)}</span>}
                        {a.isDefault && (
                          <Badge variant="secondary" className="w-fit">
                            {t("account.defaultAddress")}
                          </Badge>
                        )}
                      </div>
                      <AddressActions id={a.id} isDefault={a.isDefault} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            )}
          </Card>
        </div>
      </Container>
    </>
  )
}
