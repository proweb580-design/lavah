import type { Metadata } from "next"
import { ReceiptTextIcon } from "lucide-react"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { ButtonLink } from "@/components/shop/button-link"
import { OrderList } from "@/components/shop/order-list"
import { Container, PageHeader } from "@/components/shop/section"
import { redirect } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getUser } from "@/server/auth"
import { getUserOrders } from "@/server/services/account"

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "account" })
  return { title: t("orders"), robots: { index: false } }
}

export default async function Page({ params }: PageProps<"/[locale]/account/orders">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const user = await getUser()
  if (!user) return redirect({ href: { pathname: "/login", query: { next: "/account/orders" } }, locale })
  const t = await getTranslations()
  const orders = await getUserOrders(user)
  return (
    <>
      <PageHeader title={t("account.orders")} />
      <Container className="max-w-3xl">
        {orders.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ReceiptTextIcon />
              </EmptyMedia>
              <EmptyTitle>{t("account.noOrders")}</EmptyTitle>
              <EmptyDescription>{t("account.noOrdersText")}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <ButtonLink href="/menu">{t("common.toMenu")}</ButtonLink>
            </EmptyContent>
          </Empty>
        ) : (
          <OrderList orders={orders} />
        )}
      </Container>
    </>
  )
}
