import { FlameIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import type { Product } from "@/lib/types"

export function ProductBadges({ product }: { product: Product }) {
  const t = useTranslations("badge")
  if (!product.isAvailable) return <Badge variant="secondary">{t("unavailable")}</Badge>
  return (
    <>
      {product.isPopular && <Badge variant="mustard">{t("popular")}</Badge>}
      {product.isNew && <Badge variant="leaf">{t("new")}</Badge>}
      {product.isSpicy && (
        <Badge variant="secondary">
          <FlameIcon data-icon="inline-start" className="text-primary" />
          {t("spicy")}
        </Badge>
      )}
    </>
  )
}
