import { PencilIcon, PlusIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DeleteButton, FormDialog } from "@/components/admin/form-dialog"
import { NumberField, SwitchField, TextField } from "@/components/admin/form-fields"
import { SettingsForm } from "@/components/admin/settings-form"
import { AdminHeader, money } from "@/components/admin/ui"
import { formatPhone } from "@/lib/phone"
import type { Localized } from "@/lib/types"
import { toSum, type ZoneInput } from "@/lib/validators/admin"
import { adminPage } from "@/server/admin"
import { deleteZoneAction, saveZoneAction } from "@/server/actions/admin/settings"
import { db } from "@/server/db"

export const metadata = { title: "Настройки" }

function ZoneFields() {
  return (
    <>
      <TextField name="name" label="Название" description="Для себя: «До 3 км», «Чиланзар»" />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField name="radiusKm" label="Радиус" suffix="км" step={0.1} description="От ресторана по прямой" />
        <NumberField name="etaMinutes" label="Время доставки" suffix="мин" />
        <NumberField name="fee" label="Стоимость доставки" suffix="сум" />
        <NumberField name="minOrder" label="Мин. заказ" suffix="сум" nullable description="Пусто — общий из настроек" />
      </div>
      <SwitchField name="isActive" label="Зона работает" />
    </>
  )
}

export default async function AdminSettings() {
  await adminPage("/admin/settings")
  const [s, zones] = await Promise.all([
    db.settings.findUniqueOrThrow({ where: { id: 1 } }),
    db.deliveryZone.findMany({ orderBy: { radiusKm: "asc" } }),
  ])
  const emptyZone: ZoneInput = { name: "", radiusKm: 5, fee: 15000, minOrder: null, etaMinutes: 40, isActive: true }

  return (
    <>
      <AdminHeader title="Настройки" />
      <SettingsForm
        defaults={{
          restaurantLat: s.restaurantLat,
          restaurantLng: s.restaurantLng,
          pickupAddress: s.pickupAddress as Localized,
          phone: formatPhone(s.phone),
          opensAt: s.opensAt,
          closesAt: s.closesAt,
          minOrder: toSum(s.minOrder),
          freeDeliveryFrom: s.freeDeliveryFrom == null ? null : toSum(s.freeDeliveryFrom),
          pickupEnabled: s.pickupEnabled,
          acceptingOrders: s.acceptingOrders,
        }}
      />

      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="type-title">Зоны доставки</CardTitle>
            <CardDescription>
              Круги вокруг ресторана. Адрес попадает в самую маленькую подходящую зону; вне всех зон доставки нет.
            </CardDescription>
          </div>
          <FormDialog
            title="Новая зона"
            schema="zone"
            defaults={emptyZone}
            action={saveZoneAction.bind(null, null)}
            success="Зона добавлена"
            trigger={
              <Button variant="secondary">
                <PlusIcon data-icon="inline-start" />
                Добавить зону
              </Button>
            }
          >
            <ZoneFields />
          </FormDialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Зона</TableHead>
                <TableHead className="text-right">Радиус</TableHead>
                <TableHead className="text-right">Доставка</TableHead>
                <TableHead className="text-right">Мин. заказ</TableHead>
                <TableHead className="text-right">Время</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.map((z) => (
                <TableRow key={z.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      {z.name}
                      {!z.isActive && <Badge variant="secondary">выключена</Badge>}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{z.radiusKm} км</TableCell>
                  <TableCell className="text-right tabular-nums">{money(z.fee)}</TableCell>
                  <TableCell className="text-right tabular-nums">{z.minOrder == null ? "общий" : money(z.minOrder)}</TableCell>
                  <TableCell className="text-right tabular-nums">{z.etaMinutes} мин</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <FormDialog
                        title={z.name}
                        schema="zone"
                        defaults={{
                          name: z.name,
                          radiusKm: z.radiusKm,
                          fee: toSum(z.fee),
                          minOrder: z.minOrder == null ? null : toSum(z.minOrder),
                          etaMinutes: z.etaMinutes,
                          isActive: z.isActive,
                        }}
                        action={saveZoneAction.bind(null, z.id)}
                        success="Зона сохранена"
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Изменить зону ${z.name}`}>
                            <PencilIcon />
                          </Button>
                        }
                      >
                        <ZoneFields />
                      </FormDialog>
                      <DeleteButton
                        title={`Удалить зону «${z.name}»?`}
                        description="Если по зоне уже были заказы, она будет выключена, а не удалена."
                        action={deleteZoneAction.bind(null, z.id)}
                        success="Готово"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
