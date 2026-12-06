import "server-only"

import { unstable_cache } from "next/cache"

import type { Localized } from "@/lib/types"
import { db } from "@/server/db"

export const SETTINGS_TAG = "settings"

/** Настройки заведения и зоны доставки прямо из БД (для создания заказа). */
export async function fetchSettings() {
  const [settings, zones] = await Promise.all([
    db.settings.findUnique({ where: { id: 1 } }),
    db.deliveryZone.findMany({
      where: { isActive: true },
      orderBy: { radiusKm: "asc" },
    }),
  ])
  if (!settings)
    throw new Error("Нет строки Settings: выполните `npx prisma db seed`")
  return {
    restaurantLat: settings.restaurantLat,
    restaurantLng: settings.restaurantLng,
    phone: settings.phone,
    opensAt: settings.opensAt,
    closesAt: settings.closesAt,
    minOrder: settings.minOrder,
    freeDeliveryFrom: settings.freeDeliveryFrom,
    pickupEnabled: settings.pickupEnabled,
    acceptingOrders: settings.acceptingOrders,
    pickupAddress: settings.pickupAddress as Localized,
    zones: zones.map(({ id, name, radiusKm, fee, minOrder, etaMinutes }) => ({
      id,
      name,
      radiusKm,
      fee,
      minOrder,
      etaMinutes,
    })),
  }
}

/** То же с кешем: для страниц и предварительного расчёта (меняется в админке). */
export const getSettings = unstable_cache(fetchSettings, ["settings-v1"], {
  tags: [SETTINGS_TAG],
  revalidate: 300,
})

export type Settings = Awaited<ReturnType<typeof getSettings>>
