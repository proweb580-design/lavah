import { useLocale } from "next-intl"

import type { Locale } from "@/i18n/routing"
import { formatMoney } from "@/lib/money"
import { cn } from "@/lib/utils"

/** Цена: крупные табличные цифры и мелкая валюта (DESIGN.md: price). */
export function Price({
  value,
  prefix,
  className,
}: {
  value: number
  prefix?: string
  className?: string
}) {
  const locale = useLocale() as Locale
  const { value: amount, currency } = formatMoney(value, locale)
  return (
    <span className={cn("type-price whitespace-nowrap", className)}>
      {prefix && <span className="mr-1 font-sans text-sm font-normal text-muted-foreground">{prefix}</span>}
      {amount}
      <span className="ml-1 font-sans text-[0.75em] font-medium text-muted-foreground">{currency}</span>
    </span>
  )
}
