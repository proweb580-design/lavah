import { expect, test, type APIRequestContext } from "@playwright/test"

import { clickSign } from "../lib/payments"
import { createOrderFixture, db, ordersOf } from "./db"
import { E2E_PAYMENTS, testPhone } from "./env"
import { addProduct, fillContacts } from "./helpers"

// Кассы включаются тестовыми ключами только у сервера, который поднимает сам Playwright (npm run test:e2e).
test.skip(
  !!process.env.E2E_BASE_URL,
  "нужен сервер с тестовыми ключами касс: запустите без E2E_BASE_URL"
)

const paymeAuth = {
  authorization: `Basic ${Buffer.from(`Paycom:${E2E_PAYMENTS.PAYME_KEY}`).toString("base64")}`,
}
let rpcId = 0
async function payme(
  request: APIRequestContext,
  method: string,
  params: object,
  headers = paymeAuth
) {
  const res = await request.post("/api/payments/payme", {
    headers,
    data: { id: ++rpcId, method, params },
  })
  expect(res.status()).toBe(200)
  return (await res.json()) as {
    result?: Record<string, unknown>
    error?: { code: number }
  }
}

async function click(
  request: APIRequestContext,
  action: "0" | "1",
  f: Record<string, string>
) {
  const form: Record<string, string> = {
    service_id: E2E_PAYMENTS.CLICK_SERVICE_ID,
    click_paydoc_id: "1",
    error: "0",
    error_note: "Success",
    sign_time: "2026-12-04 12:00:00",
    action,
    ...f,
  }
  form.sign_string ??= clickSign(form, E2E_PAYMENTS.CLICK_SECRET_KEY)
  const res = await request.post(
    `/api/payments/click/${action === "0" ? "prepare" : "complete"}`,
    { form }
  )
  return (await res.json()) as {
    error: number
    merchant_prepare_id?: number
    merchant_confirm_id?: number
  }
}

const paymentStatus = async (id: string) =>
  (await db.order.findUniqueOrThrow({ where: { id } })).paymentStatus

test.describe("Онлайн-оплата", () => {
  test("Payme: заказ уводит на кассу, после оплаты страница заказа показывает «оплачен»", async ({
    page,
    request,
  }) => {
    const phone = testPhone(30)
    // Настоящая касса Payme в тесте не нужна: перехватываем переход и проверяем ссылку.
    await page.route("https://test.paycom.uz/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Payme test</h1>" })
    )
    await addProduct(page, "double-cheeseburger")
    await page.goto("/checkout")
    await fillContacts(page, "Тест Payme", phone)
    await page.getByRole("button", { name: "Самовывоз" }).click()
    await page.getByRole("radio", { name: "Payme" }).click()
    await page.getByRole("button", { name: "Подтвердить заказ" }).click()
    await page.waitForURL(/test\.paycom\.uz/)

    const [order] = await ordersOf(phone)
    expect(order.paymentMethod).toBe("PAYME")
    expect(order.paymentStatus).toBe("PENDING")
    const params = Buffer.from(
      new URL(page.url()).pathname.slice(1),
      "base64"
    ).toString()
    expect(params).toContain(`ac.order_id=${order.number}`)
    expect(params).toContain(`a=${order.total}`)

    await page.goto(`/orders/${order.trackingToken}`)
    await expect(page.getByText("Заказ ждёт оплаты")).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Оплатить через Payme" })
    ).toHaveAttribute("href", /test\.paycom\.uz/)

    const account = { order_id: String(order.number) }
    expect(
      (
        await payme(request, "CheckPerformTransaction", {
          amount: order.total,
          account,
        })
      ).result
    ).toEqual({ allow: true })
    const created = await payme(request, "CreateTransaction", {
      id: "e2e-ui-tx",
      time: Date.now(),
      amount: order.total,
      account,
    })
    expect(created.result?.state).toBe(1)
    expect(
      (await payme(request, "PerformTransaction", { id: "e2e-ui-tx" })).result
        ?.state
    ).toBe(2)

    await expect(page.getByText("Оплата: оплачен")).toBeVisible({
      timeout: 25_000,
    })
    await expect(page.getByText("Заказ ждёт оплаты")).toBeHidden()
  })

  test("Payme API: авторизация, сумма, заказ, одна транзакция на заказ, повтор и возврат", async ({
    request,
  }) => {
    const order = await createOrderFixture(testPhone(31), {
      paymentMethod: "PAYME",
    })
    const account = { order_id: String(order.number) }

    expect(
      (
        await payme(
          request,
          "CheckPerformTransaction",
          { amount: order.total, account },
          { authorization: "Basic bm9wZQ==" }
        )
      ).error?.code
    ).toBe(-32504)
    expect(
      (
        await payme(request, "CheckPerformTransaction", {
          amount: order.total - 100,
          account,
        })
      ).error?.code
    ).toBe(-31001)
    expect(
      (
        await payme(request, "CheckPerformTransaction", {
          amount: order.total,
          account: { order_id: "999999999" },
        })
      ).error?.code
    ).toBe(-31050)

    const time = Date.now()
    expect(
      (
        await payme(request, "CreateTransaction", {
          id: "e2e-a",
          time,
          amount: order.total,
          account,
        })
      ).result?.state
    ).toBe(1)
    // Повтор того же запроса отвечает той же транзакцией, вторая транзакция на заказ запрещена.
    expect(
      (
        await payme(request, "CreateTransaction", {
          id: "e2e-a",
          time,
          amount: order.total,
          account,
        })
      ).result?.state
    ).toBe(1)
    expect(
      (
        await payme(request, "CreateTransaction", {
          id: "e2e-b",
          time,
          amount: order.total,
          account,
        })
      ).error?.code
    ).toBe(-31008)

    expect(
      (await payme(request, "PerformTransaction", { id: "e2e-a" })).result
        ?.state
    ).toBe(2)
    expect(
      (await payme(request, "PerformTransaction", { id: "e2e-a" })).result
        ?.state
    ).toBe(2)
    expect(await paymentStatus(order.id)).toBe("PAID")
    // Оплаченный заказ больше не оплатить.
    expect(
      (
        await payme(request, "CheckPerformTransaction", {
          amount: order.total,
          account,
        })
      ).error?.code
    ).toBe(-31051)

    const statement = await payme(request, "GetStatement", {
      from: time - 1000,
      to: time + 1000,
    })
    expect(statement.result?.transactions).toContainEqual(
      expect.objectContaining({ id: "e2e-a", state: 2 })
    )

    expect(
      (await payme(request, "CancelTransaction", { id: "e2e-a", reason: 5 }))
        .result?.state
    ).toBe(-2)
    expect(await paymentStatus(order.id)).toBe("REFUNDED")
    expect(
      (await payme(request, "CheckTransaction", { id: "e2e-a" })).result
    ).toMatchObject({ state: -2, reason: 5 })
    expect(
      (await payme(request, "CheckTransaction", { id: "e2e-missing" })).error
        ?.code
    ).toBe(-31003)
  })

  test("Click: подпись, сумма, prepare → complete, повтор не платит дважды", async ({
    request,
  }) => {
    const order = await createOrderFixture(testPhone(32), {
      paymentMethod: "CLICK",
    })
    const base = {
      click_trans_id: "770001",
      merchant_trans_id: String(order.number),
      amount: (order.total / 100).toFixed(2),
    }

    expect(
      (await click(request, "0", { ...base, sign_string: "0".repeat(32) }))
        .error
    ).toBe(-1)
    expect((await click(request, "0", { ...base, amount: "1.00" })).error).toBe(
      -2
    )
    expect(
      (await click(request, "0", { ...base, merchant_trans_id: "999999999" }))
        .error
    ).toBe(-5)

    const prepared = await click(request, "0", base)
    expect(prepared.error).toBe(0)
    const prepareId = String(prepared.merchant_prepare_id)
    expect(await paymentStatus(order.id)).toBe("PENDING")

    expect(
      (await click(request, "1", { ...base, merchant_prepare_id: "0" })).error
    ).toBe(-6)
    const completed = await click(request, "1", {
      ...base,
      merchant_prepare_id: prepareId,
    })
    expect(completed.error).toBe(0)
    expect(await paymentStatus(order.id)).toBe("PAID")
    expect(
      (await click(request, "1", { ...base, merchant_prepare_id: prepareId }))
        .error
    ).toBe(-4)
  })
})
