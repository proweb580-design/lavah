import { getTranslations } from "next-intl/server"

import { Separator } from "@/components/ui/separator"
import { Logo } from "@/components/shop/logo"
import { Link } from "@/i18n/navigation"
import { l } from "@/lib/localize"
import { site } from "@/lib/site"
import type { Locale } from "@/i18n/routing"
import { formatPhone } from "@/lib/phone"
import { getCategories } from "@/server/services/catalog"
import { getSettings } from "@/server/services/settings"

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = await getTranslations()
  const [categories, settings] = await Promise.all([getCategories(), getSettings()])

  return (
    <footer className="dark mt-24 bg-background pb-24 text-foreground md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-8">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{t("footer.tagline")}</p>
          <a href={`tel:${settings.phone}`} className="type-display-md w-fit whitespace-nowrap hover:text-primary">
            {formatPhone(settings.phone)}
          </a>
        </div>
        <FooterColumn title={t("footer.menu")}>
          {categories.map((c) => (
            <FooterLink key={c.slug} href={`/menu/${c.slug}`}>
              {l(c.name, locale)}
            </FooterLink>
          ))}
        </FooterColumn>
        <FooterColumn title={t("footer.info")}>
          <FooterLink href="/promotions">{t("nav.promotions")}</FooterLink>
          <FooterLink href="/contacts">{t("nav.contacts")}</FooterLink>
          <FooterLink href="/account/orders">{t("nav.orders")}</FooterLink>
          <FooterLink href="/favorites">{t("nav.favorites")}</FooterLink>
        </FooterColumn>
        <FooterColumn title={t("contacts.hours")}>
          <p className="text-sm text-muted-foreground">{t("contacts.hoursValue", { from: settings.opensAt, to: settings.closesAt })}</p>
          <p className="text-sm text-muted-foreground">{l(settings.pickupAddress, locale)}</p>
        </FooterColumn>
      </div>
      <Separator />
      <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-muted-foreground md:px-8">
        © {new Date().getFullYear()} {site.name}. {t("footer.rights")}
      </p>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="type-caption-upper text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="w-fit text-sm transition-colors hover:text-primary">
      {children}
    </Link>
  )
}
