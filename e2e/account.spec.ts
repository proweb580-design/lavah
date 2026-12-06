import { expect, test } from "@playwright/test"

import { hashOtp } from "../lib/otp"
import { createOrderFixture, db, signIn } from "./db"
import { testPhone } from "./env"
import { addProduct, fillContacts, pickDeliveryPoint } from "./helpers"

test.describe("Вход и кабинет", () => {
  test("кабинет требует входа; вход по SMS-коду, неверный код считается", async ({
    page,
  }) => {
    const phone = testPhone(10)
    await page.goto("/account")
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/)

    await page.getByLabel("Номер телефона").fill("+998 90 000 20 10")
    await page.getByRole("button", { name: "Получить код" }).click()
    await expect(
      page.getByText(/Отправили 6 цифр на \+998 90 000 20 10/)
    ).toBeVisible()

    // Код ушёл бы по SMS. Тест знает секрет и подменяет хеш последнего кода своим: в приложении фиксированного кода нет.
    const otp = await db.otpCode.findFirstOrThrow({
      where: { phone },
      orderBy: { createdAt: "desc" },
    })
    await db.otpCode.update({
      where: { id: otp.id },
      data: { codeHash: hashOtp(process.env.OTP_SECRET!, phone, "123456") },
    })

    const code = page.getByRole("textbox", { name: "Введите код" })
    await code.click()
    await page.keyboard.type("000000")
    await expect(
      page.getByText("Неверный код. Осталось попыток: 4")
    ).toBeVisible()
    await code.click()
    await page.keyboard.type("123456")
    await expect(page).toHaveURL(/\/account$/)
    await expect(page.getByText(/\+998 90 000 20 10/)).toBeVisible()
  })

  test("история заказов и «Повторить» кладёт в корзину тот же размер и допы", async ({
    page,
    context,
  }) => {
    const phone = testPhone(11)
    const user = await signIn(context, phone, "CUSTOMER", "Повтор")
    const order = await createOrderFixture(phone, { userId: user.id })
    await page.goto("/account/orders")
    await expect(page.getByText(`Заказ №${order.number}`)).toBeVisible()
    await page.getByRole("button", { name: "Повторить" }).first().click()
    await expect(page).toHaveURL(/\/cart$/)
    await expect(page.getByText("Classic Lavash")).toBeVisible()
    await expect(page.getByText("Большой")).toBeVisible()
    await expect(page.getByText(/Сыр/)).toBeVisible()
  })

  test("адрес из заказа сохраняется и подставляется в следующий раз; выход", async ({
    page,
    context,
  }) => {
    const phone = testPhone(12)
    await signIn(context, phone, "CUSTOMER")
    await addProduct(page, "double-cheeseburger")
    await page.goto("/checkout")
    await expect(page.getByLabel("Телефон")).toHaveValue("+998 90 000 20 12")
    await fillContacts(page, "Сохранённый", "+998 90 000 20 12")
    await pickDeliveryPoint(page, "Тестовая улица, 1")
    await page.getByRole("button", { name: "Подтвердить заказ" }).click()
    await expect(page).toHaveURL(/\/orders\//)

    await page.goto("/account")
    await expect(
      page.getByRole("heading", { name: "Здравствуйте, Сохранённый!" })
    ).toBeVisible()
    await expect(page.getByText("Тестовая улица, 1")).toBeVisible()

    await addProduct(page, "double-cheeseburger")
    await page.goto("/checkout")
    await expect(page.getByLabel("Имя")).toHaveValue("Сохранённый")
    await expect(page.getByLabel("Улица, дом")).toHaveValue("Тестовая улица, 1")
    await expect(
      page.getByRole("button", { name: /Тестовая улица, 1/ })
    ).toHaveAttribute("aria-pressed", "true")

    await page.goto("/account")
    await page.getByRole("button", { name: "Выйти" }).click()
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 })
    await page.goto("/account")
    await expect(page).toHaveURL(/\/login/)
  })
})
