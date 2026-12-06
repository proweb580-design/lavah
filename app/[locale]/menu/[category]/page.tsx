import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { setRequestLocale } from "next-intl/server"

import { MenuView } from "@/components/shop/menu-view"
import { routing, type Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { getCategories, getCategory } from "@/server/services/catalog"

export async function generateStaticParams() {
  const categories = await getCategories()
  return routing.locales.flatMap((locale) => categories.map((c) => ({ locale, category: c.slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/[category]">): Promise<Metadata> {
  const { locale, category } = (await params) as { locale: Locale; category: string }
  const c = await getCategory(category)
  return c ? { title: l(c.name, locale) } : {}
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/menu/[category]">) {
  const { locale, category } = (await params) as { locale: Locale; category: string }
  setRequestLocale(locale)
  const c = await getCategory(category)
  if (!c) notFound()
  return <MenuView locale={locale} title={l(c.name, locale)} category={c.slug} searchParams={await searchParams} />
}
