import { PencilIcon, PlusIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ActionSwitch } from "@/components/admin/client"
import { FormDialog } from "@/components/admin/form-dialog"
import { NumberField, SwitchField, TextField } from "@/components/admin/form-fields"
import { PromoTypeField } from "@/components/admin/promo-type-field"
import { AdminHeader, money } from "@/components/admin/ui"
import { toSum, type PromoInput } from "@/lib/validators/admin"
import { adminPage } from "@/server/admin"
import { savePromoAction, setPromoActiveAction } from "@/server/actions/admin/settings"
import { db } from "@/server/db"

export const metadata = { title: "Промокоды" }

const dateFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent", day: "numeric", month: "short", year: "numeric" })
// Дата для <input type="date"> по Ташкенту.
const isoDay = (d: Date | null) => (d ? new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10) : null)

function PromoFields() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="code" label="Код" description="Латиница и цифры, клиент вводит его в корзине" />
        <PromoTypeField />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField name="value" label="Размер скидки" description="Процент или сумма в сумах" />
        <NumberField name="maxDiscount" label="Потолок скидки" suffix="сум" nullable description="Пусто — без потолка" />
        <NumberField name="minOrder" label="Мин. сумма заказа" suffix="сум" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField name="maxUses" label="Всего использований" nullable description="Пусто — без лимита" />
        <NumberField name="perUserLimit" label="На один номер" nullable description="Пусто — без лимита" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="startsAt" label="Начало" type="date" description="Пусто — уже действует" />
        <TextField name="endsAt" label="Конец (включительно)" type="date" description="Пусто — бессрочно" />
      </div>
      <SwitchField name="firstOrderOnly" label="Только на первый заказ" description="Номер без прошлых заказов" />
      <SwitchField name="isActive" label="Включён" />
    </>
  )
}

export default async function AdminPromocodes() {
  await adminPage("/admin/promocodes")
  const promos = await db.promoCode.findMany({ orderBy: { createdAt: "desc" } })
  const now = new Date()
  const empty: PromoInput = {
    code: "",
    type: "PERCENT",
    value: 10,
    minOrder: 0,
    maxDiscount: null,
    maxUses: null,
    perUserLimit: 1,
    firstOrderOnly: false,
    startsAt: null,
    endsAt: null,
    isActive: true,
  }

  return (
    <>
      <AdminHeader title="Промокоды" description="Скидку считает сервер при каждом расчёте корзины и при оформлении.">
        <FormDialog
          title="Новый промокод"
          schema="promo"
          defaults={empty}
          action={savePromoAction.bind(null, null)}
          success="Промокод создан"
          trigger={
            <Button>
              <PlusIcon data-icon="inline-start" />
              Новый промокод
            </Button>
          }
        >
          <PromoFields />
        </FormDialog>
      </AdminHeader>

      <Card className="py-0">
        {promos.length === 0 ? (
          <p className="p-6 text-muted-foreground">Промокодов пока нет.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Код</TableHead>
                <TableHead>Скидка</TableHead>
                <TableHead>Условия</TableHead>
                <TableHead className="text-right">Использован</TableHead>
                <TableHead>Срок</TableHead>
                <TableHead>Вкл.</TableHead>
                <TableHead className="pr-6" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {promos.map((p) => {
                const expired = p.endsAt && p.endsAt < now
                const exhausted = p.maxUses != null && p.usedCount >= p.maxUses
                return (
                  <TableRow key={p.id}>
                    <TableCell className="pl-6 font-medium">
                      <span className="flex flex-wrap items-center gap-2">
                        {p.code}
                        {expired && <Badge variant="secondary">истёк</Badge>}
                        {exhausted && <Badge variant="secondary">исчерпан</Badge>}
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {p.type === "PERCENT" ? `${p.value}%` : money(p.value)}
                      {p.maxDiscount != null && <div className="text-xs text-muted-foreground">до {money(p.maxDiscount)}</div>}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {[
                        p.minOrder > 0 && `от ${money(p.minOrder)}`,
                        p.firstOrderOnly && "первый заказ",
                        p.perUserLimit != null && `${p.perUserLimit} на номер`,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.usedCount}
                      {p.maxUses != null && ` из ${p.maxUses}`}
                    </TableCell>
                    <TableCell className="text-sm">
                      {p.startsAt || p.endsAt
                        ? `${p.startsAt ? dateFmt.format(p.startsAt) : "…"} — ${p.endsAt ? dateFmt.format(p.endsAt) : "…"}`
                        : "бессрочно"}
                    </TableCell>
                    <TableCell>
                      <ActionSwitch checked={p.isActive} action={setPromoActiveAction.bind(null, p.id)} label={`Промокод ${p.code} включён`} />
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <FormDialog
                        title={`Промокод ${p.code}`}
                        schema="promo"
                        defaults={{
                          code: p.code,
                          type: p.type,
                          value: p.type === "FIXED" ? toSum(p.value) : p.value,
                          minOrder: toSum(p.minOrder),
                          maxDiscount: p.maxDiscount == null ? null : toSum(p.maxDiscount),
                          maxUses: p.maxUses,
                          perUserLimit: p.perUserLimit,
                          firstOrderOnly: p.firstOrderOnly,
                          startsAt: isoDay(p.startsAt),
                          endsAt: isoDay(p.endsAt),
                          isActive: p.isActive,
                        }}
                        action={savePromoAction.bind(null, p.id)}
                        success="Промокод сохранён"
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Изменить ${p.code}`}>
                            <PencilIcon />
                          </Button>
                        }
                      >
                        <PromoFields />
                      </FormDialog>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
