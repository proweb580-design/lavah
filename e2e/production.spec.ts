import { expect, test } from "@playwright/test"

import { db } from "./db"
import { E2E_PAYMENTS, testPhone } from "./env"

test.skip(
  !!process.env.E2E_BASE_URL,
  "нужен сервер с тестовыми ключами: запустите без E2E_BASE_URL"
)

test("заголовки безопасности на страницах", async ({ request }) => {
  const res = await request.get("/")
  const h = res.headers()
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'")
  expect(h["content-security-policy"]).not.toContain("unsafe-eval")
  expect(h["x-frame-options"]).toBe("DENY")
  expect(h["x-content-type-options"]).toBe("nosniff")
  expect(h["x-powered-by"]).toBeUndefined()
})

test("ежедневная очистка: только с секретом, удаляет старые коды и истёкшие сессии", async ({
  request,
}) => {
  const phone = testPhone(50)
  const user = await db.user.create({ data: { phone } })
  await db.session.create({
    data: {
      tokenHash: `e2e-${Date.now()}`,
      userId: user.id,
      expiresAt: new Date(Date.now() - 1000),
    },
  })
  await db.otpCode.create({
    data: {
      phone,
      codeHash: "x",
      expiresAt: new Date(),
      createdAt: new Date(Date.now() - 2 * 86_400_000),
    },
  })
  const fresh = await db.otpCode.create({
    data: { phone, codeHash: "y", expiresAt: new Date() },
  })

  expect((await request.get("/api/cron/cleanup")).status()).toBe(401)
  expect(
    (
      await request.get("/api/cron/cleanup", {
        headers: { authorization: "Bearer wrong" },
      })
    ).status()
  ).toBe(401)
  const ok = await request.get("/api/cron/cleanup", {
    headers: { authorization: `Bearer ${E2E_PAYMENTS.CRON_SECRET}` },
  })
  expect(ok.status()).toBe(200)

  expect(await db.session.count({ where: { userId: user.id } })).toBe(0)
  expect(
    (await db.otpCode.findMany({ where: { phone } })).map((c) => c.id)
  ).toEqual([fresh.id])
})
