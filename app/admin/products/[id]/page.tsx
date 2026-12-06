import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"
import { ProductForm } from "@/components/admin/product-form"
import { AdminHeader } from "@/components/admin/ui"
import type { Localized } from "@/lib/types"
import { cn } from "@/lib/utils"
import { toSum, type ProductInput } from "@/lib/validators/admin"
import { adminPage } from "@/server/admin"
import { db } from "@/server/db"

export const metadata = { title: "Товар" }

const empty = { ru: "", uz: "", en: "" }

/** /admin/products/new — новый товар, /admin/products/<id> — правка. */
export default async function AdminProduct({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params
  await adminPage(`/admin/products/${id}`)
  const isNew = id === "new"

  const [product, categories, groups] = await Promise.all([
    isNew
      ? null
      : db.product.findFirst({
          where: { id, deletedAt: null },
          include: { sizes: { orderBy: { sortOrder: "asc" } }, optionGroups: { orderBy: { sortOrder: "asc" } } },
        }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.optionGroup.findMany({ include: { options: { orderBy: { sortOrder: "asc" }, select: { name: true } } } }),
  ])
  if (!isNew && !product) notFound()

  const defaults: ProductInput = product
    ? {
        slug: product.slug,
        categoryId: product.categoryId,
        name: product.name as Localized,
        description: product.description as Localized,
        image: product.image,
        isAvailable: product.isAvailable,
        isNew: product.isNew,
        isPopular: product.isPopular,
        isSpicy: product.isSpicy,
        sortOrder: product.sortOrder,
        sizes: product.sizes.map((s) => ({ id: s.id, name: s.name as Localized, price: toSum(s.price), isDefault: s.isDefault })),
        optionGroupIds: product.optionGroups.map((g) => g.groupId),
      }
    : {
        slug: "",
        categoryId: "",
        name: empty,
        description: empty,
        image: "",
        isAvailable: true,
        isNew: true,
        isPopular: false,
        isSpicy: false,
        sortOrder: 100,
        sizes: [{ name: { ru: "Стандарт", uz: "Standart", en: "Regular" }, price: Number.NaN, isDefault: true }],
        optionGroupIds: [],
      }

  return (
    <>
      <Link href="/admin/products" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit")}>
        <ArrowLeftIcon data-icon="inline-start" />
        Товары
      </Link>
      <AdminHeader title={product ? (product.name as Localized).ru : "Новый товар"}>
        {product && (
          <Link href={`/product/${product.slug}`} target="_blank" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            На сайте
            <ExternalLinkIcon data-icon="inline-end" />
          </Link>
        )}
      </AdminHeader>
      <ProductForm
        productId={product?.id ?? null}
        defaults={defaults}
        categories={categories.map((c) => ({ id: c.id, name: (c.name as Localized).ru }))}
        groups={groups.map((g) => ({
          id: g.id,
          name: (g.name as Localized).ru,
          options: g.options.map((o) => (o.name as Localized).ru).join(", "),
        }))}
        uploadEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      />
    </>
  )
}
