import { PhoneIcon, SendIcon } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { Logo } from "@/components/shop/logo"
import { Link } from "@/i18n/navigation"
import { l } from "@/lib/localize"
import { site } from "@/lib/site"
import type { Locale } from "@/i18n/routing"
import { formatPhone } from "@/lib/phone"
import { onlinePayments } from "@/server/payments/config"
import { getCategories } from "@/server/services/catalog"
import { getSettings } from "@/server/services/settings"

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = await getTranslations()
  const [categories, settings] = await Promise.all([getCategories(), getSettings()])
  const online = onlinePayments()

  // Только способы, которые реально принимает оформление заказа.
  const payments = [
    t("checkout.cash"),
    t("checkout.card"),
    online.PAYME && t("checkout.payme"),
    online.CLICK && t("checkout.click"),
  ].filter(Boolean) as string[]

  // Иконка появляется, только когда ссылка заполнена в lib/site.ts.
  const socials = [
    site.instagram && { href: site.instagram, label: "Instagram", icon: <InstagramIcon /> },
    site.telegram && { href: site.telegram, label: "Telegram", icon: <SendIcon className="size-5 -translate-x-px" /> },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[]

  return (
    <footer className="mt-24 border-t bg-secondary/40 pb-24 md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-12 md:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div className="col-span-2 flex flex-col gap-4 lg:col-span-1">
            <Logo />
            <a
              href={`tel:${settings.phone}`}
              className="flex w-fit items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors hover:text-primary"
            >
              <PhoneIcon className="size-4 text-primary" aria-hidden />
              {formatPhone(settings.phone)}
            </a>
          </div>

          <FooterNav label={t("footer.menu")}>
            {categories.map((c) => (
              <FooterLink key={c.slug} href={`/menu/${c.slug}`}>
                {l(c.name, locale)}
              </FooterLink>
            ))}
          </FooterNav>

          <FooterNav label={t("footer.info")}>
            <FooterLink href="/promotions">{t("nav.promotions")}</FooterLink>
            <FooterLink href="/contacts">{t("nav.contacts")}</FooterLink>
            <FooterLink href="/account/orders">{t("nav.orders")}</FooterLink>
            <FooterLink href="/favorites">{t("nav.favorites")}</FooterLink>
          </FooterNav>

          <div className="col-span-2 flex flex-col gap-3 text-sm lg:col-span-1">
            <p>{t("contacts.hoursValue", { from: settings.opensAt, to: settings.closesAt })}</p>
            <p className="max-w-xs">{l(settings.pickupAddress, locale)}</p>
          </div>
        </div>

        <ul aria-label={t("checkout.payment")} className="flex flex-wrap gap-2">
          {payments.map((p) => (
            <li key={p} className="flex h-9 items-center rounded-lg border bg-card px-3 text-sm font-semibold">
              {p}
            </li>
          ))}
        </ul>

        {socials.length > 0 && (
          <ul className="flex gap-2">
            {socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="grid size-10 place-items-center rounded-lg bg-muted-foreground/70 text-white transition-colors hover:bg-primary"
                >
                  {s.icon}
                </a>
              </li>
            ))}
          </ul>
        )}

        <p className="text-sm">
          © {new Date().getFullYear()} <span translate="no">{site.name}</span>. {t("footer.rights")}
        </p>
      </div>
    </footer>
  )
}

function FooterNav({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-3">{children}</ul>
    </nav>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm transition-colors hover:text-primary">
        {children}
      </Link>
    </li>
  )
}

/** Контур камеры: в lucide нет иконок брендов. */
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-5">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}
