import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AutoRefresh } from "@/components/admin/client"
import { AdminHeader, dateTime, money, PAYMENT_LABEL, StatusBadge } from "@/components/admin/ui"
import type { Prisma } from "@/generated/prisma/client"
import { formatPhone } from "@/lib/phone"
import { cn } from "@/lib/utils"
import { adminPage } from "@/server/admin"
import { db } from "@/server/db"

export const metadata = { title: "Заказы" }

const TABS = [
  { key: "active", label: "Активные", where: { status: { notIn: ["DELIVERED", "CANCELLED"] } } },
  { key: "done", label: "Завершённые", where: { status: "DELIVERED" } },
  { key: "cancelled", label: "Отменённые", where: { status: "CANCELLED" } },
  { key: "all", label: "Все", where: {} },
] satisfies { key: string; label: string; where: Prisma.OrderWhereInput }[]

const LIMIT = 100

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  await adminPage("/admin/orders")
  const sp = await searchParams
  const tab = TABS.find((t) => t.key === sp.tab) ?? TABS[0]
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const digits = q.replace(/\D/g, "")

  // Поиск: номер заказа целиком или хвост телефона.
  const search: Prisma.OrderWhereInput = !digits
    ? {}
    : digits.length <= 6
      ? { OR: [{ number: Number(digits) }, { phone: { endsWith: digits } }] }
      : { phone: { contains: digits } }

  // shortcut: последние 100 заказов без пагинации; при большом потоке добавить постраничный вывод.
  const orders = await db.order.findMany({
    where: { ...tab.where, ...search },
    orderBy: { createdAt: tab.key === "active" ? "asc" : "desc" },
    take: LIMIT,
    select: {
      id: true,
      number: true,
      createdAt: true,
      customerName: true,
      phone: true,
      type: true,
      street: true,
      total: true,
      paymentMethod: true,
      paymentStatus: true,
      status: true,
    },
  })

  return (
    <>
      <AutoRefresh seconds={20} />
      <AdminHeader
        title="Заказы"
        description={tab.key === "active" ? "Сначала самые старые: их пора отдавать. Список обновляется сам." : undefined}
      />

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Фильтр заказов" className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={{ pathname: "/admin/orders", query: { tab: t.key, ...(q && { q }) } }}
              aria-current={t.key === tab.key ? "page" : undefined}
              className={cn(buttonVariants({ variant: t.key === tab.key ? "default" : "secondary", size: "sm" }))}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="ml-auto w-full sm:w-72" action="/admin/orders">
          <input type="hidden" name="tab" value={tab.key} />
          <Input type="search" name="q" defaultValue={q} placeholder="№ заказа или телефон…" aria-label="Поиск заказа" />
        </form>
      </div>

      <Card className="py-0">
        {orders.length === 0 ? (
          <p className="p-6 text-muted-foreground">Заказов нет.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Заказ</TableHead>
                <TableHead>Клиент</TableHead>
                <TableHead>Получение</TableHead>
                <TableHead>Оплата</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
                <TableHead className="pr-6">Статус</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id} className="relative">
                  <TableCell className="pl-6">
                    {/* Ссылка растянута на всю строку: по строке удобно попадать на планшете. */}
                    <Link href={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0">
                      №{o.number}
                    </Link>
                    <div className="text-xs text-muted-foreground">{dateTime(o.createdAt)}</div>
                  </TableCell>
                  <TableCell>
                    <div>{o.customerName}</div>
                    <div className="text-xs text-muted-foreground">{formatPhone(o.phone)}</div>
                  </TableCell>
                  <TableCell className="max-w-56">
                    {o.type === "PICKUP" ? <Badge variant="secondary">Самовывоз</Badge> : <span className="line-clamp-2 whitespace-normal">{o.street}</span>}
                  </TableCell>
                  <TableCell>
                    {PAYMENT_LABEL[o.paymentMethod]}
                    {o.paymentStatus === "PENDING" && <div className="text-xs text-destructive">ждёт оплаты</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(o.total)}</TableCell>
                  <TableCell className="pr-6">
                    <StatusBadge status={o.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {orders.length === LIMIT && <p className="text-sm text-muted-foreground">Показаны {LIMIT} заказов. Уточните поиск.</p>}
    </>
  )
}
