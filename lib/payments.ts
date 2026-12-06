import { createHash, timingSafeEqual } from "node:crypto"

/** Payme: 12 часов от создания транзакции у Payme, после этого она отменяется с причиной 4. */
export const PAYME_TIMEOUT_MS = 12 * 60 * 60 * 1000

/** Ссылка на оплату Payme (GET): base64 от "m=…;ac.order_id=…;a=…;c=…;l=…". Сумма в тийинах. */
export function paymeCheckoutUrl(p: {
  merchantId: string
  orderId: string
  amount: number
  returnUrl: string
  lang: "ru" | "uz" | "en"
  test: boolean
}) {
  const params = [`m=${p.merchantId}`, `ac.order_id=${p.orderId}`, `a=${p.amount}`, `c=${p.returnUrl}`, `l=${p.lang}`].join(";")
  const host = p.test ? "https://test.paycom.uz" : "https://checkout.paycom.uz"
  return `${host}/${Buffer.from(params).toString("base64")}`
}

/** Payme шлёт Basic-авторизацию "Paycom:<ключ кассы>". Сравнение за постоянное время. */
export function paymeAuthorized(header: string | null, key: string) {
  if (!header?.startsWith("Basic ")) return false
  const got = Buffer.from(header.slice(6).trim(), "base64")
  const want = Buffer.from(`Paycom:${key}`)
  return got.length === want.length && timingSafeEqual(got, want)
}

/** Ссылка на оплату Click: сумма в сумах в формате N.NN. */
export function clickPayUrl(p: { serviceId: string; merchantId: string; orderId: string; amount: number; returnUrl: string }) {
  const q = new URLSearchParams({
    service_id: p.serviceId,
    merchant_id: p.merchantId,
    amount: (p.amount / 100).toFixed(2),
    transaction_param: p.orderId,
    return_url: p.returnUrl,
  })
  return `https://my.click.uz/services/pay?${q}`
}

/**
 * Подпись запроса Click (SHOP API):
 * prepare  md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
 * complete md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
 * Поля берутся строками как пришли, сумма тоже (иначе подпись не сойдётся).
 */
export function clickSign(f: Record<string, string>, secret: string) {
  const prepareId = f.action === "1" ? f.merchant_prepare_id : ""
  return createHash("md5")
    .update(f.click_trans_id + f.service_id + secret + f.merchant_trans_id + prepareId + f.amount + f.action + f.sign_time)
    .digest("hex")
}

export function clickSignValid(f: Record<string, string>, secret: string) {
  const want = Buffer.from(clickSign(f, secret))
  const got = Buffer.from(String(f.sign_string ?? "").toLowerCase())
  return got.length === want.length && timingSafeEqual(got, want)
}

/** Сумма Click в сумах ("12000" или "12000.00") в тийины; null, если это не сумма. */
export function clickAmountToTiyin(amount: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) return null
  return Math.round(Number(amount) * 100)
}
