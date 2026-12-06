"use client"

import { SearchIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSearchParams } from "next/navigation"
import { useEffect, useState, useTransition } from "react"

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { usePathname, useRouter } from "@/i18n/navigation"
import type { SortKey } from "@/lib/types"

export function MenuToolbar({ count }: { count: number }) {
  const t = useTranslations("menu")
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [q, setQ] = useState(params.get("q") ?? "")
  const [pending, startTransition] = useTransition()

  const sortItems: Record<SortKey, string> = {
    popular: t("sortPopular"),
    "price-asc": t("sortPriceAsc"),
    "price-desc": t("sortPriceDesc"),
  }

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString())
    if (value) next.set(key, value)
    else next.delete(key)
    const query = next.toString()
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }))
  }

  // Поиск с задержкой, чтобы не дёргать сервер на каждую букву.
  const current = params.get("q") ?? ""
  useEffect(() => {
    if (q.trim() === current) return
    const id = setTimeout(() => update("q", q.trim() || null), 300)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <InputGroup className="sm:max-w-sm">
        <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
        <InputGroupInput
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
        />
        {q && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label={t("resetSearch")} onClick={() => setQ("")}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      <div className="flex items-center justify-between gap-3 sm:ml-auto">
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {t("count", { count })}
        </span>
        <Select
          items={sortItems}
          value={(params.get("sort") as SortKey) ?? "popular"}
          onValueChange={(v) => update("sort", v === "popular" ? null : (v as string))}
        >
          <SelectTrigger aria-label={t("sortLabel")} className="min-w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {Object.entries(sortItems).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
