"use client"

import { HomeIcon, ShoppingBagIcon, UserIcon, UtensilsIcon, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { useHydrated } from "@/hooks/use-hydrated"
import { Link, usePathname } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { cartCount, useCart } from "@/stores/cart"

const TABS: { href: string; key: "home" | "menu" | "cart" | "account"; icon: LucideIcon }[] = [
  { href: "/", key: "home", icon: HomeIcon },
  { href: "/menu", key: "menu", icon: UtensilsIcon },
  { href: "/cart", key: "cart", icon: ShoppingBagIcon },
  { href: "/account", key: "account", icon: UserIcon },
]

export function MobileTabBar() {
  const t = useTranslations("nav")
  const pathname = usePathname()
  const hydrated = useHydrated()
  const count = useCart((s) => cartCount(s.lines))
  const lastAddedAt = useCart((s) => s.lastAddedAt)

  return (
    <nav
      aria-label={t("menu")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="grid grid-cols-4">
        {TABS.map(({ href, key, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href)
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-[color,transform] duration-150 ease-out-strong active:scale-[0.96]",
                  active && "text-primary"
                )}
              >
                <span className="relative">
                  <Icon className="size-6" aria-hidden />
                  {key === "cart" && hydrated && count > 0 && (
                    <span
                      key={lastAddedAt}
                      className="absolute -top-1.5 -right-2.5 grid min-w-5 animate-bump place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground tabular-nums"
                    >
                      {count}
                    </span>
                  )}
                </span>
                {t(key)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
