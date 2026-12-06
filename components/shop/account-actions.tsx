"use client"

import { LogOutIcon, RotateCcwIcon, StarIcon, Trash2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useRouter } from "@/i18n/navigation"
import { deleteAddressAction, reorderAction, setDefaultAddressAction, updateNameAction } from "@/server/actions/account"
import { logoutAction } from "@/server/actions/auth"
import { useCart } from "@/stores/cart"

export function NameForm({ name }: { name: string }) {
  const t = useTranslations()
  const [value, setValue] = useState(name)
  const [pending, start] = useTransition()
  const valid = value.trim().length >= 2 && value.trim() !== name
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const res = await updateNameAction(value)
          if (res.ok) toast.success(t("account.saved"))
          else toast.error(t("common.error"))
        })
      }}
    >
      <Field className="flex-1">
        <FieldLabel htmlFor="account-name">{t("account.name")}</FieldLabel>
        <Input id="account-name" autoComplete="name" maxLength={60} value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Button type="submit" variant="secondary" disabled={!valid || pending}>
        {pending && <Spinner data-icon="inline-start" />}
        {t("common.save")}
      </Button>
    </form>
  )
}

export function LogoutButton() {
  const t = useTranslations("account")
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await logoutAction()
          router.replace("/")
          router.refresh()
        })
      }
    >
      {pending ? <Spinner data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}
      {t("logout")}
    </Button>
  )
}

export function AddressActions({ id, isDefault }: { id: string; isDefault: boolean }) {
  const t = useTranslations()
  const [pending, start] = useTransition()
  const run = (action: (id: string) => Promise<{ ok: boolean }>) =>
    start(async () => {
      if (!(await action(id)).ok) toast.error(t("common.error"))
    })
  return (
    <div className="flex shrink-0 gap-1">
      {!isDefault && (
        <Button variant="ghost" size="icon" aria-label={t("account.makeDefault")} disabled={pending} onClick={() => run(setDefaultAddressAction)}>
          <StarIcon />
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label={t("account.deleteAddress")} disabled={pending} onClick={() => run(deleteAddressAction)}>
        <Trash2Icon />
      </Button>
    </div>
  )
}

/** Кладёт позиции прошлого заказа в корзину по текущим ценам. */
export function ReorderButton({ orderId }: { orderId: string }) {
  const t = useTranslations()
  const router = useRouter()
  const add = useCart((s) => s.add)
  const [pending, start] = useTransition()
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await reorderAction(orderId)
          if (!res) return void toast.error(t("common.error"))
          if (res.lines.length === 0) return void toast.error(t("account.reorderEmpty"))
          res.lines.forEach(add)
          if (res.skipped) toast.warning(t("account.reorderSkipped", { count: res.skipped }))
          else toast.success(t("account.reorderAdded"))
          router.push("/cart")
        })
      }
    >
      {pending ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" />}
      {t("account.repeat")}
    </Button>
  )
}
