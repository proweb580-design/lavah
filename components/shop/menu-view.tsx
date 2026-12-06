import { SearchXIcon } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { ButtonLink } from "@/components/shop/button-link"
import { CategoryChips } from "@/components/shop/category-chips"
import { MenuToolbar } from "@/components/shop/menu-toolbar"
import { ProductGrid } from "@/components/shop/product-card"
import { Container, PageHeader } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import type { SortKey } from "@/lib/types"
import { getCategories, getProducts } from "@/server/services/catalog"

const SORTS: SortKey[] = ["popular", "price-asc", "price-desc"]

export async function MenuView({
  locale,
  title,
  category,
  searchParams,
}: {
  locale: Locale
  title: string
  category?: string
  searchParams: Record<string, string | string[] | undefined>
}) {
  const t = await getTranslations("menu")
  const q = typeof searchParams.q === "string" ? searchParams.q.slice(0, 60) : undefined
  const sort = SORTS.find((s) => s === searchParams.sort) ?? "popular"
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ category, q, sort, locale }),
  ])

  return (
    <>
      <PageHeader title={title} />
      <CategoryChips categories={categories} active={category} />
      <Container className="flex flex-col gap-6 pt-6">
        <Suspense>
          <MenuToolbar count={products.length} />
        </Suspense>
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={4} />
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon />
              </EmptyMedia>
              <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
              <EmptyDescription>{t("emptyText")}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <ButtonLink href="/menu" variant="secondary">
                {t("allTitle")}
              </ButtonLink>
            </EmptyContent>
          </Empty>
        )}
      </Container>
    </>
  )
}
