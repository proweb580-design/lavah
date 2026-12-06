import "server-only"

import { PAYME_TIMEOUT_MS, paymeAuthorized } from "@/lib/payments"
import type { Payment, Prisma } from "@/generated/prisma/client"
import { db } from "@/server/db"

/**
 * Payme Merchant API (JSON-RPC): Payme сам вызывает эти методы, мы только отвечаем.
 * Заказ становится оплаченным только в PerformTransaction. Повторный вызов любого метода
 * с тем же id даёт тот же ответ (так требует песочница Payme).
 */

type Msg = { ru: string; uz: string; en: string }
class PaymeError extends Error {
  constructor(
    public code: number,
    public msg: Msg,
    public data?: string
  ) {
    super(msg.ru)
  }
}

const E = {
  auth: () => new PaymeError(-32504, { ru: "Недостаточно привилегий", uz: "Huquqlar yetarli emas", en: "Insufficient privileges" }),
  parse: () => new PaymeError(-32700, { ru: "Ошибка разбора JSON", uz: "JSON xatosi", en: "Parse error" }),
  request: () => new PaymeError(-32600, { ru: "Неверный запрос", uz: "Notoʻgʻri soʻrov", en: "Invalid request" }),
  method: (m: string) => new PaymeError(-32601, { ru: "Метод не найден", uz: "Metod topilmadi", en: "Method not found" }, m),
  amount: () => new PaymeError(-31001, { ru: "Неверная сумма", uz: "Notoʻgʻri summa", en: "Invalid amount" }),
  noTx: () => new PaymeError(-31003, { ru: "Транзакция не найдена", uz: "Tranzaksiya topilmadi", en: "Transaction not found" }),
  cantCancel: () => new PaymeError(-31007, { ru: "Заказ выполнен, отмена невозможна", uz: "Buyurtma bajarilgan, bekor qilib boʻlmaydi", en: "Order fulfilled, cannot cancel" }),
  cantPerform: () => new PaymeError(-31008, { ru: "Невозможно выполнить операцию", uz: "Amalni bajarib boʻlmaydi", en: "Unable to perform operation" }),
  noOrder: () => new PaymeError(-31050, { ru: "Заказ не найден", uz: "Buyurtma topilmadi", en: "Order not found" }, "order_id"),
  notPayable: () => new PaymeError(-31051, { ru: "Заказ нельзя оплатить", uz: "Buyurtmani toʻlab boʻlmaydi", en: "Order cannot be paid" }, "order_id"),
}

type Tx = Prisma.TransactionClient
const ms = (d: Date | null | undefined) => (d ? d.getTime() : 0)

function readParams(params: unknown) {
  const p = (params ?? {}) as Record<string, unknown>
  const account = (p.account ?? {}) as Record<string, unknown>
  return {
    id: typeof p.id === "string" ? p.id : null,
    time: typeof p.time === "number" ? p.time : null,
    amount: typeof p.amount === "number" ? p.amount : null,
    reason: typeof p.reason === "number" ? p.reason : null,
    orderId: typeof account.order_id === "string" || typeof account.order_id === "number" ? String(account.order_id) : null,
    from: typeof p.from === "number" ? p.from : null,
    to: typeof p.to === "number" ? p.to : null,
  }
}

/** Заказ по номеру из account.order_id и проверка, что его можно оплатить этой суммой. */
async function payableOrder(client: Tx | typeof db, orderId: string | null, amount: number | null) {
  if (!orderId || !/^\d{1,9}$/.test(orderId)) throw E.noOrder()
  const order = await client.order.findUnique({
    where: { number: Number(orderId) },
    select: { id: true, total: true, status: true, paymentMethod: true, paymentStatus: true },
  })
  if (!order) throw E.noOrder()
  if (order.paymentMethod !== "PAYME" || order.paymentStatus !== "PENDING" || order.status === "CANCELLED") throw E.notPayable()
  if (amount !== order.total) throw E.amount()
  return order
}

const txView = (p: Payment) => ({ create_time: ms(p.createdAt), transaction: String(p.number), state: p.state })

/** Транзакция старше 12 часов отменяется с причиной 4 (таймаут). */
async function expireIfStale(p: Payment) {
  if (p.state !== 1 || !p.providerTime || Date.now() - p.providerTime.getTime() <= PAYME_TIMEOUT_MS) return p
  return db.payment.update({ where: { id: p.id }, data: { state: -1, reason: 4, cancelledAt: new Date() } })
}

async function findTx(id: string | null) {
  if (!id) throw E.request()
  const p = await db.payment.findUnique({ where: { provider_providerTxId: { provider: "PAYME", providerTxId: id } } })
  if (!p) throw E.noTx()
  return p
}

const methods: Record<string, (params: ReturnType<typeof readParams>) => Promise<unknown>> = {
  async CheckPerformTransaction({ orderId, amount }) {
    await payableOrder(db, orderId, amount)
    // shortcut: фискальные данные (detail с кодами ИКПУ) не передаются; добавить поле ИКПУ товарам, когда касса потребует.
    return { allow: true }
  },

  async CreateTransaction({ id, time, amount, orderId }) {
    if (!id || time == null) throw E.request()
    const existing = await db.payment.findUnique({ where: { provider_providerTxId: { provider: "PAYME", providerTxId: id } } })
    if (existing) {
      const p = await expireIfStale(existing)
      if (p.state !== 1) throw E.cantPerform()
      return txView(p)
    }
    return db.$transaction(async (tx) => {
      const order = await payableOrder(tx, orderId, amount)
      // Блокируем заказ: две разные транзакции на один заказ одновременно не создадутся.
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${order.id} FOR UPDATE`
      const pending = await tx.payment.findFirst({ where: { orderId: order.id, provider: "PAYME", state: 1 } })
      if (pending) throw E.cantPerform()
      const p = await tx.payment.create({
        data: { provider: "PAYME", providerTxId: id, orderId: order.id, amount: order.total, state: 1, providerTime: new Date(time) },
      })
      return txView(p)
    })
  },

  async PerformTransaction({ id }) {
    let p = await findTx(id)
    if (p.state === 2) return { transaction: String(p.number), perform_time: ms(p.performedAt), state: 2 }
    p = await expireIfStale(p)
    if (p.state !== 1) throw E.cantPerform()
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${p.orderId} FOR UPDATE`
      const order = await tx.order.findUniqueOrThrow({ where: { id: p.orderId }, select: { status: true, paymentStatus: true } })
      if (order.status === "CANCELLED" || order.paymentStatus === "PAID") throw E.cantPerform()
      const now = new Date()
      const done = await tx.payment.updateMany({ where: { id: p.id, state: 1 }, data: { state: 2, performedAt: now } })
      if (done.count === 0) throw E.cantPerform()
      await tx.order.update({ where: { id: p.orderId }, data: { paymentStatus: "PAID" } })
      return { transaction: String(p.number), perform_time: now.getTime(), state: 2 }
    })
  },

  async CancelTransaction({ id, reason }) {
    const p = await findTx(id)
    const view = (x: Payment) => ({ transaction: String(x.number), cancel_time: ms(x.cancelledAt), state: x.state })
    if (p.state < 0) return view(p)
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${p.orderId} FOR UPDATE`
      const fresh = await tx.payment.findUniqueOrThrow({ where: { id: p.id } })
      if (fresh.state < 0) return view(fresh)
      if (fresh.state === 2) {
        const order = await tx.order.findUniqueOrThrow({ where: { id: p.orderId }, select: { status: true } })
        if (order.status === "DELIVERED") throw E.cantCancel()
      }
      const cancelled = await tx.payment.update({
        where: { id: p.id },
        data: { state: fresh.state === 2 ? -2 : -1, reason, cancelledAt: new Date() },
      })
      // Возврат после оплаты: деньги уходят клиенту. Отмена до оплаты: заказ снова ждёт оплаты, клиент может повторить.
      if (fresh.state === 2) await tx.order.update({ where: { id: p.orderId }, data: { paymentStatus: "REFUNDED" } })
      return view(cancelled)
    })
  },

  async CheckTransaction({ id }) {
    const p = await expireIfStale(await findTx(id))
    return {
      create_time: ms(p.createdAt),
      perform_time: ms(p.performedAt),
      cancel_time: ms(p.cancelledAt),
      transaction: String(p.number),
      state: p.state,
      reason: p.reason ?? null,
    }
  },

  async GetStatement({ from, to }) {
    if (from == null || to == null) throw E.request()
    const list = await db.payment.findMany({
      where: { provider: "PAYME", providerTime: { gte: new Date(from), lte: new Date(to) } },
      orderBy: { providerTime: "asc" },
      include: { order: { select: { number: true } } },
    })
    return {
      transactions: list.map((p) => ({
        id: p.providerTxId,
        time: ms(p.providerTime),
        amount: p.amount,
        account: { order_id: String(p.order.number) },
        create_time: ms(p.createdAt),
        perform_time: ms(p.performedAt),
        cancel_time: ms(p.cancelledAt),
        transaction: String(p.number),
        state: p.state,
        reason: p.reason ?? null,
      })),
    }
  },
}

/** Обрабатывает тело запроса Payme. Ответ всегда HTTP 200: ошибка передаётся в теле JSON-RPC. */
export async function handlePayme(raw: string, authHeader: string | null) {
  let id: unknown = null
  try {
    const key = process.env.PAYME_KEY
    if (!key || !paymeAuthorized(authHeader, key)) throw E.auth()
    let body: { id?: unknown; method?: unknown; params?: unknown }
    try {
      body = JSON.parse(raw)
    } catch {
      throw E.parse()
    }
    id = body?.id ?? null
    if (typeof body?.method !== "string" || typeof body.params !== "object" || body.params === null) throw E.request()
    const fn = methods[body.method]
    if (!fn) throw E.method(body.method)
    return { result: await fn(readParams(body.params)), id }
  } catch (e) {
    if (e instanceof PaymeError) return { error: { code: e.code, message: e.msg, ...(e.data && { data: e.data }) }, id }
    console.error("payme failed", e)
    return { error: { code: -32400, message: { ru: "Системная ошибка", uz: "Tizim xatosi", en: "System error" } }, id }
  }
}
