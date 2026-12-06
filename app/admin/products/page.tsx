import { PlusIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ActionSwitch } from "@/components/admin/client"
import { AdminHeader, money } from "@/components/admin/ui"
import type { Localized } from "@/lib/types"
import { cn } from "@/lib/utils"
import { adminPage } from "@/server/admin"
import { setProductAvailableAction } from "@/server/actions/admin/catalog"
import { db } from "@/server/db"

export const metadata = { title: "Товары" }

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  await adminPage("/admin/products")
  const sp = await searchParams
  const category = typeof sp.category === "string" ? sp.category : null
  const q = typeof sp.q === "string" ? sp.q.trim() : ""

  const [categories, products] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.product.findMany({
      where: {
        deletedAt: null,
        ...(category && { categoryId: category }),
        ...(q && { OR: [{ slug: { contains: q.toLowerCase() } }, { name: { path: ["ru"], string_contains: q } }] }),
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: { category: { select: { name: true } }, sizes: { select: { price: true } } },
    }),
  ])

  const chip = (id: string | null, label: string) => (
    <Link
      key={id ?? "all"}
      href={{ pathname: "/admin/products", query: { ...(id && { category: id }), ...(q && { q }) } }}
      aria-current={category === id ? "page" : undefined}
      className={cn(buttonVariants({ variant: category === id ? "default" : "secondary", size: "sm" }))}
    >
      {label}
    </Link>
  )

  return (
    <>
      <AdminHeader title="Товары" description="Переключатель «В продаже» — стоп-лист: товар сразу пропадает из заказа.">
        <Link href="/admin/products/new" className={buttonVariants()}>
          <PlusIcon data-icon="inline-start" />
          Новый товар
        </Link>
      </AdminHeader>

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Категории" className="flex flex-wrap gap-1">
          {chip(null, "Все")}
          {categories.map((c) => chip(c.id, (c.name as Localized).ru))}
        </nav>
        <form className="ml-auto w-full sm:w-64" action="/admin/products">
          {category && <input type="hidden" name="category" value={category} />}
          <Input type="search" name="q" defaultValue={q} placeholder="Название, например Cheeseburger…" aria-label="Поиск товара" />
        </form>
      </div>

      <Card className="py-0">
        {products.length === 0 ? (
          <p className="p-6 text-muted-foreground">Товаров нет.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Товар</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead className="text-right">Цена</TableHead>
                <TableHead>Метки</TableHead>
                <TableHead className="pr-6">В продаже</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="pl-6">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 font-medium hover:underline">
                      <Image src={p.image} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg object-cover" />
                      {(p.name as Localized).ru}
                    </Link>
                  </TableCell>
                  <TableCell>{(p.category.name as Localized).ru}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.sizes.length > 1 && "от "}
                    {money(Math.min(...p.sizes.map((s) => s.price)))}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {p.isNew && <Badge variant="leaf">Новинка</Badge>}
                      {p.isPopular && <Badge variant="mustard">Хит</Badge>}
                      {p.isSpicy && <Badge variant="destructive">Острое</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="pr-6">
                    <ActionSwitch
                      checked={p.isAvailable}
                      action={setProductAvailableAction.bind(null, p.id)}
                      label={`В продаже: ${(p.name as Localized).ru}`}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
