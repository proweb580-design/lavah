import { z } from "zod"

import { promoCodeSchema } from "@/lib/validators/cart"
import { uzPhone } from "@/lib/validators/checkout"

// Формы админки работают в сумах; в тийины переводит сервер (toTiyin), схема значения не меняет,
// поэтому её можно безопасно проверять и в браузере, и на сервере.
export const toTiyin = (sum: number) => Math.round(sum * 100)
export const toSum = (tiyin: number) => tiyin / 100

const sum = z.number({ error: "Введите сумму" }).int("Без копеек").min(0, "Не меньше 0").max(100_000_000)
const optionalSum = sum.nullable()
const optionalInt = z.number().int().min(1).max(1_000_000).nullable()

/** ru обязателен; пустые uz и en на витрине заменяются русским текстом. */
const localized = (max: number, required = true) =>
  z.object({
    ru: required ? z.string().trim().min(1, "Заполните").max(max) : z.string().trim().max(max),
    uz: z.string().trim().max(max),
    en: z.string().trim().max(max),
  })

const slug = z
  .string()
  .trim()
  .min(2, "Минимум 2 символа")
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Латиница, цифры и дефис: double-cheeseburger")

const IMAGE_HOSTS = ["images.unsplash.com"]
/** Только хосты, разрешённые в next.config: иначе next/image не покажет картинку. */
export const imageUrl = z
  .url("Ссылка на картинку")
  .refine((v) => {
    const host = new URL(v).hostname
    return v.startsWith("https://") && (IMAGE_HOSTS.includes(host) || host.endsWith(".public.blob.vercel-storage.com"))
  }, "Загрузите фото или дайте ссылку с images.unsplash.com")

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Формат ЧЧ:ММ")
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .or(z.literal("").transform(() => null))

export const settingsSchema = z.object({
  restaurantLat: z.number().min(37).max(46),
  restaurantLng: z.number().min(55).max(74),
  pickupAddress: localized(200),
  phone: uzPhone,
  opensAt: time,
  closesAt: time,
  minOrder: sum,
  freeDeliveryFrom: optionalSum,
  pickupEnabled: z.boolean(),
  acceptingOrders: z.boolean(),
})
export type SettingsInput = z.input<typeof settingsSchema>

export const zoneSchema = z.object({
  name: z.string().trim().min(1, "Заполните").max(60),
  radiusKm: z.number().min(0.5, "От 0,5 км").max(50, "До 50 км"),
  fee: sum,
  minOrder: optionalSum,
  etaMinutes: z.number().int().min(10, "От 10 минут").max(240),
  isActive: z.boolean(),
})
export type ZoneInput = z.input<typeof zoneSchema>

export const promoSchema = z
  .object({
    code: promoCodeSchema.pipe(z.string().min(3, "Минимум 3 символа").regex(/^[A-Z0-9_-]+$/, "Латиница и цифры")),
    type: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int().min(1, "Больше 0").max(100_000_000),
    minOrder: sum,
    maxDiscount: optionalSum,
    maxUses: optionalInt,
    perUserLimit: optionalInt,
    firstOrderOnly: z.boolean(),
    startsAt: date,
    endsAt: date,
    isActive: z.boolean(),
  })
  .refine((v) => v.type !== "PERCENT" || v.value <= 100, { path: ["value"], message: "Процент от 1 до 100" })
  .refine((v) => !v.startsAt || !v.endsAt || v.startsAt <= v.endsAt, { path: ["endsAt"], message: "Конец раньше начала" })
export type PromoInput = z.input<typeof promoSchema>

export const categorySchema = z.object({
  slug,
  name: localized(60),
  image: imageUrl,
  sortOrder: z.number().int().min(0).max(10_000),
  isActive: z.boolean(),
})
export type CategoryInput = z.input<typeof categorySchema>

export const productSchema = z.object({
  slug,
  categoryId: z.string().min(1, "Выберите категорию"),
  name: localized(80),
  description: localized(600, false),
  image: imageUrl,
  isAvailable: z.boolean(),
  isNew: z.boolean(),
  isPopular: z.boolean(),
  isSpicy: z.boolean(),
  sortOrder: z.number().int().min(0).max(10_000),
  sizes: z
    .array(
      z.object({
        id: z.string().optional(),
        name: localized(40),
        price: sum.min(1, "Больше 0"),
        isDefault: z.boolean(),
      })
    )
    .min(1, "Нужен хотя бы один размер")
    .max(8)
    .refine((s) => s.filter((x) => x.isDefault).length === 1, "Отметьте один размер по умолчанию"),
  optionGroupIds: z.array(z.string()).max(10),
})
export type ProductInput = z.input<typeof productSchema>

export const optionSchema = z.object({
  groupId: z.string().min(1),
  name: localized(60),
  price: sum,
  isAvailable: z.boolean(),
})
export type OptionInput = z.input<typeof optionSchema>
