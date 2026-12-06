"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { setUserRoleAction } from "@/server/actions/admin/orders"

const ROLES = { CUSTOMER: "Клиент", ADMIN: "Администратор", COURIER: "Курьер" }
type Role = keyof typeof ROLES

/** Смена роли сохраняется сразу; свою роль поменять нельзя (проверяет и сервер). */
export function RoleSelect({ userId, role, disabled }: { userId: string; role: Role; disabled: boolean }) {
  const [value, setValue] = useState(role)
  const [pending, start] = useTransition()
  return (
    <Select
      items={ROLES}
      value={value}
      disabled={disabled || pending}
      onValueChange={(next) => {
        if (!next) return
        const prev = value
        setValue(next as Role)
        start(async () => {
          const res = await setUserRoleAction(userId, next)
          if (!res.ok) {
            setValue(prev)
            toast.error(res.error)
          } else toast.success(`Роль: ${ROLES[next as Role]}`)
        })
      }}
    >
      <SelectTrigger size="sm" aria-label="Роль" className="min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {Object.entries(ROLES).map(([v, label]) => (
            <SelectItem key={v} value={v}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
