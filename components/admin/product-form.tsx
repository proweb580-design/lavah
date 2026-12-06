"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
} from "react-hook-form"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  useAdminAction,
  useUnsavedChangesWarning,
} from "@/components/admin/client"
import {
  ImageField,
  LocalizedField,
  NumberField,
  SwitchField,
  TextField,
} from "@/components/admin/form-fields"
import { productSchema, type ProductInput } from "@/lib/validators/admin"
import {
  deleteProductAction,
  saveProductAction,
} from "@/server/actions/admin/catalog"

const emptySize = {
  name: { ru: "", uz: "", en: "" },
  price: Number.NaN,
  isDefault: false,
}
const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

export function ProductForm({
  productId,
  defaults,
  categories,
  groups,
  uploadEnabled,
}: {
  productId: string | null
  defaults: ProductInput
  categories: { id: string; name: string }[]
  groups: { id: string; name: string; options: string }[]
  uploadEnabled: boolean
}) {
  const router = useRouter()
  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: defaults,
  })
  const sizes = useFieldArray({ control: form.control, name: "sizes" })
  const { pending, run } = useAdminAction()
  const [confirm, setConfirm] = useState(false)
  const errors = form.formState.errors
  useUnsavedChangesWarning(form.formState.isDirty)
  const categoryItems = Object.fromEntries(
    categories.map((c) => [c.id, c.name])
  )

  const onSubmit = form.handleSubmit((values) =>
    run(
      () => saveProductAction(productId, values),
      "Товар сохранён",
      () => {
        form.reset(values)
        if (!productId) router.push("/admin/products")
      }
    )
  )

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="type-title">Основное</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <LocalizedField name="name" label="Название" />
            <div className="grid gap-4 md:grid-cols-3">
              <TextField
                name="slug"
                label="Адрес на сайте (slug)"
                description="/product/адрес; латиница и дефис"
                onFocus={() => {
                  if (!form.getValues("slug"))
                    form.setValue("slug", slugify(form.getValues("name.en")))
                }}
              />
              <Controller
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <Field data-invalid={!!errors.categoryId || undefined}>
                    <FieldLabel>Категория</FieldLabel>
                    <Select
                      items={categoryItems}
                      value={field.value || null}
                      onValueChange={(v) => field.onChange(v ?? "")}
                    >
                      <SelectTrigger
                        aria-label="Категория"
                        aria-invalid={!!errors.categoryId}
                        className="w-full"
                      >
                        <SelectValue placeholder="Выберите" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldError
                      errors={
                        errors.categoryId
                          ? [{ message: errors.categoryId.message }]
                          : undefined
                      }
                    />
                  </Field>
                )}
              />
              <NumberField
                name="sortOrder"
                label="Порядок"
                description="Меньше — выше в списке"
              />
            </div>
            <LocalizedField name="description" label="Описание" multiline />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">Фото</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageField name="image" uploadEnabled={uploadEnabled} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">Размеры и цены</CardTitle>
            <CardDescription>
              Цена размера — полная цена позиции. Один размер выбран по
              умолчанию.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {sizes.fields.map((f, i) => (
              <div
                key={f.id}
                className="flex flex-col gap-3 rounded-lg border p-4"
              >
                <LocalizedField name={`sizes.${i}.name`} label="Размер" />
                <div className="flex flex-wrap items-end gap-4">
                  <div className="w-48">
                    <NumberField
                      name={`sizes.${i}.price`}
                      label="Цена"
                      suffix="сум"
                    />
                  </div>
                  <Controller
                    control={form.control}
                    name={`sizes.${i}.isDefault`}
                    render={({ field }) => (
                      <Field orientation="horizontal" className="w-fit pb-3">
                        <Checkbox
                          id={`size-default-${i}`}
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            // Размер по умолчанию один: снимаем отметку с остальных.
                            if (checked)
                              sizes.fields.forEach((_, j) =>
                                form.setValue(`sizes.${j}.isDefault`, j === i)
                              )
                          }}
                        />
                        <FieldLabel htmlFor={`size-default-${i}`}>
                          По умолчанию
                        </FieldLabel>
                      </Field>
                    )}
                  />
                  {sizes.fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="ml-auto"
                      onClick={() => sizes.remove(i)}
                    >
                      <Trash2Icon data-icon="inline-start" />
                      Убрать размер
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <FieldError
              errors={
                errors.sizes?.root?.message || errors.sizes?.message
                  ? [
                      {
                        message:
                          errors.sizes?.root?.message ?? errors.sizes?.message,
                      },
                    ]
                  : undefined
              }
            />
            <Button
              type="button"
              variant="secondary"
              className="w-fit"
              onClick={() =>
                sizes.append({
                  ...emptySize,
                  isDefault: sizes.fields.length === 0,
                })
              }
            >
              <PlusIcon data-icon="inline-start" />
              Добавить размер
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">Допы</CardTitle>
            <CardDescription>
              Группы допов, которые клиент выбирает к товару. Цены допов — в
              разделе «Допы».
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Controller
              control={form.control}
              name="optionGroupIds"
              render={({ field }) => (
                <ul className="flex flex-col gap-3">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <Field orientation="horizontal">
                        <Checkbox
                          id={`group-${g.id}`}
                          checked={field.value.includes(g.id)}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked
                                ? [...field.value, g.id]
                                : field.value.filter((x) => x !== g.id)
                            )
                          }
                        />
                        <div className="flex flex-col">
                          <FieldLabel htmlFor={`group-${g.id}`}>
                            {g.name}
                          </FieldLabel>
                          <span className="text-sm text-muted-foreground">
                            {g.options}
                          </span>
                        </div>
                      </Field>
                    </li>
                  ))}
                </ul>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">Продажа и метки</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <SwitchField
              name="isAvailable"
              label="В продаже"
              description="Выключите, если товар закончился"
            />
            <SwitchField
              name="isPopular"
              label="Хит"
              description="Попадает в «Популярное» на главной"
            />
            <SwitchField name="isNew" label="Новинка" />
            <SwitchField name="isSpicy" label="Острое" />
          </CardContent>
        </Card>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Сохранить
          </Button>
          {Object.keys(errors).length > 0 && (
            <span className="text-sm text-destructive">
              Проверьте отмеченные поля
            </span>
          )}
          {productId && (
            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto"
                    disabled={pending}
                  />
                }
              >
                <Trash2Icon data-icon="inline-start" />
                Удалить товар
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Удалить товар?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Товар пропадёт с сайта и из админки. Прошлые заказы с ним
                    останутся без изменений.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Не удалять</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() =>
                      run(
                        () => deleteProductAction(productId),
                        "Товар удалён",
                        () => router.push("/admin/products")
                      )
                    }
                  >
                    Удалить
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </form>
    </FormProvider>
  )
}
