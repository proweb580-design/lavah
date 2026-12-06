import Image from "next/image"
import { useLocale, useTranslations } from "next-intl"

import { Card, CardContent, CardFooter, CardTitle } from "@/components/ui/card"
import { FavoriteButton } from "@/components/shop/favorite-button"
import { Price } from "@/components/shop/price"
import { ProductBadges } from "@/components/shop/product-badges"
import { QuickAddButton } from "@/components/shop/quick-add-button"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const t = useTranslations("common")
  const locale = useLocale() as Locale
  const name = l(product.name, locale)
  const prices = product.sizes.map((s) => s.price)
  const min = Math.min(...prices)

  return (
    <Card
      size="sm"
      className={cn(
        "group relative w-full gap-2.5 max-sm:[--card-spacing:--spacing(3)] transition-[box-shadow,translate] duration-300 ease-out-strong [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-raised",
        !product.isAvailable && "opacity-70"
      )}
    >
      <div className="relative mx-(--card-spacing) aspect-[4/3] overflow-hidden rounded-lg bg-secondary">
        <Image
          src={product.image}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1280px) 240px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-500 ease-out-strong [@media(hover:hover)]:group-hover:scale-[1.04]"
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          <ProductBadges product={product} />
        </div>
        <FavoriteButton slug={product.slug} className="absolute top-2 right-2 z-10" />
      </div>

      <CardContent className="flex flex-1 flex-col">
        <CardTitle className="line-clamp-2 font-display text-xs leading-tight font-bold wrap-break-word uppercase italic min-[400px]:text-sm">
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {name}
          </Link>
        </CardTitle>
      </CardContent>
      <CardFooter className="relative z-10 mt-auto flex flex-col items-stretch gap-2">
        <Price
          value={min}
          prefix={prices.length > 1 ? t("from") : undefined}
          className="text-xs uppercase italic min-[400px]:text-sm [&>span]:text-[1em] [&>span]:font-[inherit] [&>span]:text-foreground"
        />
        <QuickAddButton product={product} />
      </CardFooter>
    </Card>
  )
}

export function ProductGrid({
  products,
  priorityCount = 0,
  className,
}: {
  products: Product[]
  priorityCount?: number
  className?: string
}) {
  return (
    <ul className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="flex">
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  )
}
