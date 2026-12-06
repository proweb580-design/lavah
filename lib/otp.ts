import { createHmac, randomInt, timingSafeEqual } from "node:crypto"

export const OTP_LENGTH = 6

/** 6 случайных цифр из криптостойкого генератора. */
export const newOtpCode = () => randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0")

/** HMAC кода с привязкой к номеру: хеш из БД не подходит к другому телефону. */
export const hashOtp = (secret: string, phone: string, code: string) =>
  createHmac("sha256", secret).update(`${phone}:${code}`).digest("hex")

/** Сравнение за постоянное время. */
export function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex")
  const y = Buffer.from(b, "hex")
  return x.length === y.length && timingSafeEqual(x, y)
}
