import { PencilIcon, PlusIcon } from "lucide-react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ActionSwitch } from "@/components/admin/client"
import { DeleteButton, FormDialog } from "@/components/admin/form-dialog"
import { ImageField, LocalizedField, NumberField, SwitchField, TextField } from "@/components/admin/form-fields"
import { AdminHeader } from "@/components/admin/ui"
import type { Localized } from "@/lib/types"
import type { CategoryInput } from "@/lib/validators/admin"
import { adminPage } from "@/server/admin"
import { deleteCategoryAction, saveCategoryAction, setCategoryActiveAction } from "@/server/actions/admin/catalog"
import { db } from "@/server/db"

export const metadata = { title: "Категории" }

function CategoryFields({ uploadEnabled }: { uploadEnabled: boolean }) {
  return (
    <>
      <LocalizedField name="name" label="Название" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="slug" label="Адрес (slug)" description="/menu/адрес; латиница и дефис" />
        <NumberField name="sortOrder" label="Порядок" description="Меньше — левее в меню" />
      </div>
      <ImageField name="image" uploadEnabled={uploadEnabled} />
      <SwitchField name="isActive" label="Показывать на сайте" />
    </>
  )
}

export default async function AdminCategories() {
  await adminPage("/admin/categories")
  const categories = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { deletedAt: null } } } } },
  })
  const uploadEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN)
  const empty: CategoryInput = { slug: "", name: { ru: "", uz: "", en: "" }, image: "", sortOrder: 100, isActive: true }

  return (
    <>
      <AdminHeader title="Категории" description="Выключенная категория скрывает с сайта все свои товары.">
        <FormDialog
          title="Новая категория"
          schema="category"
          defaults={empty}
          action={saveCategoryAction.bind(null, null)}
          success="Категория создана"
          trigger={
            <Button>
              <PlusIcon data-icon="inline-start" />
              Новая категория
            </Button>
          }
        >
          <CategoryFields uploadEnabled={uploadEnabled} />
        </FormDialog>
      </AdminHeader>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Категория</TableHead>
              <TableHead>Адрес</TableHead>
              <TableHead className="text-right">Товаров</TableHead>
              <TableHead className="text-right">Порядок</TableHead>
              <TableHead>На сайте</TableHead>
              <TableHead className="pr-6 text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((c) => {
              const name = (c.name as Localized).ru
              return (
                <TableRow key={c.id}>
                  <TableCell className="pl-6">
                    <span className="flex items-center gap-3 font-medium">
                      <Image src={c.image} alt="" width={44} height={44} className="size-11 rounded-lg object-cover" />
                      {name}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">/menu/{c.slug}</TableCell>
                  <TableCell className="text-right tabular-nums">{c._count.products}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.sortOrder}</TableCell>
                  <TableCell>
                    <ActionSwitch checked={c.isActive} action={setCategoryActiveAction.bind(null, c.id)} label={`На сайте: ${name}`} />
                  </TableCell>
                  <TableCell className="pr-6">
                    <div className="flex justify-end gap-1">
                      <FormDialog
                        title={name}
                        schema="category"
                        defaults={{ slug: c.slug, name: c.name, image: c.image, sortOrder: c.sortOrder, isActive: c.isActive }}
                        action={saveCategoryAction.bind(null, c.id)}
                        success="Категория сохранена"
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Изменить: ${name}`}>
                            <PencilIcon />
                          </Button>
                        }
                      >
                        <CategoryFields uploadEnabled={uploadEnabled} />
                      </FormDialog>
                      <DeleteButton
                        title={`Удалить «${name}»?`}
                        description="Удалить можно только пустую категорию. Иначе выключите её."
                        action={deleteCategoryAction.bind(null, c.id)}
                        success="Категория удалена"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>
    </>
  )
}
