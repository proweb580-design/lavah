import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"

import "../globals.css"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MobileTabBar } from "@/components/shop/mobile-tab-bar"
import { SiteFooter } from "@/components/shop/site-footer"
import { SiteHeader } from "@/components/shop/site-header"
import { routing } from "@/i18n/routing"
import { onest, unbounded } from "@/lib/fonts"
import { site } from "@/lib/site"
import { demoEnabled } from "@/lib/demo"
import { cn } from "@/lib/utils"

export const viewport: Viewport = { themeColor: "#fff9f1" }

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "meta" })
  return {
    metadataBase: new URL(site.url),
    title: { default: t("title"), template: `%s · ${site.name}` },
    description: t("description"),
    openGraph: { siteName: site.name, type: "website", locale },
  }
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations("nav")

  return (
    <html lang={locale} className={cn("antialiased", onest.variable, unbounded.variable)}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <TooltipProvider>
            <a
              href="#main"
              className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
              {t("skipToContent")}
            </a>
            {demoEnabled() && (
              <p className="bg-foreground px-4 py-1.5 text-center text-xs text-background">{t("demoBanner")}</p>
            )}
            <SiteHeader />
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter locale={locale} />
            <MobileTabBar />
            <Toaster />
          </TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
