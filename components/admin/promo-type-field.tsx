"use client"

import { Controller, useFormContext } from "react-hook-form"

import { Field, FieldLabel } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function PromoTypeField() {
  const { control } = useFormContext()
  return (
    <Controller
      control={control}
      name="type"
      render={({ field }) => (
        <Field>
          <FieldLabel>Тип скидки</FieldLabel>
          <ToggleGroup
            value={[field.value]}
            onValueChange={(v) => v[0] && field.onChange(v[0])}
            variant="outline"
            className="grid w-full grid-cols-2"
            aria-label="Тип скидки"
          >
            <ToggleGroupItem value="PERCENT">Процент</ToggleGroupItem>
            <ToggleGroupItem value="FIXED">Сумма</ToggleGroupItem>
          </ToggleGroup>
        </Field>
      )}
    />
  )
}
