import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { FavoriteButton } from "@/components/shop/favorite-button"
import { Price } from "@/components/shop/price"
import { ProductBadges } from "@/components/shop/product-badges"
import { ProductGrid } from "@/components/shop/product-card"
import { ProductConfigurator } from "@/components/shop/product-configurator"
import { Container, Section } from "@/components/shop/section"
import { Link } from "@/i18n/navigation"
import { routing, type Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { site } from "@/lib/site"
import { getCategory, getProduct, getProducts, getRelated, minPrice } from "@/server/services/catalog"

export async function generateStaticParams() {
  const products = await getProducts()
  return routing.locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: Locale; slug: string }
  const p = await getProduct(slug)
  if (!p) return {}
  return {
    title: l(p.name, locale),
    description: l(p.description, locale),
    openGraph: { images: [{ url: p.image }] },
  }
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string }
  setRequestLocale(locale)
  const product = await getProduct(slug)
  if (!product) notFound()
  const [t, tn, category, related] = await Promise.all([
    getTranslations("product"),
    getTranslations("nav"),
    getCategory(product.category),
    getRelated(product),
  ])
  const name = l(product.name, locale)

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: l(product.description, locale),
    image: product.image,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "UZS",
      price: minPrice(product) / 100,
      availability: product.isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="grid max-w-6xl gap-6 pt-4 pb-28 md:grid-cols-[5fr_6fr] md:gap-14 lg:gap-20 md:pt-8 md:pb-10">
        <div className="relative md:sticky md:top-24 md:self-start">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
            <Image src={product.image} alt={name} fill priority sizes="(min-width: 768px) 440px, 100vw" className="object-cover" />
          </div>
          <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
            <ProductBadges product={product} />
          </div>
          <FavoriteButton slug={product.slug} className="absolute top-4 right-4" />
        </div>

        <div className="flex flex-col gap-5">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/menu" />}>{tn("menu")}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              {category && (
                <>
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href={`/menu/${category.slug}`} />}>{l(category.name, locale)}</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </>
              )}
              <BreadcrumbItem>
                <BreadcrumbPage>{name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex flex-col gap-2">
            <h1 className="type-display-md text-balance">{name}</h1>
            <Price value={minPrice(product)} className="text-xl" />
            <p className="text-muted-foreground">{l(product.description, locale)}</p>
          </div>

          {product.comboItems.length > 0 && (
            <div className="flex flex-col gap-3 rounded-xl bg-secondary p-4">
              <h2 className="type-caption-upper text-muted-foreground">{t("comboContains")}</h2>
              <ul className="flex flex-col gap-2">
                {product.comboItems.map((item) => (
                  <li key={item.name.ru} className="flex items-center justify-between gap-3">
                    <span>{l(item.name, locale)}</span>
                    <span className="font-semibold tabular-nums">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!product.isAvailable && (
            <Alert>
              <AlertDescription>{t("unavailableText")}</AlertDescription>
            </Alert>
          )}

          <ProductConfigurator product={product} stickyOnMobile />
        </div>
      </Container>

      {related.length > 0 && (
        <Section title={t("related")}>
          <ProductGrid products={related} />
        </Section>
      )}
    </>
  )
}
