import type { Locale } from "@/i18n/routing"

// Деньги везде целые, в тийинах (1 сум = 100 тийин). Дробей нет.
export const sum = (amount: number) => amount * 100

// uz: разделитель тысяч пробелом (46 000), как ru-RU; uz-Latn в некоторых движках даёт запятую.
const INTL: Record<Locale, string> = { ru: "ru-RU", uz: "ru-RU", en: "en-US" }
const CURRENCY: Record<Locale, string> = { ru: "сум", uz: "soʻm", en: "UZS" }

export function formatMoney(tiyin: number, locale: Locale) {
  const value = new Intl.NumberFormat(INTL[locale], {
    maximumFractionDigits: 2,
  }).format(tiyin / 100)
  return { value, currency: CURRENCY[locale] }
}

export function formatMoneyText(tiyin: number, locale: Locale) {
  const { value, currency } = formatMoney(tiyin, locale)
  return `${value} ${currency}`
}
