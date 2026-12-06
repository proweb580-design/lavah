import { expect, type Page } from "@playwright/test"

/** Открывает товар и кладёт его в корзину кнопкой конфигуратора. */
export async function addProduct(page: Page, slug: string, quantity = 1) {
  await page.goto(`/product/${slug}`)
  for (let i = 1; i < quantity; i++)
    await page.getByRole("button", { name: "Больше" }).first().click()
  await page.getByRole("button", { name: /^В корзину\s*\d/ }).click()
  await expect(page.getByText("Добавлено в корзину")).toBeVisible()
}

/** Сумма из текста вида "76 000 сум" в целых сумах. */
export const sumOf = (text: string) => Number(text.replace(/[^\d]/g, ""))

/** Страница не шире экрана (мобильная вёрстка без горизонтальной прокрутки). */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

/** Заполняет контакты в оформлении. */
export async function fillContacts(page: Page, name: string, phone: string) {
  await page.getByLabel("Имя").fill(name)
  await page.getByLabel("Телефон").fill(phone)
}

/** Ставит точку доставки кликом в центр карты (там ресторан, ближняя зона) и вписывает адрес вручную. */
export async function pickDeliveryPoint(
  page: Page,
  street = "Амира Темура, 107"
) {
  await page.getByLabel("Улица, дом").fill(street)
  const map = page.getByRole("application")
  await expect(map.locator(".leaflet-tile-loaded").first()).toBeVisible()
  await map.click()
  await expect(page.getByText("Примерно 30 мин")).toBeVisible()
}
