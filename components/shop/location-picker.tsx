"use client"

import "leaflet/dist/leaflet.css"

import type { Map as LeafletMap, Marker } from "leaflet"
import { LocateFixedIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type Point = { lat: number; lng: number }

const PIN = `<svg width="36" height="44" viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg"><path d="M18 43s15-14.2 15-25A15 15 0 0 0 3 18c0 10.8 15 25 15 25Z" fill="#c93a0c" stroke="#fff" stroke-width="3"/><circle cx="18" cy="18" r="5.5" fill="#fff"/></svg>`

/**
 * Карта для выбора точки доставки. Клик или перетаскивание метки ставит точку,
 * по ней подтягивается адрес (OpenStreetMap Nominatim), который клиент может поправить.
 */
export function LocationPicker({
  value,
  center,
  radiusKm,
  onChange,
}: {
  value: Point | null
  center: Point
  radiusKm: number
  onChange: (point: Point, address: string | null) => void
}) {
  const t = useTranslations("checkout")
  const locale = useLocale()
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const placeRef = useRef<((p: Point) => void) | null>(null)
  const onChangeRef = useRef(onChange)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  // shortcut: публичный Nominatim (до 1 запроса в секунду); при большом потоке заказов заменить на платный геокодер.
  const pick = useRef(async (p: Point) => {
    onChangeRef.current(p, null)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${p.lat}&lon=${p.lng}&accept-language=${locale}`
      )
      const data = await res.json()
      const a = data?.address ?? {}
      const street = [a.road ?? a.pedestrian ?? a.neighbourhood ?? a.suburb, a.house_number].filter(Boolean).join(", ")
      if (street) onChangeRef.current(p, street)
    } catch {
      // Адрес можно ввести вручную; точка уже сохранена.
    }
  })

  useEffect(() => {
    let disposed = false
    import("leaflet").then((L) => {
      if (disposed || !el.current || map.current) return
      const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView(
        value ?? center,
        value ? 16 : 12
      )
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m)
      L.circle(center, {
        radius: radiusKm * 1000,
        color: "#c93a0c",
        weight: 1.5,
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(m)
      const icon = L.divIcon({ html: PIN, className: "", iconSize: [36, 44], iconAnchor: [18, 43] })
      const place = (p: Point) => {
        if (!marker.current) {
          marker.current = L.marker(p, { icon, draggable: true, keyboard: false }).addTo(m)
          marker.current.on("dragend", () => {
            const ll = marker.current!.getLatLng()
            void pick.current({ lat: ll.lat, lng: ll.lng })
          })
        } else marker.current.setLatLng(p)
      }
      if (value) place(value)
      m.on("click", (e) => {
        place(e.latlng)
        void pick.current({ lat: e.latlng.lat, lng: e.latlng.lng })
      })
      map.current = m
      placeRef.current = place
    })
    return () => {
      disposed = true
      map.current?.remove()
      map.current = null
      marker.current = null
    }
    // Карта создаётся один раз; дальше метку двигают клики.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Точку поменяли снаружи (выбор сохранённого адреса): двигаем метку и карту.
  useEffect(() => {
    if (!value || !map.current) return
    const at = marker.current?.getLatLng()
    if (at && at.lat === value.lat && at.lng === value.lng) return
    placeRef.current?.(value)
    map.current.setView(value, 16)
  }, [value?.lat, value?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  const locate = () => {
    if (!navigator.geolocation) return toast.error(t("geoUnavailable"))
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        placeRef.current?.(p)
        map.current?.setView(p, 16)
        void pick.current(p)
      },
      () => {
        setLocating(false)
        toast.error(t("geoDenied"))
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative isolate overflow-hidden rounded-lg ring-1 ring-border">
        <div ref={el} className="h-64 w-full bg-secondary sm:h-72" role="application" aria-label={t("mapLabel")} />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={locate}
          disabled={locating}
          className="absolute right-3 bottom-3 z-[1000] shadow-raised"
        >
          {locating ? <Spinner data-icon="inline-start" /> : <LocateFixedIcon data-icon="inline-start" />}
          {t("locateMe")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t("mapHint")}</p>
    </div>
  )
}
