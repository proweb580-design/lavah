"use client"

import { LocateFixedIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type Point = { lat: number; lng: number }
type LatLng = [number, number]
/* eslint-disable @typescript-eslint/no-explicit-any -- у JS API Яндекс Карт 2.1 нет официальных типов */
type YMap = any
type YPlacemark = any
declare global {
  interface Window {
    ymaps?: any
  }
}

const YMAPS_LANG = { ru: "ru_RU", uz: "uz_UZ", en: "en_US" } as const
let ymapsLoading: Promise<any> | null = null

/** Грузит JS API Яндекс Карт один раз на страницу. */
function loadYmaps(locale: string): Promise<any> {
  ymapsLoading ??= new Promise((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_YANDEX_MAPS_KEY
    const lang = YMAPS_LANG[locale as keyof typeof YMAPS_LANG] ?? "ru_RU"
    const script = document.createElement("script")
    script.src = `https://api-maps.yandex.ru/2.1/?lang=${lang}${key ? `&apikey=${key}` : ""}`
    script.onload = () => window.ymaps!.ready(() => resolve(window.ymaps))
    script.onerror = () => {
      ymapsLoading = null
      reject(new Error("ymaps"))
    }
    document.head.append(script)
  })
  return ymapsLoading
}

const toLatLng = (p: Point): LatLng => [p.lat, p.lng]
const toPoint = ([lat, lng]: LatLng): Point => ({ lat, lng })

const PIN = `<svg width="36" height="44" viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg"><path d="M18 43s15-14.2 15-25A15 15 0 0 0 3 18c0 10.8 15 25 15 25Z" fill="#c93a0c" stroke="#fff" stroke-width="3"/><circle cx="18" cy="18" r="5.5" fill="#fff"/></svg>`

/**
 * Карта (Яндекс) для выбора точки доставки. Клик или перетаскивание метки ставит точку,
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
  const map = useRef<YMap | null>(null)
  const marker = useRef<YPlacemark | null>(null)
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
    loadYmaps(locale)
      .then((ymaps) => {
        if (disposed || !el.current || map.current) return
        const m = new ymaps.Map(
          el.current,
          { center: toLatLng(value ?? center), zoom: value ? 16 : 12, controls: ["zoomControl"] },
          { suppressMapOpenBlock: true }
        )
        m.geoObjects.add(
          new ymaps.Circle([toLatLng(center), radiusKm * 1000], {}, {
            strokeColor: "#c93a0c",
            strokeWidth: 1.5,
            fillColor: "#c93a0c0a",
            interactivityModel: "default#transparent",
          })
        )
        const place = (p: Point) => {
          if (!marker.current) {
            marker.current = new ymaps.Placemark(toLatLng(p), {}, {
              iconLayout: "default#image",
              iconImageHref: `data:image/svg+xml,${encodeURIComponent(PIN)}`,
              iconImageSize: [36, 44],
              iconImageOffset: [-18, -43],
              draggable: true,
            })
            marker.current.events.add("dragend", () => {
              void pick.current(toPoint(marker.current.geometry.getCoordinates()))
            })
            m.geoObjects.add(marker.current)
          } else marker.current.geometry.setCoordinates(toLatLng(p))
        }
        if (value) place(value)
        m.events.add("click", (e: any) => {
          const p = toPoint(e.get("coords"))
          place(p)
          void pick.current(p)
        })
        map.current = m
        placeRef.current = place
        el.current.dataset.ready = ""
      })
      .catch(() => toast.error(t("mapUnavailable")))
    return () => {
      disposed = true
      map.current?.destroy()
      map.current = null
      marker.current = null
    }
    // Карта создаётся один раз; дальше метку двигают клики.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Точку поменяли снаружи (выбор сохранённого адреса): двигаем метку и карту.
  useEffect(() => {
    if (!value || !map.current) return
    const at = marker.current?.geometry.getCoordinates()
    if (at && at[0] === value.lat && at[1] === value.lng) return
    placeRef.current?.(value)
    map.current.setCenter(toLatLng(value), 16)
  }, [value?.lat, value?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  const locate = () => {
    if (!navigator.geolocation) return toast.error(t("geoUnavailable"))
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        placeRef.current?.(p)
        map.current?.setCenter(toLatLng(p), 16)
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
          className="absolute right-3 bottom-8 z-[1000] shadow-raised"
        >
          {locating ? <Spinner data-icon="inline-start" /> : <LocateFixedIcon data-icon="inline-start" />}
          {t("locateMe")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t("mapHint")}</p>
    </div>
  )
}
