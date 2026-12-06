import Image from "next/image"
import { ArrowRightIcon, BikeIcon, ClockIcon, LeafIcon, RadarIcon, UtensilsIcon } from "lucide-react"
import { getTranslations, setRequestLocale } from "next-intl/server"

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

// Вход героя: короткий каскад; backwards прячет элемент до конца задержки.
const enter = "animate-in fade-in slide-in-from-bottom-3 fill-mode-backwards duration-500 ease-out-strong"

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
      {/* Тёмная полоса во всю ширину: фон фото чёрный, поэтому картинка растворяется в ней без шва. */}
      <section className="dark relative isolate overflow-hidden bg-background text-foreground [--background:#0d0a08] lg:grid lg:min-h-[600px] lg:grid-cols-2">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -left-32 -z-10 size-[28rem] rounded-full bg-primary/25 blur-3xl"
        />

        <div className="relative aspect-[4/3] lg:order-2 lg:aspect-auto">
          {/* Край фото прозрачный, а не затемнённый: так сквозь него видно свечение и нет шва. */}
          <Image
            src={hero}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover [mask-image:linear-gradient(to_top,transparent,#000_45%)] lg:[mask-image:linear-gradient(to_right,transparent,#000_40%)]"
          />
          {heroProduct && (
            <Link
              href={`/product/${heroProduct.slug}`}
              className="absolute top-4 right-4 hidden items-center gap-3 rounded-lg bg-card/90 p-2 pr-4 shadow-overlay backdrop-blur transition-transform duration-150 ease-out-strong active:scale-[0.97] sm:flex lg:top-auto lg:right-8 lg:bottom-8 [@media(hover:hover)]:hover:-translate-y-0.5"
            >
              <span className="relative size-12 overflow-hidden rounded-sm bg-secondary">
                <Image src={heroProduct.image} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="flex flex-col">
                <span className="text-xs font-semibold text-mustard">{t("heroPick")}</span>
                <span className="text-sm font-semibold">{l(heroProduct.name, locale)}</span>
                <Price value={heroProduct.sizes[0].price} className="text-sm" />
              </span>
            </Link>
          )}
        </div>

        {/* На lg текст прижат к правому краю половины: левый край совпадает с Container (max-w-7xl = 80rem). */}
        <div className="relative -mt-20 flex w-full flex-col items-start gap-6 px-4 pb-10 md:px-8 lg:mt-0 lg:ml-auto lg:max-w-[40rem] lg:justify-center lg:py-16 lg:pr-12">
          <h1 className={`type-display-xl text-balance lg:text-[clamp(44px,2.5vw+20px,64px)]! ${enter}`}>
            {t("heroTitle")} <span className="text-primary">{t("heroAccent")}</span>
          </h1>
          <p className={`max-w-md text-lg text-muted-foreground ${enter} delay-70`}>{t("heroText")}</p>
          <div className={`flex flex-wrap gap-3 ${enter} delay-120`}>
            <ButtonLink href="/menu" size="lg">
              {t("heroCta")}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
            <ButtonLink href="/menu/combo" size="lg" variant="secondary">
              {t("heroSecondary")}
            </ButtonLink>
          </div>
          <ul className={`mt-2 flex w-full flex-wrap gap-x-8 gap-y-4 border-t border-border pt-6 ${enter} delay-170`}>
            {[
              { icon: ClockIcon, value: t("stat1Value"), label: t("stat1") },
              { icon: UtensilsIcon, value: String(all.length), label: t("stat2") },
            ].map(({ icon: Icon, value, label }) => (
              <li key={label} className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="flex flex-col">
                  <span className="type-price">{value}</span>
                  <span className="text-sm text-muted-foreground">{label}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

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
