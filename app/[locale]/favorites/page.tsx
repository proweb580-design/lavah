import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { FavoritesView } from "@/components/shop/favorites-view"
import { ProductCard } from "@/components/shop/product-card"
import { Container, PageHeader } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { getProducts } from "@/server/services/catalog"

export async function generateMetadata({ params }: PageProps<"/[locale]/favorites">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "favorites" })
  return { title: t("title"), robots: { index: false } }
}

export default async function FavoritesPage({ params }: PageProps<"/[locale]/favorites">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("favorites")
  const products = await getProducts()
  return (
    <>
      <PageHeader title={t("title")} />
      <Container>
        <FavoritesView cards={products.map((p) => ({ slug: p.slug, node: <ProductCard product={p} /> }))} />
      </Container>
    </>
  )
}
