import { money } from "@/components/admin/ui"

const dayFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit" })
const weekdayFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Tashkent", weekday: "short", day: "numeric", month: "long" })

/** Сокращение для оси: 1,2 млн / 850 тыс. */
function compact(tiyin: number) {
  const sum = tiyin / 100
  if (sum >= 1_000_000) return `${(sum / 1_000_000).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} млн`
  if (sum >= 1_000) return `${Math.round(sum / 1_000)} тыс.`
  return String(Math.round(sum))
}

/**
 * Выручка по дням: один ряд, один цвет, без легенды (ряд назван заголовком).
 * Подсказка на каждом столбце по наведению и фокусу; та же информация есть в таблице ниже.
 */
export function RevenueChart({ days }: { days: { start: number; revenue: number; count: number }[] }) {
  // Пока выручки нет, ось в масштабе 100 тыс. сум, а не «0.01» (1 тийин).
  const max = Math.max(...days.map((d) => d.revenue)) || 10_000_000
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex gap-3">
        <div className="flex h-48 w-16 shrink-0 flex-col whitespace-nowrap justify-between py-0.5 text-right text-xs text-muted-foreground tabular-nums" aria-hidden>
          <span>{compact(max)}</span>
          <span>0</span>
        </div>
        <div className="relative flex h-48 flex-1 items-end gap-[2px] border-b border-border">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-border" />
          {days.map((d, i) => {
            const label = `${weekdayFmt.format(d.start)}: ${money(d.revenue)}, заказов ${d.count}`
            return (
              <div
                key={d.start}
                tabIndex={0}
                aria-label={label}
                className="group relative flex h-full flex-1 items-end justify-center rounded-sm outline-none focus-visible:bg-secondary"
              >
                <div
                  className="w-full max-w-6 rounded-t-sm bg-primary transition-opacity group-hover:opacity-80"
                  style={{ height: `${(d.revenue / max) * 100}%` }}
                />
                <div
                  role="tooltip"
                  className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max max-w-48 rounded-lg bg-foreground px-3 py-2 text-xs text-background shadow-overlay group-hover:block group-focus-visible:block ${i > days.length - 4 ? "right-0" : i < 3 ? "left-0" : ""}`}
                >
                  <div className="font-medium">{weekdayFmt.format(d.start)}</div>
                  <div className="tabular-nums">{money(d.revenue)}</div>
                  <div className="opacity-70">заказов: {d.count}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex gap-[2px] pl-[calc(4rem+0.75rem)] text-xs text-muted-foreground" aria-hidden>
        {days.map((d, i) => (
          <span key={d.start} className="flex-1 text-center">
            {i % 2 === 1 ? dayFmt.format(d.start) : ""}
          </span>
        ))}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Показать таблицей</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">День</th>
              <th className="py-1 text-right font-medium">Заказов</th>
              <th className="py-1 text-right font-medium">Выручка</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.start} className="border-t border-border">
                <td className="py-1">{weekdayFmt.format(d.start)}</td>
                <td className="py-1 text-right">{d.count}</td>
                <td className="py-1 text-right">{money(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
