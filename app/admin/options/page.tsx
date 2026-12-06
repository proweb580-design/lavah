import { PencilIcon, PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ActionSwitch } from "@/components/admin/client"
import { FormDialog } from "@/components/admin/form-dialog"
import { LocalizedField, NumberField, SwitchField } from "@/components/admin/form-fields"
import { AdminHeader, money } from "@/components/admin/ui"
import type { Localized } from "@/lib/types"
import { toSum } from "@/lib/validators/admin"
import { adminPage } from "@/server/admin"
import { saveOptionAction, setOptionAvailableAction } from "@/server/actions/admin/catalog"
import { db } from "@/server/db"

export const metadata = { title: "Допы" }

function OptionFields() {
  return (
    <>
      <LocalizedField name="name" label="Название" />
      <div className="w-48">
        <NumberField name="price" label="Цена" suffix="сум" description="0 — бесплатно" />
      </div>
      <SwitchField name="isAvailable" label="В наличии" />
    </>
  )
}

export default async function AdminOptions() {
  await adminPage("/admin/options")
  const groups = await db.optionGroup.findMany({
    include: { options: { orderBy: { sortOrder: "asc" } }, _count: { select: { products: true } } },
  })

  return (
    <>
      <AdminHeader title="Допы" description="Соусы, добавки к бургеру и другие опции. Выключенный доп нельзя выбрать в заказе." />
      {groups.map((g) => {
        const group = (g.name as Localized).ru
        return (
          <Card key={g.id}>
            <CardHeader className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle className="type-title">{group}</CardTitle>
                <CardDescription>
                  Можно выбрать до {g.maxSelect} · у товаров: {g._count.products}
                </CardDescription>
              </div>
              <FormDialog
                title={`Новый доп: ${group}`}
                schema="option"
                defaults={{ groupId: g.id, name: { ru: "", uz: "", en: "" }, price: 0, isAvailable: true }}
                action={saveOptionAction.bind(null, null)}
                success="Доп добавлен"
                trigger={
                  <Button variant="secondary" size="sm">
                    <PlusIcon data-icon="inline-start" />
                    Добавить
                  </Button>
                }
              >
                <OptionFields />
              </FormDialog>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y">
                {g.options.map((o) => {
                  const name = (o.name as Localized).ru
                  return (
                    <li key={o.id} className="flex items-center gap-3 py-2">
                      <ActionSwitch checked={o.isAvailable} action={setOptionAvailableAction.bind(null, o.id)} label={`В наличии: ${name}`} />
                      <span className="flex-1 font-medium">{name}</span>
                      <span className="text-muted-foreground tabular-nums">{o.price ? `+${money(o.price)}` : "бесплатно"}</span>
                      <FormDialog
                        title={name}
                        schema="option"
                        defaults={{ groupId: g.id, name: o.name, price: toSum(o.price), isAvailable: o.isAvailable }}
                        action={saveOptionAction.bind(null, o.id)}
                        success="Доп сохранён"
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Изменить: ${name}`}>
                            <PencilIcon />
                          </Button>
                        }
                      >
                        <OptionFields />
                      </FormDialog>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        )
      })}
    </>
  )
}
