import "server-only"

import { clickPayUrl, paymeCheckoutUrl } from "@/lib/payments"
import { site } from "@/lib/site"

/** Какие онлайн-оплаты настроены. Без ключей способ скрыт в оформлении и отклоняется сервером. */
export function onlinePayments() {
  return {
    PAYME: Boolean(process.env.PAYME_MERCHANT_ID && process.env.PAYME_KEY),
    CLICK: Boolean(process.env.CLICK_SERVICE_ID && process.env.CLICK_MERCHANT_ID && process.env.CLICK_SECRET_KEY),
  }
}

/** Страница заказа, куда провайдер возвращает клиента. Статус оплаты на ней берётся из БД, а не из URL. */
function returnUrl(trackingToken: string, locale: string) {
  return `${site.url}${locale === "ru" ? "" : `/${locale}`}/orders/${trackingToken}`
}

/** Ссылка на оплату заказа у провайдера или null, если оплата не онлайн или не настроена. */
export function paymentUrl(order: {
  number: number
  total: number
  trackingToken: string
  locale: string
  paymentMethod: string
}) {
  const lang = (["ru", "uz", "en"].includes(order.locale) ? order.locale : "ru") as "ru" | "uz" | "en"
  const back = returnUrl(order.trackingToken, lang)
  if (order.paymentMethod === "PAYME" && onlinePayments().PAYME)
    return paymeCheckoutUrl({
      merchantId: process.env.PAYME_MERCHANT_ID!,
      orderId: String(order.number),
      amount: order.total,
      returnUrl: back,
      lang,
      test: process.env.PAYME_TEST_MODE === "true",
    })
  if (order.paymentMethod === "CLICK" && onlinePayments().CLICK)
    return clickPayUrl({
      serviceId: process.env.CLICK_SERVICE_ID!,
      merchantId: process.env.CLICK_MERCHANT_ID!,
      orderId: String(order.number),
      amount: order.total,
      returnUrl: back,
    })
  return null
}
