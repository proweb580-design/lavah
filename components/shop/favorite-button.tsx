"use client"

import { HeartIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { useHydrated } from "@/hooks/use-hydrated"
import { cn } from "@/lib/utils"
import { useFavorites } from "@/stores/favorites"

export function FavoriteButton({ slug, className }: { slug: string; className?: string }) {
  const t = useTranslations("product")
  const hydrated = useHydrated()
  const active = useFavorites((s) => s.slugs.includes(slug)) && hydrated
  const toggle = useFavorites((s) => s.toggle)

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon-sm"
      aria-pressed={active}
      aria-label={active ? t("removeFavorite") : t("addFavorite")}
      onClick={() => toggle(slug)}
      className={cn("bg-card/90 backdrop-blur", className)}
    >
      <HeartIcon className={cn("transition-[fill,color] duration-200", active && "fill-primary text-primary")} />
    </Button>
  )
}
