import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RoleSelect } from "@/components/admin/role-select"
import { AdminHeader, dateTime, money } from "@/components/admin/ui"
import { formatPhone } from "@/lib/phone"
import { adminPage } from "@/server/admin"
import { db } from "@/server/db"

export const metadata = { title: "Клиенты" }

const LIMIT = 100

export default async function AdminCustomers({ searchParams }: PageProps<"/admin/customers">) {
  const admin = await adminPage("/admin/customers")
  const sp = await searchParams
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const digits = q.replace(/\D/g, "")

  // shortcut: последние 100 клиентов без пагинации.
  const users = await db.user.findMany({
    where: digits ? { phone: { contains: digits } } : q ? { name: { contains: q, mode: "insensitive" } } : {},
    orderBy: { createdAt: "desc" },
    take: LIMIT,
    select: { id: true, phone: true, name: true, role: true, createdAt: true },
  })
  // Заказы считаем по номеру: в них есть и гостевые заказы до регистрации.
  const stats = await db.order.groupBy({
    by: ["phone"],
    where: { phone: { in: users.map((u) => u.phone) }, status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { total: true },
    _max: { createdAt: true },
  })
  const byPhone = new Map(stats.map((s) => [s.phone, s]))

  return (
    <>
      <AdminHeader title="Клиенты" description="Все, кто входил по номеру телефона. Заказы без отменённых.">
        <form action="/admin/customers" className="w-full sm:w-64">
          <Input type="search" name="q" defaultValue={q} placeholder="Телефон или имя…" aria-label="Поиск клиента" />
        </form>
      </AdminHeader>

      <Card className="py-0">
        {users.length === 0 ? (
          <p className="p-6 text-muted-foreground">Никого не нашли.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Клиент</TableHead>
                <TableHead className="text-right">Заказов</TableHead>
                <TableHead className="text-right">Сумма</TableHead>
                <TableHead>Последний заказ</TableHead>
                <TableHead>С нами с</TableHead>
                <TableHead className="pr-6">Роль</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const s = byPhone.get(u.phone)
                return (
                  <TableRow key={u.id}>
                    <TableCell className="pl-6">
                      <div className="font-medium">{u.name ?? "Без имени"}</div>
                      <a href={`tel:${u.phone}`} className="text-xs text-muted-foreground hover:underline">
                        {formatPhone(u.phone)}
                      </a>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s?._count._all ?? 0}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(s?._sum.total ?? 0)}</TableCell>
                    <TableCell className="text-sm">{s?._max.createdAt ? dateTime(s._max.createdAt) : "—"}</TableCell>
                    <TableCell className="text-sm">{dateTime(u.createdAt)}</TableCell>
                    <TableCell className="pr-6">
                      <RoleSelect userId={u.id} role={u.role} disabled={u.id === admin.id} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
