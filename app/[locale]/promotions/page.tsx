import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { ProductGrid } from "@/components/shop/product-card"
import { PromoCards } from "@/components/shop/promo-cards"
import { Container, PageHeader, Section } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { getCombos, getPromotions } from "@/server/services/catalog"

export async function generateMetadata({ params }: PageProps<"/[locale]/promotions">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "promotions" })
  return { title: t("title"), description: t("text") }
}

export default async function PromotionsPage({ params }: PageProps<"/[locale]/promotions">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations()
  const [promotions, combos] = await Promise.all([getPromotions(), getCombos()])
  return (
    <>
      <PageHeader title={t("promotions.title")} description={t("promotions.text")} />
      <Container>
        <PromoCards promotions={promotions} locale={locale} />
      </Container>
      <Section title={t("home.combosTitle")} description={t("home.combosText")}>
        <ProductGrid products={combos} />
      </Section>
    </>
  )
}
