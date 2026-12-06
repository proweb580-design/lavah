import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { CartView } from "@/components/shop/cart-view"
import { Container, PageHeader } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { getProducts } from "@/server/services/catalog"

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "cart" })
  return { title: t("title"), robots: { index: false } }
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("cart")
  const products = await getProducts()
  return (
    <>
      <PageHeader title={t("title")} />
      <Container>
        <CartView products={products} />
      </Container>
    </>
  )
}
