"use client"

import { HeartIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ButtonLink } from "@/components/shop/button-link"
import { useHydrated } from "@/hooks/use-hydrated"
import { useFavorites } from "@/stores/favorites"

/** Отбирает из карточек (отрендеренных на сервере) те, что в избранном. */
export function FavoritesView({ cards }: { cards: { slug: string; node: React.ReactNode }[] }) {
  const t = useTranslations()
  const hydrated = useHydrated()
  const slugs = useFavorites((s) => s.slugs)

  if (!hydrated)
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
        ))}
      </div>
    )

  const visible = cards.filter((c) => slugs.includes(c.slug))
  if (visible.length === 0)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HeartIcon />
          </EmptyMedia>
          <EmptyTitle>{t("favorites.emptyTitle")}</EmptyTitle>
          <EmptyDescription>{t("favorites.emptyText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <ButtonLink href="/menu">
            {t("common.toMenu")}
          </ButtonLink>
        </EmptyContent>
      </Empty>
    )

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {visible.map((c) => (
        <li key={c.slug} className="flex">
          {c.node}
        </li>
      ))}
    </ul>
  )
}
