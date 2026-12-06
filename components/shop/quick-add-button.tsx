"use client"

import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useRouter } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Product } from "@/lib/types"
import { useCart } from "@/stores/cart"

/** «В корзину» на карточке: кладёт размер по умолчанию без допов. Настроить можно на странице товара. */
export function QuickAddButton({ product }: { product: Product }) {
  const t = useTranslations("common")
  const locale = useLocale() as Locale
  const add = useCart((s) => s.add)
  const router = useRouter()
  const size = product.sizes.find((s) => s.isDefault) ?? product.sizes[0]

  return (
    <Button
      type="button"
      className="h-9 w-full rounded-full font-display text-xs font-bold uppercase italic sm:h-10 sm:text-sm"
      aria-label={`${t("addToCart")}: ${l(product.name, locale)}`}
      disabled={!product.isAvailable}
      onClick={() => {
        add({
          productId: product.id,
          slug: product.slug,
          sizeId: size.id,
          optionIds: [],
          quantity: 1,
          name: product.name,
          sizeName: product.sizes.length > 1 ? size.name : null,
          optionNames: [],
          image: product.image,
          unitPrice: size.price,
        })
        toast.success(t("added"), { action: { label: t("openCart"), onClick: () => router.push("/cart") } })
      }}
    >
      {t("addToCart")}
    </Button>
  )
}
