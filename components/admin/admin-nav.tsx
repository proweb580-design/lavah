"use client"

import {
  ChartColumnIcon,
  FolderIcon,
  ListPlusIcon,
  ReceiptTextIcon,
  SettingsIcon,
  TicketPercentIcon,
  UsersIcon,
  UtensilsIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/admin", label: "Сводка", icon: ChartColumnIcon },
  { href: "/admin/orders", label: "Заказы", icon: ReceiptTextIcon },
  { href: "/admin/products", label: "Товары", icon: UtensilsIcon },
  { href: "/admin/categories", label: "Категории", icon: FolderIcon },
  { href: "/admin/options", label: "Допы", icon: ListPlusIcon },
  { href: "/admin/promocodes", label: "Промокоды", icon: TicketPercentIcon },
  { href: "/admin/customers", label: "Клиенты", icon: UsersIcon },
  { href: "/admin/settings", label: "Настройки", icon: SettingsIcon },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Разделы админки" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-sm px-4 text-sm font-medium whitespace-nowrap transition-colors hover:bg-secondary",
                  active && "bg-foreground text-background hover:bg-foreground"
                )}
              >
                <Icon aria-hidden className="size-4.5" />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
