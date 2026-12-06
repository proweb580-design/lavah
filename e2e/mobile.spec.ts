import { expect, test } from "@playwright/test"

import { ordersOf } from "./db"
import { testPhone } from "./env"
import { expectNoHorizontalScroll, fillContacts } from "./helpers"

// Проект "mobile" в playwright.config.ts: Pixel 7, сенсорный экран.
test.describe("Телефон", () => {
  test("ключевые страницы помещаются в экран", async ({ page }) => {
    for (const path of [
      "/",
      "/menu",
      "/product/classic-lavash",
      "/cart",
      "/login",
      "/contacts",
      "/uz/menu",
    ]) {
      await page.goto(path)
      await expect(page.locator("main")).toBeVisible()
      await expectNoHorizontalScroll(page)
    }
  })

  test("заказ с телефона: быстрое добавление, нижнее меню, самовывоз", async ({
    page,
  }) => {
    const phone = testPhone(40)
    await page.goto("/menu")
    await page
      .getByRole("button", { name: "В корзину: Cheeseburger", exact: true })
      .tap()
    await expect(page.getByText("Добавлено в корзину")).toBeVisible()

    const tabs = page.locator("nav.fixed")
    const cartTab = tabs.getByRole("link", { name: /Корзина/ })
    await expect(cartTab).toContainText("1")
    await cartTab.tap()
    await expect(page).toHaveURL(/\/cart$/)
    await expect(cartTab).toHaveAttribute("aria-current", "page")

    // Один чизбургер дешевле минимального заказа: кнопка оформления заблокирована, добавляем второй.
    await expect(
      page.getByRole("button", { name: "Оформить заказ" })
    ).toBeDisabled()
    await page.getByRole("button", { name: "Больше" }).tap()
    await page.getByRole("link", { name: "Оформить заказ" }).tap()
    await expect(page).toHaveURL(/\/checkout$/)
    await expectNoHorizontalScroll(page)
    await fillContacts(page, "Тест Мобильный", phone)
    await page.getByRole("button", { name: "Самовывоз" }).tap()
    await page.getByRole("button", { name: "Подтвердить заказ" }).tap()
    await expect(page).toHaveURL(/\/orders\//)
    await expectNoHorizontalScroll(page)
    expect(await ordersOf(phone)).toHaveLength(1)
  })
})
