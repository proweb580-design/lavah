import type { MetadataRoute } from "next"

import { getPathname } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { site } from "@/lib/site"
import { getCategories, getProducts } from "@/server/services/catalog"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()])
  const paths = [
    "/",
    "/menu",
    "/promotions",
    "/contacts",
    ...categories.map((c) => `/menu/${c.slug}`),
    ...products.map((p) => `/product/${p.slug}`),
  ]
  const url = (href: string, locale: (typeof routing.locales)[number]) => site.url + getPathname({ href, locale })
  return paths.map((href) => ({
    url: url(href, routing.defaultLocale),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, url(href, l)])) },
  }))
}
