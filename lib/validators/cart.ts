import { z } from "zod"

export const MAX_QTY = 50
export const MAX_LINES = 50

const id = z.string().min(1).max(40)

export const cartLineSchema = z.object({
  productId: id,
  sizeId: id,
  optionIds: z
    .array(id)
    .max(20)
    .refine((ids) => new Set(ids).size === ids.length),
  quantity: z.number().int().min(1).max(MAX_QTY),
})

export const promoCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .max(32)
  .regex(/^[A-Z0-9_-]+$/)

export const quoteSchema = z.object({
  lines: z.array(cartLineSchema).max(MAX_LINES),
  promoCode: promoCodeSchema.nullish(),
  delivery: z
    .object({
      type: z.enum(["DELIVERY", "PICKUP"]),
      lat: z.number().min(37).max(46).nullable(),
      lng: z.number().min(55).max(74).nullable(),
    })
    .nullish(),
})

export type QuoteInput = z.input<typeof quoteSchema>
