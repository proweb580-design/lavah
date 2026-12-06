import type { Metadata } from "next"
import { BikeIcon, ClockIcon, MapPinIcon, PhoneIcon, type LucideIcon } from "lucide-react"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Container, PageHeader } from "@/components/shop/section"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { formatMoneyText } from "@/lib/money"
import { formatPhone } from "@/lib/phone"
import { site } from "@/lib/site"
import { getSettings } from "@/server/services/settings"

export async function generateMetadata({ params }: PageProps<"/[locale]/contacts">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "contacts" })
  return { title: t("title") }
}

export default async function ContactsPage({ params }: PageProps<"/[locale]/contacts">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const t = await getTranslations("contacts")
  const settings = await getSettings()
  const { restaurantLat: lat, restaurantLng: lng } = settings
  const address = l(settings.pickupAddress, locale)
  const maxKm = Math.max(0, ...settings.zones.map((z) => z.radiusKm))
  const items: { icon: LucideIcon; title: string; value: React.ReactNode }[] = [
    { icon: MapPinIcon, title: t("address"), value: address },
    { icon: PhoneIcon, title: t("phone"), value: <a href={`tel:${settings.phone}`} className="hover:text-primary">{formatPhone(settings.phone)}</a> },
    { icon: ClockIcon, title: t("hours"), value: t("hoursValue", { from: settings.opensAt, to: settings.closesAt }) },
    {
      icon: BikeIcon,
      title: t("delivery"),
      value: t("deliveryValue", { km: maxKm, free: formatMoneyText(settings.freeDeliveryFrom ?? 0, locale) }),
    },
  ]

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    url: site.url,
    telephone: settings.phone,
    servesCuisine: ["Burgers", "Fast food"],
    priceRange: "$$",
    address: { "@type": "PostalAddress", streetAddress: address, addressLocality: "Tashkent", addressCountry: "UZ" },
    geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHeader title={t("title")} />
      <Container className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <ul className="flex flex-col divide-y divide-border self-start rounded-xl bg-card ring-1 ring-border">
          {items.map(({ icon: Icon, title, value }) => (
            <li key={title} className="flex gap-4 p-5">
              <span className="shrink-0 pt-0.5 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="type-caption-upper text-muted-foreground">{title}</span>
                <span className="font-medium">{value}</span>
              </div>
            </li>
          ))}
        </ul>
        {/* Статичная карта Яндекса: без рекламы, в отличие от виджета в iframe. */}
        <a
          href={`https://yandex.ru/maps/?pt=${lng},${lat}&z=17&l=map`}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block aspect-[13/9] self-start overflow-hidden rounded-xl ring-1 ring-border"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- внешняя картинка-карта, оптимизация не нужна */}
          <img
            src={`https://static-maps.yandex.ru/1.x/?ll=${lng},${lat}&z=16&l=map&size=650,450&scale=2&pt=${lng},${lat},pm2rdm&lang=${{ ru: "ru_RU", uz: "uz_UZ", en: "en_US" }[locale]}`}
            alt={address}
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        </a>
      </Container>
    </>
  )
}
