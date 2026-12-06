import "dotenv/config"

import { createHash, randomBytes, randomUUID } from "node:crypto"
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { PrismaPg } from "@prisma/adapter-pg"
import type { BrowserContext } from "@playwright/test"

import { PrismaClient } from "../generated/prisma/client"
import { E2E_BASE_URL, PHONE_PREFIX } from "./env"

// Прямой доступ к БД для подготовки и проверки данных (без server-only модулей приложения).
export const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }),
})

const STATE = "e2e/.state.json"

/**
 * Готовит базу к прогону: круглосуточная работа и приём заказов (чтобы тесты не зависели от времени суток).
 * Исходные настройки сохраняются один раз и возвращаются в restore().
 */
export async function prepare() {
  const s = await db.settings.findUniqueOrThrow({ where: { id: 1 } })
  if (!existsSync(STATE))
    writeFileSync(
      STATE,
      JSON.stringify({
        opensAt: s.opensAt,
        closesAt: s.closesAt,
        acceptingOrders: s.acceptingOrders,
        pickupEnabled: s.pickupEnabled,
      })
    )
  await db.settings.update({
    where: { id: 1 },
    data: {
      opensAt: "00:00",
      closesAt: "00:00",
      acceptingOrders: true,
      pickupEnabled: true,
    },
  })
  await cleanup()
}

export async function restore() {
  await cleanup()
  if (existsSync(STATE)) {
    await db.settings.update({
      where: { id: 1 },
      data: JSON.parse(readFileSync(STATE, "utf8")),
    })
    rmSync(STATE)
  }
  // Тесты стоп-листа выключают товар: возвращаем.
  await db.product.updateMany({
    where: { slug: "onion-rings" },
    data: { isAvailable: true },
  })
  await db.promoCode.deleteMany({ where: { code: { startsWith: "E2E" } } })
}

/** Удаляет всё, что создали тесты: заказы, транзакции, пользователей, коды и сессии на тестовых номерах. */
export async function cleanup() {
  const phone = { startsWith: PHONE_PREFIX }
  const orders = await db.order.findMany({
    where: { phone },
    select: { id: true, promoCodeId: true },
  })
  const ids = orders.map((o) => o.id)
  await db.payment.deleteMany({ where: { orderId: { in: ids } } })
  // Возвращаем счётчики промокодов, занятые тестовыми заказами.
  for (const o of orders)
    if (o.promoCodeId)
      await db.promoCode.update({
        where: { id: o.promoCodeId },
        data: { usedCount: { decrement: 1 } },
      })
  await db.order.deleteMany({ where: { id: { in: ids } } })
  await db.otpCode.deleteMany({ where: { phone } })
  await db.user.deleteMany({ where: { phone } })
}

/** Входит под пользователем без SMS: создаёт сессию в БД и кладёт её cookie в браузер. */
export async function signIn(
  context: BrowserContext,
  phone: string,
  role: "CUSTOMER" | "ADMIN" = "CUSTOMER",
  name?: string
) {
  const user = await db.user.upsert({
    where: { phone },
    update: { role },
    create: { phone, role, name },
  })
  const token = randomBytes(32).toString("base64url")
  await db.session.create({
    data: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
      userId: user.id,
      expiresAt: new Date(Date.now() + 3600_000),
    },
  })
  await context.addCookies([
    { name: "lavah_session", value: token, url: E2E_BASE_URL },
  ])
  return user
}

export const ordersOf = (phone: string) =>
  db.order.findMany({
    where: { phone },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  })

/** Заказ-заготовка напрямую в БД: Classic Lavash большой с сыром ×1 (38 000 + 5 000). */
export async function createOrderFixture(
  phone: string,
  opts: {
    userId?: string
    paymentMethod?: "CASH" | "PAYME" | "CLICK"
    total?: number
  } = {}
) {
  const product = await db.product.findUniqueOrThrow({
    where: { slug: "classic-lavash" },
    include: {
      sizes: true,
      optionGroups: { include: { group: { include: { options: true } } } },
    },
  })
  const big = product.sizes.find((s) => !s.isDefault) ?? product.sizes[0]
  const cheese = product.optionGroups
    .flatMap((g) => g.group.options)
    .find((o) => (o.name as { ru: string }).ru === "Сыр")!
  const total = opts.total ?? big.price + cheese.price
  const online =
    opts.paymentMethod === "PAYME" || opts.paymentMethod === "CLICK"
  return db.order.create({
    data: {
      idempotencyKey: randomUUID(),
      trackingToken: randomBytes(18).toString("base64url"),
      userId: opts.userId,
      type: "PICKUP",
      paymentMethod: opts.paymentMethod ?? "CASH",
      paymentStatus: online ? "PENDING" : "NOT_REQUIRED",
      customerName: "Тест Заготовка",
      phone,
      subtotal: total,
      total,
      items: {
        create: {
          productId: product.id,
          productName: product.name ?? {},
          sizeId: big.id,
          sizeName: big.name ?? {},
          optionIds: [cheese.id],
          options: [{ name: cheese.name, price: cheese.price }],
          unitPrice: total,
          quantity: 1,
          lineTotal: total,
        },
      },
      events: { create: { status: "ACCEPTED" } },
    },
  })
}
