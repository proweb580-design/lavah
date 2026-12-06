import { expect, test } from "@playwright/test"

import { createOrderFixture, db, signIn } from "./db"
import { ADMIN_PHONE, testPhone } from "./env"
import { addProduct } from "./helpers"

test.describe("Админка", () => {
  test("гостя отправляет на вход, клиент получает 404", async ({
    page,
    context,
  }) => {
    await page.goto("/admin")
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin/)
    await signIn(context, testPhone(20), "CUSTOMER")
    const res = await page.goto("/admin/orders")
    expect(res?.status()).toBe(404)
  })

  test("оператор ведёт заказ по статусам, клиент видит это; отмена с подтверждением", async ({
    page,
    context,
    browser,
  }) => {
    await signIn(context, ADMIN_PHONE, "ADMIN", "Оператор")
    const order = await createOrderFixture(testPhone(21))

    await page.goto("/admin/orders")
    await page.getByRole("link", { name: `№${order.number}` }).click()
    await expect(
      page.getByRole("heading", { name: `Заказ №${order.number}` })
    ).toBeVisible()
    await page.getByRole("button", { name: "Готовится" }).click()
    await expect(
      page.getByText(`Заказ №${order.number}: Готовится`)
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Готов к выдаче" })
    ).toBeVisible()

    // Клиент в своём браузере (без входа) видит новый статус.
    const client = await (await browser.newContext()).newPage()
    await client.goto(`/orders/${order.trackingToken}`)
    await expect(client.locator("[data-slot=badge]").first()).toHaveText(
      "Готовится"
    )
    await client.context().close()

    await page.getByRole("button", { name: "Отменить заказ" }).click()
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Отменить заказ" })
      .click()
    await expect(page.getByText(`Заказ №${order.number} отменён`)).toBeVisible()
    const fresh = await db.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { events: true },
    })
    expect(fresh.status).toBe("CANCELLED")
    expect(fresh.events.map((e) => e.status)).toEqual([
      "ACCEPTED",
      "COOKING",
      "CANCELLED",
    ])
  })

  test("стоп-лист: выключенный товар нельзя заказать", async ({
    page,
    context,
  }) => {
    await signIn(context, ADMIN_PHONE, "ADMIN")
    await page.goto("/admin/products?q=Onion")
    await page.getByRole("switch", { name: "В продаже: Onion Rings" }).click()
    await expect(
      page.getByRole("switch", { name: "В продаже: Onion Rings" })
    ).not.toBeChecked()
    await expect
      .poll(
        async () =>
          (
            await db.product.findUniqueOrThrow({
              where: { slug: "onion-rings" },
            })
          ).isAvailable
      )
      .toBe(false)

    await page.goto("/product/onion-rings")
    await expect(
      page.getByText("Сейчас нет в наличии. Загляните позже.")
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: /^В корзину\s*\d/ })
    ).toBeDisabled()

    await page.goto("/admin/products?q=Onion")
    await page.getByRole("switch", { name: "В продаже: Onion Rings" }).click()
    await expect
      .poll(
        async () =>
          (
            await db.product.findUniqueOrThrow({
              where: { slug: "onion-rings" },
            })
          ).isAvailable
      )
      .toBe(true)
  })

  test("новый промокод из админки сразу работает в корзине", async ({
    page,
    context,
  }) => {
    await signIn(context, ADMIN_PHONE, "ADMIN")
    await page.goto("/admin/promocodes")
    await page.getByRole("button", { name: "Новый промокод" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByLabel("Код").fill("e2e15")
    await dialog.getByLabel("Размер скидки").fill("15")
    await dialog.getByLabel("На один номер").fill("")
    await dialog.getByRole("button", { name: "Сохранить" }).click()
    await expect(page.getByText("Промокод создан")).toBeVisible()
    await expect(
      page.getByRole("cell", { name: "E2E15", exact: true })
    ).toBeVisible()

    await addProduct(page, "double-cheeseburger", 2)
    await page.goto("/cart")
    await page.getByPlaceholder(/^Промокод/).fill("E2E15")
    await page.getByRole("button", { name: "Применить" }).click()
    // 15% от 104 000 = 15 600
    await expect(page.getByText(/Промокод E2E15: скидка 15\s600/)).toBeVisible()
  })
})
