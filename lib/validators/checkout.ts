import { z } from "zod"

import { cartLineSchema, MAX_LINES, promoCodeSchema } from "@/lib/validators/cart"

/** +998 и 9 цифр; пробелы, скобки и дефисы убираются. */
export const uzPhone = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+998\d{9}$/, "phone"))

const short = (max: number) => z.string().trim().max(max, "tooLong")

export const PAYMENT_METHODS = ["CASH", "CARD_ON_DELIVERY", "PAYME", "CLICK"] as const

// Сообщения ошибок здесь ключи переводов (checkout.errors.*).
const checkoutFields = z.object({
  name: short(60).min(2, "name"),
  phone: uzPhone,
  type: z.enum(["DELIVERY", "PICKUP"]),
  street: short(160),
  entrance: short(10),
  floor: short(10),
  apartment: short(10),
  intercom: short(20),
  comment: short(500),
  paymentMethod: z.enum(PAYMENT_METHODS),
  // Точка на карте; границы примерно по Узбекистану.
  lat: z.number().min(37).max(46).nullable(),
  lng: z.number().min(55).max(74).nullable(),
})

type Fields = z.infer<typeof checkoutFields>
const deliveryRules = (v: Fields, ctx: z.RefinementCtx) => {
  if (v.type !== "DELIVERY") return
  if (v.street.length < 3) ctx.addIssue({ code: "custom", path: ["street"], message: "street" })
  if (v.lat == null || v.lng == null) ctx.addIssue({ code: "custom", path: ["lat"], message: "location" })
}

/** Форма оформления (клиент). */
export const checkoutSchema = checkoutFields.superRefine(deliveryRules)
export type CheckoutInput = z.input<typeof checkoutSchema>

/** Запрос на создание заказа (сервер): форма + корзина + ключ идемпотентности. */
export const orderSchema = checkoutFields
  .extend({
    lines: z.array(cartLineSchema).min(1).max(MAX_LINES),
    promoCode: promoCodeSchema.nullish(),
    idempotencyKey: z.uuid(),
    locale: z.enum(["ru", "uz", "en"]),
  })
  .superRefine(deliveryRules)
export type OrderInput = z.output<typeof orderSchema>
