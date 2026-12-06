import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { CheckoutForm } from "@/components/shop/checkout-form"
import { Container, PageHeader } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { formatPhone } from "@/lib/phone"
import { getUser } from "@/server/auth"
import { getAddresses } from "@/server/services/account"
import { onlinePayments } from "@/server/payments/config"
import { getSettings } from "@/server/services/settings"

// Способы оплаты зависят от переменных окружения во время работы, а не сборки.
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "checkout" })
  return { title: t("title"), robots: { index: false } }
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("checkout")
  const [settings, user] = await Promise.all([getSettings(), getUser()])
  const addresses = user ? await getAddresses(user.id) : []
  return (
    <>
      <PageHeader title={t("title")} />
      <Container>
        <CheckoutForm
          payments={onlinePayments()}
          pickupAddress={l(settings.pickupAddress, locale)}
          pickupEnabled={settings.pickupEnabled}
          restaurant={{ lat: settings.restaurantLat, lng: settings.restaurantLng }}
          maxRadiusKm={Math.max(0, ...settings.zones.map((z) => z.radiusKm))}
          profile={user ? { name: user.name ?? "", phone: formatPhone(user.phone), addresses } : null}
        />
      </Container>
    </>
  )
}
