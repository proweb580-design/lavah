import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ActionSwitch, AutoRefresh } from "@/components/admin/client"
import { RevenueChart } from "@/components/admin/revenue-chart"
import { AdminHeader, money, StatusBadge } from "@/components/admin/ui"
import { cn } from "@/lib/utils"
import type { OrderStatus } from "@/lib/order-status"
import { adminPage } from "@/server/admin"
import { setAcceptingOrdersAction } from "@/server/actions/admin/settings"
import { fetchSettings } from "@/server/services/settings"
import { getDashboard } from "@/server/services/stats"

export const metadata = { title: "Сводка" }

function StatTile({ label, value, note }: { label: string; value: string; note?: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold">{value}</CardTitle>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </CardHeader>
    </Card>
  )
}

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return <>вчера: {money(before)}</>
  const pct = Math.round(((now - before) / before) * 100)
  return (
    <>
      <span className={pct >= 0 ? "text-leaf" : "text-destructive"}>
        {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}%
      </span>{" "}
      к вчера
    </>
  )
}

export default async function AdminDashboard() {
  await adminPage()
  const [s, settings] = await Promise.all([getDashboard(), fetchSettings()])
  const activeTotal = s.active.reduce((n, a) => n + a.count, 0)

  return (
    <>
      <AutoRefresh seconds={60} />
      <AdminHeader title="Сводка" description="Деньги по заказам без отмен, время Ташкента">
        <Card size="sm" className="flex-row items-center gap-3 px-4">
          <ActionSwitch
            checked={settings.acceptingOrders}
            action={setAcceptingOrdersAction}
            label="Приём заказов"
          />
          <span className="text-sm font-medium">Приём заказов</span>
        </Card>
      </AdminHeader>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Выручка сегодня" value={money(s.today.revenue)} note={<Delta now={s.today.revenue} before={s.yesterday.revenue} />} />
        <StatTile label="Заказов сегодня" value={String(s.today.count)} note={`вчера: ${s.yesterday.count}`} />
        <StatTile label="Средний чек, 30 дней" value={money(s.avgCheck30)} note={`заказов: ${s.orders30}`} />
        <StatTile label="Новые клиенты, 30 дней" value={String(s.newCustomers)} note={`отмен за 30 дней: ${s.cancelled}`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="type-title">Выручка по дням, 14 дней</CardTitle>
            <CardDescription>За 30 дней: {money(s.revenue30)}</CardDescription>
          </CardHeader>
          <CardContent>
            <RevenueChart days={s.days} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="type-title">Активные заказы: {activeTotal}</CardTitle>
            <Link href="/admin/orders" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Все
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </CardHeader>
          <CardContent>
            {s.active.length === 0 ? (
              <p className="text-sm text-muted-foreground">Сейчас активных заказов нет.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {s.active.map((a) => (
                  <li key={a.status} className="flex items-center justify-between gap-3">
                    <StatusBadge status={a.status as OrderStatus} />
                    <span className="font-medium tabular-nums">{a.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="type-title">Популярное за 30 дней</CardTitle>
        </CardHeader>
        <CardContent>
          {s.top.length === 0 ? (
            <p className="text-sm text-muted-foreground">Пока нет заказов.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Товар</TableHead>
                  <TableHead className="text-right">Штук</TableHead>
                  <TableHead className="text-right">Выручка</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.top.map((t) => (
                  <TableRow key={t.name}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{t.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(t.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  )
}
