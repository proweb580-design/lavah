"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { FormProvider, useForm } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import {
  useAdminAction,
  useUnsavedChangesWarning,
} from "@/components/admin/client"
import {
  LocalizedField,
  NumberField,
  SwitchField,
  TextField,
} from "@/components/admin/form-fields"
import { settingsSchema, type SettingsInput } from "@/lib/validators/admin"
import { saveSettingsAction } from "@/server/actions/admin/settings"

export function SettingsForm({ defaults }: { defaults: SettingsInput }) {
  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: defaults,
  })
  const { pending, run } = useAdminAction()
  useUnsavedChangesWarning(form.formState.isDirty)
  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={form.handleSubmit((values) =>
          run(
            () => saveSettingsAction(values),
            "Настройки сохранены",
            () => form.reset(values)
          )
        )}
      >
        <Card>
          <CardHeader>
            <CardTitle className="type-title">Заказы</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <SwitchField
                name="acceptingOrders"
                label="Принимаем заказы"
                description="Выключите, чтобы временно остановить приём"
              />
              <SwitchField name="pickupEnabled" label="Самовывоз" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextField name="opensAt" label="Открываемся" type="time" />
              <TextField
                name="closesAt"
                label="Закрываемся"
                type="time"
                description="Раньше открытия — работа через полночь"
              />
              <NumberField
                name="minOrder"
                label="Мин. заказ"
                suffix="сум"
                description="Если у зоны не задан свой"
              />
              <NumberField
                name="freeDeliveryFrom"
                label="Бесплатная доставка от"
                suffix="сум"
                nullable
                description="Пусто — всегда платная"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">Ресторан</CardTitle>
            <CardDescription>
              Координаты — центр зон доставки. Их можно взять из Яндекс или
              Google Карт.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField name="phone" label="Телефон" type="tel" />
              <NumberField
                name="restaurantLat"
                label="Широта"
                step={0.000001}
              />
              <NumberField
                name="restaurantLng"
                label="Долгота"
                step={0.000001}
              />
            </div>
            <LocalizedField name="pickupAddress" label="Адрес самовывоза" />
          </CardContent>
        </Card>

        <div>
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Сохранить настройки
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
