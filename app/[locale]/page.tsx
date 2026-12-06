import Image from "next/image"
import { ArrowRightIcon, BikeIcon, FlameIcon, LeafIcon, RadarIcon } from "lucide-react"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Badge } from "@/components/ui/badge"
import { ButtonLink } from "@/components/shop/button-link"
import { Price } from "@/components/shop/price"
import { ProductGrid } from "@/components/shop/product-card"
import { PromoCards } from "@/components/shop/promo-cards"
import { Container, Section } from "@/components/shop/section"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { site } from "@/lib/site"
import {
  getCategories,
  getCombos,
  getNew,
  getPopular,
  getProduct,
  getProducts,
  getPromotions,
} from "@/server/services/catalog"

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("home")
  const tn = await getTranslations("nav")

  const hero = site.heroImage
  const [categories, popular, combos, fresh, promotions, heroProduct, all] = await Promise.all([
    getCategories(),
    getPopular(8),
    getCombos(),
    getNew(4),
    getPromotions(),
    getProduct("double-cheeseburger"),
    getProducts(),
  ])

  return (
    <>
      {/* Hero */}
      <Container className="grid items-center gap-8 pt-6 pb-10 md:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:pb-16">
        <div className="flex flex-col items-start gap-6">
          <Badge variant="mustard" className="h-7 px-3">
            <FlameIcon data-icon="inline-start" />
            {t("eyebrow")}
          </Badge>
          <h1 className="type-display-xl text-balance">{t("heroTitle")}</h1>
          <p className="max-w-lg text-lg text-muted-foreground">{t("heroText")}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/menu" size="lg">
              {t("heroCta")}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
            <ButtonLink href="/menu/combo" size="lg" variant="secondary">
              {t("heroSecondary")}
            </ButtonLink>
          </div>
          <dl className="mt-2 grid w-full max-w-md grid-cols-3 gap-4">
            {[
              ["30–45", t("stat1")],
              [String(all.length), t("stat2")],
              ["100%", t("stat3")],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="sr-only">{label}</dt>
                <dd className="type-display-md">{value}</dd>
                <dd className="text-sm text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary lg:aspect-[5/5]">
            <Image src={hero} alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          {heroProduct && (
            <Link
              href={`/product/${heroProduct.slug}`}
              className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-lg bg-card p-2 pr-5 shadow-overlay transition-transform duration-300 ease-out-strong active:scale-[0.97] sm:left-8"
            >
              <span className="relative size-12 overflow-hidden rounded-sm bg-secondary">
                <Image src={heroProduct.image} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{l(heroProduct.name, locale)}</span>
                <Price value={heroProduct.sizes[0].price} className="text-sm" />
              </span>
            </Link>
          )}
        </div>
      </Container>

      {/* Категории */}
      <Section title={t("categoriesTitle")}>
        <ul className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/menu/${c.slug}`}
                className="group flex flex-col items-center gap-3 rounded-xl active:scale-[0.98]"
              >
                <span className="relative aspect-square w-full overflow-hidden rounded-xl bg-secondary">
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 180px, 30vw"
                    className="object-cover transition-transform duration-500 ease-out-strong [@media(hover:hover)]:group-hover:scale-105"
                  />
                </span>
                <span className="text-center text-sm font-semibold sm:text-base">{l(c.name, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("popularTitle")} action={{ href: "/menu", label: tn("menu") }}>
        <ProductGrid products={popular} />
      </Section>

      {/* Акции: тёмная полоса */}
      <section className="dark bg-background py-12 text-foreground md:py-16">
        <Container className="flex flex-col gap-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="type-display-md text-balance">{t("promoTitle")}</h2>
            <ButtonLink href="/promotions" variant="ghost">
              {tn("promotions")}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
          </div>
          <PromoCards promotions={promotions} locale={locale} />
        </Container>
      </section>

      <Section title={t("combosTitle")} description={t("combosText")} action={{ href: "/menu/combo", label: tn("combo") }}>
        <ProductGrid products={combos} />
      </Section>

      {fresh.length > 0 && (
        <Section title={t("newTitle")}>
          <ProductGrid products={fresh} />
        </Section>
      )}

      <Section title={t("whyTitle")}>
        <ul className="grid gap-4 md:grid-cols-3">
          {[
            { icon: BikeIcon, title: t("why1Title"), text: t("why1Text") },
            { icon: LeafIcon, title: t("why2Title"), text: t("why2Text") },
            { icon: RadarIcon, title: t("why3Title"), text: t("why3Text") },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col gap-3 border-t-2 border-foreground pt-6">
              <span className="text-primary">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="type-title">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
