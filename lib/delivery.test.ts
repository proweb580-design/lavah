import assert from "node:assert/strict"
import { test } from "node:test"

import { distanceKm, findZone, isOpenAt } from "./delivery"
import { canTransition, nextStatus } from "./order-status"

const restaurant = { lat: 41.3385, lng: 69.2853 }
const zones = [
  { id: "far", radiusKm: 12, fee: 2_200_000, minOrder: 8_000_000, etaMinutes: 55 },
  { id: "near", radiusKm: 3, fee: 1_000_000, minOrder: null, etaMinutes: 30 },
  { id: "mid", radiusKm: 7, fee: 1_500_000, minOrder: null, etaMinutes: 40 },
]

test("расстояние: Ташкент, Амир Темур -> Чорсу около 4 км", () => {
  const km = distanceKm(restaurant, { lat: 41.3264, lng: 69.2347 })
  assert.ok(km > 4 && km < 5, `получилось ${km}`)
})

test("зона: самая маленькая подходящая, вне зон null", () => {
  assert.equal(findZone(zones, restaurant, { lat: 41.34, lng: 69.29 })?.id, "near")
  assert.equal(findZone(zones, restaurant, { lat: 41.3264, lng: 69.2347 })?.id, "mid")
  assert.equal(findZone(zones, restaurant, { lat: 41.0, lng: 69.0 }), null)
})

test("часы работы через полночь по времени Ташкента (UTC+5)", () => {
  const hours = { opensAt: "10:00", closesAt: "02:00" }
  assert.equal(isOpenAt(hours, new Date("2026-12-03T04:59:00Z")), false) // 09:59
  assert.equal(isOpenAt(hours, new Date("2026-12-03T05:00:00Z")), true) // 10:00
  assert.equal(isOpenAt(hours, new Date("2026-12-03T20:30:00Z")), true) // 01:30
  assert.equal(isOpenAt(hours, new Date("2026-12-03T21:00:00Z")), false) // 02:00
  assert.equal(isOpenAt({ opensAt: "09:00", closesAt: "21:00" }, new Date("2026-12-03T10:00:00Z")), true)
})

test("статусы: только шаг вперёд, отмена до передачи курьеру", () => {
  assert.equal(canTransition("DELIVERY", "ACCEPTED", "COOKING"), true)
  assert.equal(canTransition("DELIVERY", "ACCEPTED", "DELIVERED"), false)
  assert.equal(canTransition("DELIVERY", "COOKING", "READY_FOR_PICKUP"), false)
  assert.equal(canTransition("PICKUP", "COOKING", "READY_FOR_PICKUP"), true)
  assert.equal(canTransition("DELIVERY", "COOKING", "CANCELLED"), true)
  assert.equal(canTransition("DELIVERY", "ON_THE_WAY", "CANCELLED"), false)
  assert.equal(canTransition("DELIVERY", "DELIVERED", "CANCELLED"), false)
  assert.equal(nextStatus("PICKUP", "READY_FOR_PICKUP"), "DELIVERED")
  assert.equal(nextStatus("DELIVERY", "DELIVERED"), null)
})
