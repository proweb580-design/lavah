"use client"

import { ShoppingBagIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Price } from "@/components/shop/price"
import { QuantityStepper } from "@/components/shop/quantity-stepper"
import { useRouter } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useCart, type CartLine } from "@/stores/cart"

/** Выбор размера, допов и количества. Без editKey добавляет в корзину, с ним заменяет строку. */
export function ProductConfigurator({
  product,
  edit,
  onDone,
  stickyOnMobile,
}: {
  product: Product
  edit?: CartLine
  onDone?: () => void
  stickyOnMobile?: boolean
}) {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const router = useRouter()
  const add = useCart((s) => s.add)
  const replace = useCart((s) => s.replace)

  const defaultSize = product.sizes.find((s) => s.isDefault) ?? product.sizes[0]
  const [sizeId, setSizeId] = useState(edit?.sizeId ?? defaultSize.id)
  const [optionIds, setOptionIds] = useState<string[]>(edit?.optionIds ?? [])
  const [quantity, setQuantity] = useState(edit?.quantity ?? 1)

  const size = product.sizes.find((s) => s.id === sizeId) ?? defaultSize
  const allOptions = product.optionGroups.flatMap((g) => g.options)
  const chosen = allOptions.filter((o) => optionIds.includes(o.id))
  const unitPrice = size.price + chosen.reduce((n, o) => n + o.price, 0)

  const toggleOption = (groupId: string, optionId: string, checked: boolean) => {
    const group = product.optionGroups.find((g) => g.id === groupId)!
    const inGroup = optionIds.filter((id) => group.options.some((o) => o.id === id))
    if (checked && inGroup.length >= group.max) {
      toast.info(t("product.maxOptions", { max: group.max }))
      return
    }
    setOptionIds((ids) => (checked ? [...ids, optionId] : ids.filter((id) => id !== optionId)))
  }

  const submit = () => {
    const line = {
      productId: product.id,
      slug: product.slug,
      sizeId: size.id,
      optionIds,
      quantity,
      name: product.name,
      sizeName: product.sizes.length > 1 ? size.name : null,
      optionNames: chosen.map((o) => o.name),
      image: product.image,
      unitPrice,
    }
    if (edit) replace(edit.key, line)
    else {
      add(line)
      toast.success(t("common.added"), {
        action: { label: t("common.openCart"), onClick: () => router.push("/cart") },
      })
      setQuantity(1)
    }
    onDone?.()
  }

  return (
    <div className="flex flex-col gap-5">
      <FieldGroup>
        {product.sizes.length > 1 && (
          <FieldSet>
            <FieldLegend variant="label">{t("product.size")}</FieldLegend>
            <ToggleGroup
              value={[sizeId]}
              onValueChange={(v) => v[0] && setSizeId(v[0] as string)}
              variant="outline"
              className="flex-wrap"
            >
              {product.sizes.map((s) => (
                <ToggleGroupItem key={s.id} value={s.id} className="h-auto min-h-11 flex-col gap-0 py-1.5">
                  <span>{l(s.name, locale)}</span>
                  <Price value={s.price} className="text-xs text-inherit [&_span]:text-inherit" />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </FieldSet>
        )}

        {product.optionGroups.map((group) => (
          <FieldSet key={group.id}>
            <FieldLegend variant="label">
              {l(group.name, locale)}
              <span className="ml-2 font-normal text-muted-foreground">{t("product.extrasHint", { max: group.max })}</span>
            </FieldLegend>
            <FieldGroup className="gap-0 divide-y divide-border overflow-hidden rounded-lg ring-1 ring-border">
              {group.options.map((o) => {
                const id = `${product.id}-${o.id}`
                const checked = optionIds.includes(o.id)
                return (
                  <Field
                    key={o.id}
                    orientation="horizontal"
                    data-disabled={!o.isAvailable || undefined}
                    className={cn(
                      "px-3 py-2 transition-colors",
                      checked && "bg-secondary"
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!o.isAvailable}
                      onCheckedChange={(c) => toggleOption(group.id, o.id, c === true)}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={id} className="font-normal">
                        {l(o.name, locale)}
                      </FieldLabel>
                    </FieldContent>
                    <FieldDescription className="shrink-0 text-foreground">
                      +<Price value={o.price} className="font-sans text-sm font-medium" />
                    </FieldDescription>
                  </Field>
                )
              })}
            </FieldGroup>
          </FieldSet>
        ))}
      </FieldGroup>

      <div
        className={cn(
          "flex items-center gap-3",
          stickyOnMobile &&
            "fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-md md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none"
        )}
      >
        <QuantityStepper value={quantity} onChange={setQuantity} />
        <Button size="lg" className="min-w-0 flex-1 px-4" disabled={!product.isAvailable} onClick={submit}>
          <ShoppingBagIcon data-icon="inline-start" />
          {edit ? t("common.save") : t("common.addToCart")}
          <Price value={unitPrice * quantity} className="ml-auto text-base text-inherit max-[400px]:hidden [&_span]:text-inherit" />
        </Button>
      </div>
    </div>
  )
}
