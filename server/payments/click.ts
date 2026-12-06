import "server-only"

import { clickAmountToTiyin, clickSignValid } from "@/lib/payments"
import { db } from "@/server/db"

/**
 * Click SHOP API: Click присылает Prepare (action=0) и Complete (action=1) формой x-www-form-urlencoded,
 * мы отвечаем JSON. Заказ становится оплаченным только в успешном Complete с верной подписью.
 */

const NOTES: Record<number, string> = {
  0: "Success",
  [-1]: "SIGN CHECK FAILED!",
  [-2]: "Incorrect parameter amount",
  [-3]: "Action not found",
  [-4]: "Already paid",
  [-5]: "User does not exist",
  [-6]: "Transaction does not exist",
  [-7]: "Failed to update user",
  [-8]: "Error in request from click",
  [-9]: "Transaction cancelled",
}

const REQUIRED = ["click_trans_id", "service_id", "click_paydoc_id", "merchant_trans_id", "amount", "action", "error", "sign_time", "sign_string"]

export async function handleClick(form: FormData, expectedAction: "0" | "1") {
  const f: Record<string, string> = {}
  form.forEach((v, k) => {
    if (typeof v === "string") f[k] = v
  })
  const base = { click_trans_id: f.click_trans_id ?? null, merchant_trans_id: f.merchant_trans_id ?? null }
  const reply = (error: number, extra: Record<string, unknown> = {}) => ({ ...base, ...extra, error, error_note: NOTES[error] })

  try {
    const secret = process.env.CLICK_SECRET_KEY
    if (!secret || REQUIRED.some((k) => f[k] == null) || (expectedAction === "1" && f.merchant_prepare_id == null)) return reply(-8)
    if (!clickSignValid(f, secret)) return reply(-1)
    if (f.service_id !== process.env.CLICK_SERVICE_ID) return reply(-8)
    if (f.action !== expectedAction) return reply(-3)

    const order = /^\d{1,9}$/.test(f.merchant_trans_id)
      ? await db.order.findUnique({
          where: { number: Number(f.merchant_trans_id) },
          select: { id: true, total: true, status: true, paymentMethod: true, paymentStatus: true },
        })
      : null
    if (!order || order.paymentMethod !== "CLICK") return reply(-5)
    const amount = clickAmountToTiyin(f.amount)
    if (amount === null || amount !== order.total) return reply(-2)

    return expectedAction === "0" ? await prepare(f, order, reply) : await complete(f, order, reply)
  } catch (e) {
    console.error("click failed", e)
    return reply(-7)
  }
}

type Order = { id: string; total: number; status: string; paymentStatus: string }
type Reply = (error: number, extra?: Record<string, unknown>) => Record<string, unknown>

async function prepare(f: Record<string, string>, order: Order, reply: Reply) {
  // Повтор Prepare с тем же click_trans_id возвращает тот же merchant_prepare_id.
  const existing = await db.payment.findUnique({
    where: { provider_providerTxId: { provider: "CLICK", providerTxId: f.click_trans_id } },
  })
  if (existing) {
    if (existing.state < 0) return reply(-9)
    if (existing.state === 2) return reply(-4)
    return reply(0, { merchant_prepare_id: existing.number })
  }
  if (order.paymentStatus === "PAID") return reply(-4)
  if (order.status === "CANCELLED" || order.paymentStatus !== "PENDING") return reply(-9)
  if (Number(f.error) < 0) return reply(-9)

  const p = await db.payment.create({
    data: { provider: "CLICK", providerTxId: f.click_trans_id, orderId: order.id, amount: order.total, state: 1, raw: f },
  })
  return reply(0, { merchant_prepare_id: p.number })
}

async function complete(f: Record<string, string>, order: Order, reply: Reply) {
  const p = await db.payment.findUnique({
    where: { provider_providerTxId: { provider: "CLICK", providerTxId: f.click_trans_id } },
  })
  if (!p || String(p.number) !== f.merchant_prepare_id || p.orderId !== order.id) return reply(-6)
  if (p.state === 2) return reply(-4)
  if (p.state < 0) return reply(-9)

  // Click сообщает об ошибке списания: аннулируем платёж и отвечаем -9 (по документации).
  if (Number(f.error) < 0) {
    await db.payment.update({ where: { id: p.id }, data: { state: -1, cancelledAt: new Date(), reason: Number(f.error) } })
    return reply(-9)
  }

  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${order.id} FOR UPDATE`
    const fresh = await tx.order.findUniqueOrThrow({ where: { id: order.id }, select: { paymentStatus: true } })
    if (fresh.paymentStatus === "PAID") return reply(-4)
    const done = await tx.payment.updateMany({ where: { id: p.id, state: 1 }, data: { state: 2, performedAt: new Date() } })
    if (done.count === 0) return reply(-4)
    // Деньги уже списаны: даже если заказ успели отменить, отвечаем успехом, а возврат делает администратор.
    await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID" } })
    return reply(0, { merchant_confirm_id: p.number })
  })
}
