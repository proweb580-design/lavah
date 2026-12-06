// Статусы заказа и разрешённые переходы. Одна таблица для админки и будущего кабинета курьера.

export const ORDER_STATUSES = [
  "ACCEPTED",
  "COOKING",
  "READY_FOR_COURIER",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "ON_THE_WAY",
  "DELIVERED",
  "CANCELLED",
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type OrderType = "DELIVERY" | "PICKUP"

export const STATUS_FLOW: Record<OrderType, OrderStatus[]> = {
  DELIVERY: ["ACCEPTED", "COOKING", "READY_FOR_COURIER", "PICKED_UP", "ON_THE_WAY", "DELIVERED"],
  PICKUP: ["ACCEPTED", "COOKING", "READY_FOR_PICKUP", "DELIVERED"],
}

export const FINAL_STATUSES: OrderStatus[] = ["DELIVERED", "CANCELLED"]

/** Можно двигаться только на шаг вперёд по своему пути; отменить можно до передачи курьеру или выдачи. */
export function canTransition(type: OrderType, from: OrderStatus, to: OrderStatus) {
  if (FINAL_STATUSES.includes(from)) return false
  if (to === "CANCELLED") return !["PICKED_UP", "ON_THE_WAY"].includes(from)
  const flow = STATUS_FLOW[type]
  const i = flow.indexOf(from)
  return i >= 0 && flow[i + 1] === to
}

export const nextStatus = (type: OrderType, from: OrderStatus) => {
  const flow = STATUS_FLOW[type]
  const i = flow.indexOf(from)
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null
}
