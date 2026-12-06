// Наполняет БД демо-данными из seed-data.ts. Безопасно запускать повторно: записи обновляются по slug/key.
// Запуск: npx prisma db seed
import "dotenv/config"

import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "../generated/prisma/client"
import { sum } from "../lib/money"
import type { OptionGroup } from "../lib/types"
import { categories, products, promotions } from "./seed-data"

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL
if (!connectionString) throw new Error("Задайте DATABASE_URL или DIRECT_URL в .env")
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })

/** Демо-меню. Только для пустой базы: дальше меню ведётся в админке, и seed его не трогает. */
async function seedCatalog() {
  // Категории
  const categoryIds = new Map<string, string>()
  for (const [i, c] of categories.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, name: c.name, image: c.image, sortOrder: i },
      update: { name: c.name, image: c.image, sortOrder: i },
    })
    categoryIds.set(c.slug, row.id)
  }

  // Группы допов (общие для товаров)
  const groups = new Map<string, OptionGroup>()
  for (const p of products) for (const g of p.optionGroups) groups.set(g.id, g)
  const groupIds = new Map<string, string>()
  for (const g of groups.values()) {
    const row = await db.optionGroup.upsert({
      where: { key: g.id },
      create: { key: g.id, name: g.name, maxSelect: g.max },
      update: { name: g.name, maxSelect: g.max },
    })
    groupIds.set(g.id, row.id)
    for (const [i, o] of g.options.entries()) {
      await db.option.upsert({
        where: { groupId_key: { groupId: row.id, key: o.id } },
        create: { groupId: row.id, key: o.id, name: o.name, price: o.price, isAvailable: o.isAvailable, sortOrder: i },
        update: { name: o.name, price: o.price, sortOrder: i },
      })
    }
  }

  // Товары, размеры, допы, состав комбо
  for (const [i, p] of products.entries()) {
    const data = {
      categoryId: categoryIds.get(p.category)!,
      name: p.name,
      description: p.description,
      image: p.image,
      isNew: p.isNew,
      isPopular: p.isPopular,
      isSpicy: p.isSpicy,
      sortOrder: i,
    }
    const row = await db.product.upsert({
      where: { slug: p.slug },
      create: { slug: p.slug, isAvailable: p.isAvailable, ...data },
      update: data,
    })
    for (const [j, s] of p.sizes.entries()) {
      await db.productSize.upsert({
        where: { productId_key: { productId: row.id, key: s.id } },
        create: { productId: row.id, key: s.id, name: s.name, price: s.price, isDefault: !!s.isDefault, sortOrder: j },
        update: { name: s.name, price: s.price, isDefault: !!s.isDefault, sortOrder: j },
      })
    }
    await db.productOptionGroup.deleteMany({ where: { productId: row.id } })
    await db.productOptionGroup.createMany({
      data: p.optionGroups.map((g, j) => ({ productId: row.id, groupId: groupIds.get(g.id)!, sortOrder: j })),
    })
    await db.comboItem.deleteMany({ where: { productId: row.id } })
    await db.comboItem.createMany({
      data: p.comboItems.map((c, j) => ({ productId: row.id, name: c.name, quantity: c.quantity, sortOrder: j })),
    })
  }
}

async function main() {
  if ((await db.product.count()) === 0) await seedCatalog()
  else console.log("Меню уже есть: товары, категории и допы не меняются")

  // Акции
  for (const [i, p] of promotions.entries()) {
    const data = { title: p.title, text: p.text, image: p.image, href: p.href, sortOrder: i }
    await db.promotion.upsert({ where: { key: p.id }, create: { key: p.id, ...data }, update: data })
  }

  // Промокоды: создаются один раз, правки из админки не перетираются.
  const promoCodes = [
    { code: "LAVAH10", type: "PERCENT" as const, value: 10, maxDiscount: sum(30000), firstOrderOnly: true, perUserLimit: 1 },
    { code: "WEEKEND15", type: "FIXED" as const, value: sum(15000), minOrder: sum(120000) },
  ]
  for (const p of promoCodes) await db.promoCode.upsert({ where: { code: p.code }, create: p, update: {} })

  // Зоны доставки: только если их ещё нет.
  if ((await db.deliveryZone.count()) === 0) {
    await db.deliveryZone.createMany({
      data: [
        { name: "До 3 км", radiusKm: 3, fee: sum(10000), etaMinutes: 30 },
        { name: "До 7 км", radiusKm: 7, fee: sum(15000), etaMinutes: 40 },
        { name: "До 12 км", radiusKm: 12, fee: sum(22000), minOrder: sum(80000), etaMinutes: 55 },
      ],
    })
  }

  // Настройки заведения (одна строка): создаются один раз.
  await db.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      restaurantLat: 41.3385,
      restaurantLng: 69.2853,
      pickupAddress: {
        ru: "Ташкент, Юнусабадский район, ул. Амира Темура, 107",
        uz: "Toshkent, Yunusobod tumani, Amir Temur koʻchasi, 107",
        en: "107 Amir Temur Street, Yunusabad, Tashkent",
      },
      phone: "+998712000000",
      opensAt: "10:00",
      closesAt: "02:00",
      minOrder: sum(40000),
      freeDeliveryFrom: sum(150000),
    },
    update: {},
  })

  // Администратор из ADMIN_PHONE
  const adminPhone = process.env.ADMIN_PHONE?.replace(/[\s()-]/g, "")
  if (adminPhone && /^\+998\d{9}$/.test(adminPhone)) {
    await db.user.upsert({
      where: { phone: adminPhone },
      create: { phone: adminPhone, role: "ADMIN", name: "Admin" },
      update: { role: "ADMIN" },
    })
    console.log(`Администратор: ${adminPhone}`)
  } else if (adminPhone) {
    console.warn("ADMIN_PHONE должен быть в формате +998XXXXXXXXX, администратор не создан")
  }

  const counts = await Promise.all([db.category.count(), db.product.count(), db.option.count(), db.promoCode.count()])
  console.log(`Готово: категорий ${counts[0]}, товаров ${counts[1]}, допов ${counts[2]}, промокодов ${counts[3]}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
