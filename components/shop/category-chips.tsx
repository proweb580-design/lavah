import { useLocale, useTranslations } from "next-intl"

import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Category } from "@/lib/types"
import { cn } from "@/lib/utils"

export function CategoryChips({ categories, active }: { categories: Category[]; active?: string }) {
  const t = useTranslations("menu")
  const locale = useLocale() as Locale
  const items: { href: string; label: string; key?: string }[] = [
    { href: "/menu", label: t("all") },
    ...categories.map((c) => ({ href: `/menu/${c.slug}`, label: l(c.name, locale), key: c.slug })),
  ]

  return (
    <nav
      aria-label={t("title")}
      className="sticky top-16 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md md:top-[72px]"
    >
      <ul className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:px-8">
        {items.map((item) => {
          const isActive = item.key === active
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out-strong active:scale-[0.97]",
                  isActive ? "bg-foreground text-background" : "bg-secondary text-secondary-foreground hover:bg-border"
                )}
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
