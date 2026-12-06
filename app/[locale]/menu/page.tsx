import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { MenuView } from "@/components/shop/menu-view"
import type { Locale } from "@/i18n/routing"

export async function generateMetadata({ params }: PageProps<"/[locale]/menu">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "menu" })
  return { title: t("allTitle") }
}

export default async function MenuPage({ params, searchParams }: PageProps<"/[locale]/menu">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("menu")
  return <MenuView locale={locale} title={t("allTitle")} searchParams={await searchParams} />
}
