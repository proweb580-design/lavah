import type { Locale } from "@/i18n/routing"

export type Localized = Record<Locale, string>

export type Category = { slug: string; name: Localized; image: string }

export type Option = {
  id: string
  name: Localized
  price: number // тийины
  isAvailable: boolean
}

export type OptionGroup = {
  id: string
  name: Localized
  max: number
  options: Option[]
}

export type ProductSize = {
  id: string
  name: Localized
  price: number // полная цена позиции в этом размере, тийины
  isDefault?: boolean
}

export type Product = {
  id: string
  slug: string
  category: string // slug категории
  name: Localized
  description: Localized
  image: string
  sizes: ProductSize[] // минимум один
  optionGroups: OptionGroup[]
  comboItems: { name: Localized; quantity: number }[]
  isAvailable: boolean
  isNew: boolean
  isPopular: boolean
  isSpicy: boolean
}

export type Promotion = { id: string; title: Localized; text: Localized; image: string; href: string }

export type SortKey = "popular" | "price-asc" | "price-desc"
