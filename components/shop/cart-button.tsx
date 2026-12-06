"use client"

import { ShoppingBagIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { ButtonLink } from "@/components/shop/button-link"
import { Price } from "@/components/shop/price"
import { useHydrated } from "@/hooks/use-hydrated"
import { cartCount, cartSubtotal, useCart } from "@/stores/cart"

export function CartButton() {
  const t = useTranslations("nav")
  const lines = useCart((s) => s.lines)
  const lastAddedAt = useCart((s) => s.lastAddedAt)
  const hydrated = useHydrated()
  const count = hydrated ? cartCount(lines) : 0

  return (
    <ButtonLink href="/cart" className="hidden md:inline-flex">
      <ShoppingBagIcon data-icon="inline-start" />
      {count > 0 ? <Price value={cartSubtotal(lines)} className="text-sm text-inherit [&_span]:text-inherit" /> : t("cart")}
      {count > 0 && (
        <span
          key={lastAddedAt}
          className="grid min-w-6 animate-bump place-items-center rounded-full bg-primary-foreground px-1.5 text-xs font-semibold text-primary tabular-nums"
        >
          {count}
        </span>
      )}
    </ButtonLink>
  )
}
