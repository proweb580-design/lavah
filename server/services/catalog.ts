import "server-only"

import { unstable_cache } from "next/cache"

import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Prisma } from "@/generated/prisma/client"
import type {
  Category,
  Localized,
  Product,
  Promotion,
  SortKey,
} from "@/lib/types"
import { db } from "@/server/db"

/** Тег кеша каталога: админка сбрасывает его после правок (revalidateTag/updateTag). */
export const CATALOG_TAG = "catalog"

const productInclude = {
  category: { select: { slug: true } },
  sizes: { orderBy: { sortOrder: "asc" } },
  optionGroups: {
    orderBy: { sortOrder: "asc" },
    include: {
      group: { include: { options: { orderBy: { sortOrder: "asc" } } } },
    },
  },
  comboItems: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>

function toProduct(p: ProductRow): Product {
  return {
    id: p.id,
    slug: p.slug,
    category: p.category.slug,
    name: p.name as Localized,
    description: p.description as Localized,
    image: p.image,
    sizes: p.sizes.map((s) => ({
      id: s.id,
      name: s.name as Localized,
      price: s.price,
      isDefault: s.isDefault,
    })),
    optionGroups: p.optionGroups.map(({ group }) => ({
      id: group.id,
      name: group.name as Localized,
      max: group.maxSelect,
      options: group.options.map((o) => ({
        id: o.id,
        name: o.name as Localized,
        price: o.price,
        isAvailable: o.isAvailable,
      })),
    })),
    comboItems: p.comboItems.map((c) => ({
      name: c.name as Localized,
      quantity: c.quantity,
    })),
    isAvailable: p.isAvailable,
    isNew: p.isNew,
    isPopular: p.isPopular,
    isSpicy: p.isSpicy,
  }
}

const orderable = {
  deletedAt: null,
  category: { isActive: true },
} satisfies Prisma.ProductWhereInput

/** Товары прямо из БД, без кеша: для создания заказа. */
export async function fetchProductsFresh(ids: string[]) {
  const rows = await db.product.findMany({
    where: { id: { in: ids }, ...orderable },
    include: productInclude,
  })
  return rows.filter((p) => p.sizes.length > 0).map(toProduct)
}

// Каталог небольшой (десятки–сотни позиций): читаем целиком одним запросом, кешируем, фильтруем в памяти.
const loadCatalog = unstable_cache(
  async () => {
    const [categoryRows, productRows, promotionRows] = await Promise.all([
      db.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      db.product.findMany({
        where: orderable,
        orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
        include: productInclude,
      }),
      db.promotion.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ])

    const categories: Category[] = categoryRows.map((c) => ({
      slug: c.slug,
      name: c.name as Localized,
      image: c.image,
    }))

    const products = productRows
      .filter((p) => p.sizes.length > 0)
      .map(toProduct)

    // Даты отдаём строками: unstable_cache сериализует результат в JSON.
    const promotions = promotionRows.map((p) => ({
      id: p.key,
      title: p.title as Localized,
      text: p.text as Localized,
      image: p.image,
      href: p.href,
      startsAt: p.startsAt?.toISOString() ?? null,
      endsAt: p.endsAt?.toISOString() ?? null,
    }))

    return { categories, products, promotions }
  },
  ["catalog-v1"],
  { tags: [CATALOG_TAG], revalidate: 300 }
)

export const minPrice = (p: Product) => Math.min(...p.sizes.map((s) => s.price))

export async function getCategories() {
  return (await loadCatalog()).categories
}

export async function getCategory(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null
}

export async function getProducts(
  filter: {
    category?: string
    q?: string
    sort?: SortKey
    locale?: Locale
  } = {}
) {
  const { products } = await loadCatalog()
  const q = filter.q?.trim().toLowerCase()
  const list = products.filter(
    (p) =>
      (!filter.category || p.category === filter.category) &&
      (!q ||
        Object.values(p.name).some((n) => n.toLowerCase().includes(q)) ||
        (filter.locale &&
          l(p.description, filter.locale).toLowerCase().includes(q)))
  )
  if (filter.sort === "price-asc")
    return list.toSorted((a, b) => minPrice(a) - minPrice(b))
  if (filter.sort === "price-desc")
    return list.toSorted((a, b) => minPrice(b) - minPrice(a))
  // По умолчанию: в наличии и популярные первыми, затем порядок каталога.
  return list.toSorted(
    (a, b) =>
      Number(b.isAvailable) - Number(a.isAvailable) ||
      Number(b.isPopular) - Number(a.isPopular)
  )
}

export async function getProduct(slug: string) {
  return (await loadCatalog()).products.find((p) => p.slug === slug) ?? null
}

export async function getPopular(limit = 8) {
  const { products } = await loadCatalog()
  return products
    .filter((p) => p.isPopular && p.isAvailable && p.category !== "combo")
    .slice(0, limit)
}

export async function getNew(limit = 4) {
  return (await loadCatalog()).products
    .filter((p) => p.isNew && p.isAvailable)
    .slice(0, limit)
}

export async function getCombos() {
  return (await loadCatalog()).products.filter((p) => p.category === "combo")
}

/** «С этим берут»: товары из других категорий, популярные первыми. */
export async function getRelated(product: Product, limit = 4) {
  const { products } = await loadCatalog()
  return products
    .filter(
      (p) =>
        p.category !== product.category &&
        p.category !== "combo" &&
        p.isAvailable
    )
    .toSorted((a, b) => Number(b.isPopular) - Number(a.isPopular))
    .slice(0, limit)
}

export async function getPromotions(): Promise<Promotion[]> {
  const now = Date.now()
  return (await loadCatalog()).promotions.filter(
    (p) =>
      (!p.startsAt || Date.parse(p.startsAt) <= now) &&
      (!p.endsAt || Date.parse(p.endsAt) > now)
  )
}
