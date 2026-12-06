import assert from "node:assert/strict"
import { test } from "node:test"

import { deliveryFee, priceLines, promoDiscount } from "./pricing"
import type { Product } from "./types"

const t = (s: string) => ({ ru: s, uz: s, en: s })
const burger: Product = {
  id: "p1",
  slug: "burger",
  category: "burgers",
  name: t("Burger"),
  description: t(""),
  image: "",
  sizes: [{ id: "s1", name: t("R"), price: 3_200_000, isDefault: true }],
  optionGroups: [
    {
      id: "g1",
      name: t("Extras"),
      max: 2,
      options: [
        { id: "o1", name: t("Cheese"), price: 500_000, isAvailable: true },
        { id: "o2", name: t("Bacon"), price: 900_000, isAvailable: true },
        { id: "o3", name: t("Egg"), price: 400_000, isAvailable: false },
      ],
    },
  ],
  comboItems: [],
  isAvailable: true,
  isNew: false,
  isPopular: false,
  isSpicy: false,
}

test("цена строки: размер + допы, умножить на количество", () => {
  const [line] = priceLines([burger], [{ productId: "p1", sizeId: "s1", optionIds: ["o1", "o2"], quantity: 2 }])
  assert.equal(line.status, "ok")
  assert.equal(line.unitPrice, 4_600_000)
  assert.equal(line.lineTotal, 9_200_000)
})

test("недоступно: чужой доп, недоступный доп, лишний доп, нет товара или размера", () => {
  const cases = [
    { productId: "p1", sizeId: "s1", optionIds: ["x"], quantity: 1 },
    { productId: "p1", sizeId: "s1", optionIds: ["o3"], quantity: 1 },
    { productId: "p1", sizeId: "s1", optionIds: ["o1", "o2", "o3"], quantity: 1 },
    { productId: "nope", sizeId: "s1", optionIds: [], quantity: 1 },
    { productId: "p1", sizeId: "nope", optionIds: [], quantity: 1 },
  ]
  for (const line of priceLines([burger], cases)) {
    assert.equal(line.status, "unavailable")
    assert.equal(line.lineTotal, 0)
  }
})

test("скидка: процент с потолком, фикс не больше суммы, минимальная сумма, округление до сума", () => {
  const percent = { type: "PERCENT" as const, value: 10, minOrder: 0, maxDiscount: 3_000_000 }
  assert.equal(promoDiscount(percent, 4_655_550), 465_500)
  assert.equal(promoDiscount(percent, 50_000_000), 3_000_000)
  const fixed = { type: "FIXED" as const, value: 1_500_000, minOrder: 12_000_000, maxDiscount: null }
  assert.equal(promoDiscount(fixed, 11_999_900), 0)
  assert.equal(promoDiscount({ ...fixed, minOrder: 0 }, 1_000_000), 1_000_000)
})

test("доставка бесплатна от порога", () => {
  assert.equal(deliveryFee({ fee: 1_000_000, freeDeliveryFrom: 15_000_000 }, 14_999_900), 1_000_000)
  assert.equal(deliveryFee({ fee: 1_000_000, freeDeliveryFrom: 15_000_000 }, 15_000_000), 0)
  assert.equal(deliveryFee({ fee: 1_000_000, freeDeliveryFrom: null }, 99_000_000), 1_000_000)
})
