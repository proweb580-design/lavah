import { expect, test } from "@playwright/test"

import { addProduct } from "./helpers"

test.describe("Каталог", () => {
  test("главная ведёт в меню, разделы на месте", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Бургеры"
    )
    await page.getByRole("link", { name: "Смотреть меню" }).first().click()
    await expect(page).toHaveURL(/\/menu$/)
    await expect(page.getByRole("heading", { name: "Всё меню" })).toBeVisible()
  })

  test("категория показывает только свои товары", async ({ page }) => {
    await page.goto("/menu/lavash")
    await expect(
      page.getByRole("link", { name: "Classic Lavash" }).first()
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Classic Burger" })
    ).toHaveCount(0)
  })

  test("поиск и сортировка по цене", async ({ page }) => {
    await page.goto("/menu")
    await page
      .getByRole("searchbox", { name: "Поиск по меню" })
      .last()
      .fill("Cheese")
    await expect(page).toHaveURL(/q=Cheese/)
    await expect(
      page.getByRole("link", { name: "Cheeseburger", exact: true }).first()
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Classic Burger" })
    ).toHaveCount(0)

    await page.goto("/menu?sort=price-asc")
    const prices = await page
      .locator("[data-slot=card] .type-price")
      .allInnerTexts()
    const nums = prices.map((p) => Number(p.replace(/[^\d]/g, "")))
    expect(nums.length).toBeGreaterThan(5)
    expect(nums).toEqual([...nums].sort((a, b) => a - b))
  })

  test("размер и допы меняют цену, товар попадает в корзину", async ({
    page,
  }) => {
    await page.goto("/product/classic-lavash")
    await page.getByRole("button", { name: /Большой/ }).click()
    await page.getByRole("checkbox", { name: "Сыр" }).check()
    // 38 000 за большой + 5 000 сыр
    await expect(
      page.getByRole("button", { name: /^В корзину\s*\d/ })
    ).toContainText("43 000")
    await page.getByRole("button", { name: /^В корзину\s*\d/ }).click()
    await page.goto("/cart")
    await expect(page.getByText("Classic Lavash")).toBeVisible()
    await expect(page.getByText("Большой")).toBeVisible()
    await expect(page.getByText(/Сыр/)).toBeVisible()
  })

  test("избранное сохраняется", async ({ page }) => {
    await page.goto("/product/bbq-burger")
    await page.getByRole("button", { name: "В избранное" }).first().click()
    await page.goto("/favorites")
    await expect(
      page.getByRole("link", { name: "BBQ Burger" }).first()
    ).toBeVisible()
  })

  test("несуществующая страница — 404 с выходом в меню", async ({ page }) => {
    const res = await page.goto("/nope-page")
    expect(res?.status()).toBe(404)
    await expect(
      page.getByRole("heading", { name: "Такой страницы нет" })
    ).toBeVisible()
    await expect(page.getByRole("link", { name: "В меню" })).toBeVisible()
  })

  test("узбекский и английский языки", async ({ page }) => {
    await page.goto("/uz/menu")
    await expect(page.locator("html")).toHaveAttribute("lang", "uz")
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Menyu" }).first()
    ).toBeVisible()
    await page.goto("/en/product/water")
    await expect(page.getByRole("heading", { name: "Water" })).toBeVisible()
    await expect(
      page.getByRole("button", { name: /^Add to cart\s*\d/ })
    ).toBeVisible()
  })
})

test.describe("Корзина", () => {
  test("пустая корзина предлагает меню", async ({ page }) => {
    await page.goto("/cart")
    await expect(page.getByText("В корзине пока пусто")).toBeVisible()
  })

  test("количество, сумма и удаление; корзина переживает перезагрузку", async ({
    page,
  }) => {
    await addProduct(page, "classic-burger")
    await page.goto("/cart")
    await page.getByRole("button", { name: "Больше" }).first().click()
    await expect(page.getByTestId("cart-subtotal")).toContainText("64 000")
    await page.reload()
    await expect(page.getByTestId("cart-subtotal")).toContainText("64 000")
    await page.getByRole("button", { name: "Удалить" }).first().click()
    await expect(page.getByText("В корзине пока пусто")).toBeVisible()
  })

  test("промокод: неверный отклоняется, верный даёт скидку", async ({
    page,
  }) => {
    await addProduct(page, "double-cheeseburger", 2)
    await page.goto("/cart")
    const promo = page.getByPlaceholder(/^Промокод/)
    await promo.fill("NOPE")
    await page.getByRole("button", { name: "Применить" }).click()
    await expect(page.getByText("Такого промокода нет")).toBeVisible()
    await promo.fill("lavah10")
    await page.getByRole("button", { name: "Применить" }).click()
    // 10% от 104 000 = 10 400
    await expect(
      page.getByText(/Промокод LAVAH10: скидка 10\s400/)
    ).toBeVisible()
  })

  test("меньше минимальной суммы оформить нельзя", async ({ page }) => {
    await addProduct(page, "water")
    await page.goto("/cart")
    await expect(
      page.getByText(/Минимальная сумма заказа 40\s000/)
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Оформить заказ" })
    ).toHaveCount(0)
  })
})
