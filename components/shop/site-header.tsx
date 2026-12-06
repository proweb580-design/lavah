import { HeartIcon, SearchIcon, UserIcon } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { ButtonLink } from "@/components/shop/button-link"
import { CartButton } from "@/components/shop/cart-button"
import { LocaleSwitcher } from "@/components/shop/locale-switcher"
import { Logo } from "@/components/shop/logo"
import { getPathname } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"

export async function SiteHeader() {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:h-[72px] md:gap-6 md:px-8">
        <Logo />

        <nav aria-label={t("nav.menu")} className="hidden items-center gap-1 lg:flex">
          <ButtonLink href="/menu" variant="ghost">
            {t("nav.menu")}
          </ButtonLink>
          <ButtonLink href="/menu/combo" variant="ghost">
            {t("nav.combo")}
          </ButtonLink>
          <ButtonLink href="/promotions" variant="ghost">
            {t("nav.promotions")}
          </ButtonLink>
          <ButtonLink href="/contacts" variant="ghost">
            {t("nav.contacts")}
          </ButtonLink>
        </nav>

        <form
          role="search"
          action={getPathname({ href: "/menu", locale })}
          className="ml-auto hidden max-w-xs flex-1 md:block"
        >
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput name="q" type="search" placeholder={t("header.search")} aria-label={t("menu.searchLabel")} />
          </InputGroup>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <ButtonLink href="/menu" aria-label={t("menu.searchLabel")} variant="ghost"
      size="icon"
      className="md:hidden">
            <SearchIcon />
          </ButtonLink>
          <LocaleSwitcher />
          <ButtonLink href="/favorites" aria-label={t("nav.favorites")} variant="ghost"
      size="icon"
      className="hidden md:inline-flex">
            <HeartIcon />
          </ButtonLink>
          <ButtonLink href="/account" aria-label={t("nav.account")} variant="ghost"
      size="icon"
      className="hidden md:inline-flex">
            <UserIcon />
          </ButtonLink>
          <CartButton />
        </div>
      </div>
    </header>
  )
}
