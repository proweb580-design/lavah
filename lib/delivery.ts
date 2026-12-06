// Доставка без БД: расстояние, выбор зоны, часы работы. Используется сервером и тестами.

export type Zone = { id: string; radiusKm: number; fee: number; minOrder: number | null; etaMinutes: number }

/** Расстояние по прямой между точками, км (формула гаверсинусов). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Самая маленькая зона, в радиус которой попадает точка; null, если адрес вне зон. */
export function findZone<Z extends Zone>(zones: Z[], restaurant: { lat: number; lng: number }, point: { lat: number; lng: number }) {
  const km = distanceKm(restaurant, point)
  return zones.toSorted((a, b) => a.radiusKm - b.radiusKm).find((z) => km <= z.radiusKm) ?? null
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}

/** Открыто ли заведение в момент now по времени Ташкента. closesAt меньше opensAt: работаем через полночь. */
export function isOpenAt(hours: { opensAt: string; closesAt: string }, now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const t = get("hour") * 60 + get("minute")
  const open = minutes(hours.opensAt)
  const close = minutes(hours.closesAt)
  if (open === close) return true // круглосуточно
  return open < close ? t >= open && t < close : t >= open || t < close
}
