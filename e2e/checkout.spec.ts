import { expect, test } from "@playwright/test"

import { db, ordersOf } from "./db"
import { testPhone } from "./env"
import { addProduct, fillContacts, pickDeliveryPoint } from "./helpers"

const submit = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: "Подтвердить заказ" })

test.describe("Оформление заказа", () => {
  test("пустая форма показывает ошибки и не создаёт заказ", async ({
    page,
  }) => {
    await addProduct(page, "double-cheeseburger")
    await page.goto("/checkout")
    await page.getByLabel("Телефон").fill("")
    await submit(page).click()
    await expect(page.getByText("Введите имя")).toBeVisible()
    await expect(page.getByText(/Введите номер в формате/)).toBeVisible()
    await expect(
      page.getByText("Отметьте точку доставки на карте")
    ).toBeVisible()
    await expect(page).toHaveURL(/\/checkout$/)
  })

  test("доставка: заказ создаётся с ценами из БД, страница отслеживания обновляется сама", async ({
    page,
  }) => {
    const phone = testPhone(1)
    await addProduct(page, "double-cheeseburger")
    await page.goto("/checkout")
    await fillContacts(page, "Тест Доставка", phone)
    await pickDeliveryPoint(page)
    await page.getByLabel("Квартира").fill("12")
    await submit(page).click()

    await expect(page).toHaveURL(/\/orders\/[\w-]{20,}/)
    await expect(
      page.getByRole("heading", { name: /Заказ №\d+/ })
    ).toBeVisible()
    const [order] = await ordersOf(phone)
    expect(order.type).toBe("DELIVERY")
    expect(order.subtotal).toBe(5_200_000)
    expect(order.deliveryFee).toBe(1_000_000) // ближняя зона, 3 км
    expect(order.total).toBe(6_200_000)
    expect(order.apartment).toBe("12")

    // Кухня взяла заказ: страница узнаёт об этом опросом, без перезагрузки.
    await db.order.update({
      where: { id: order.id },
      data: { status: "COOKING", events: { create: { status: "COOKING" } } },
    })
    const badge = page.locator("[data-slot=badge]").first()
    await expect(badge).toHaveText("Заказ принят")
    await expect(badge).toHaveText("Готовится", { timeout: 25_000 })
  })

  test("самовывоз: без адреса и без платы за доставку", async ({ page }) => {
    const phone = testPhone(2)
    await addProduct(page, "classic-lavash", 2)
    await page.goto("/checkout")
    await fillContacts(page, "Тест Самовывоз", phone)
    await page
      .getByRole("radio", { name: "Самовывоз" })
      .or(page.getByRole("button", { name: "Самовывоз" }))
      .first()
      .click()
    await submit(page).click()
    await expect(page).toHaveURL(/\/orders\//)
    await expect(page.getByText("Готов к выдаче")).toBeVisible()
    const [order] = await ordersOf(phone)
    expect(order.type).toBe("PICKUP")
    expect(order.deliveryFee).toBe(0)
    expect(order.total).toBe(6_000_000)
  })

  test("двойное нажатие создаёт один заказ", async ({ page }) => {
    const phone = testPhone(3)
    await addProduct(page, "cheeseburger", 2)
    await page.goto("/checkout")
    await fillContacts(page, "Тест Дубль", phone)
    await page.getByRole("button", { name: "Самовывоз" }).click()
    await submit(page).dblclick()
    await expect(page).toHaveURL(/\/orders\//)
    expect(await ordersOf(phone)).toHaveLength(1)
  })

  test("подменённая в браузере цена не попадает в заказ", async ({ page }) => {
    const phone = testPhone(4)
    await addProduct(page, "bbq-burger")
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem("lavah-cart")!)
      saved.state.lines = saved.state.lines.map(
        (l: { unitPrice: number; quantity: number }) => ({
          ...l,
          unitPrice: 100,
          quantity: 1,
        })
      )
      localStorage.setItem("lavah-cart", JSON.stringify(saved))
    })
    await page.goto("/checkout")
    await fillContacts(page, "Тест Цена", phone)
    await page.getByRole("button", { name: "Самовывоз" }).click()
    await submit(page).click()
    await expect(page).toHaveURL(/\/orders\//)
    const [order] = await ordersOf(phone)
    expect(order.total).toBe(4_200_000) // BBQ Burger по цене из БД
  })
})
