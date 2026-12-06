import "server-only"

import type { Localized } from "@/lib/types"
import { db } from "@/server/db"

const DAY = 24 * 60 * 60 * 1000
const TASHKENT_OFFSET = 5 * 60 * 60 * 1000 // UTC+5, без перехода на летнее время

/** Начало суток по Ташкенту, в мс UTC. */
export const dayStart = (t: number) => Math.floor((t + TASHKENT_OFFSET) / DAY) * DAY - TASHKENT_OFFSET

export async function getDashboard(now = Date.now()) {
  const today = dayStart(now)
  const from30 = new Date(today - 29 * DAY)

  // shortcut: суммы за 30 дней считаются в JS; при десятках тысяч заказов в месяц перенести в SQL GROUP BY.
  const [orders, active, top, newCustomers, cancelled] = await Promise.all([
    db.order.findMany({
      where: { createdAt: { gte: from30 }, status: { not: "CANCELLED" } },
      select: { createdAt: true, total: true },
    }),
    db.order.groupBy({
      by: ["status"],
      where: { status: { notIn: ["DELIVERED", "CANCELLED"] } },
      _count: { _all: true },
    }),
    db.orderItem.groupBy({
      by: ["productId"],
      where: { order: { createdAt: { gte: from30 }, status: { not: "CANCELLED" } } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    db.user.count({ where: { createdAt: { gte: from30 } } }),
    db.order.count({ where: { createdAt: { gte: from30 }, status: "CANCELLED" } }),
  ])

  const days = Array.from({ length: 14 }, (_, i) => ({ start: today - (13 - i) * DAY, revenue: 0, count: 0 }))
  let revenue30 = 0
  for (const o of orders) {
    revenue30 += o.total
    const day = days.find((d) => d.start === dayStart(o.createdAt.getTime()))
    if (day) {
      day.revenue += o.total
      day.count++
    }
  }

  const names = await db.product.findMany({
    where: { id: { in: top.map((t) => t.productId) } },
    select: { id: true, name: true },
  })
  const nameOf = new Map(names.map((p) => [p.id, (p.name as Localized).ru]))

  return {
    today: days[13],
    yesterday: days[12],
    days,
    orders30: orders.length,
    revenue30,
    // Средний чек до целых сумов.
    avgCheck30: orders.length ? Math.round(revenue30 / orders.length / 100) * 100 : 0,
    newCustomers,
    cancelled,
    active: active.map((a) => ({ status: a.status, count: a._count._all })),
    top: top.map((t) => ({
      name: nameOf.get(t.productId) ?? "—",
      quantity: t._sum.quantity ?? 0,
      revenue: t._sum.lineTotal ?? 0,
    })),
  }
}
