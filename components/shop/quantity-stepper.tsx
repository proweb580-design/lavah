"use client"

import { MinusIcon, PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { MAX_QTY } from "@/stores/cart"

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  size = "default",
  className,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  size?: "default" | "sm"
  className?: string
}) {
  const t = useTranslations("common")
  const btn = size === "sm" ? "icon-sm" : "icon"
  return (
    <div
      role="group"
      aria-label={t("quantity")}
      className={cn("inline-flex items-center gap-1 rounded-lg bg-secondary p-1 [&>button]:rounded-sm", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size={btn}
        aria-label={t("decrease")}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </Button>
      <output aria-live="polite" className={cn("min-w-7 text-center font-semibold tabular-nums", size === "sm" && "min-w-5 text-sm")}>
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        size={btn}
        aria-label={t("increase")}
        disabled={value >= MAX_QTY}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}
