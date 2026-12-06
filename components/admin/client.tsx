"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"

import { Switch } from "@/components/ui/switch"
import type { ActionResult } from "@/server/admin"

/** Браузер спросит подтверждение при закрытии или перезагрузке вкладки с несохранёнными правками. */
export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])
}

/** Перечитывает серверные данные страницы, пока вкладка открыта: новые заказы видны без F5. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter()
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh()
    }, seconds * 1000)
    return () => clearInterval(id)
  }, [router, seconds])
  return null
}

/** Переключатель, который сразу сохраняет значение через действие сервера. */
export function ActionSwitch({
  checked,
  action,
  label,
}: {
  checked: boolean
  action: (value: boolean) => Promise<ActionResult>
  label: string
}) {
  const [value, setValue] = useState(checked)
  const [pending, start] = useTransition()
  return (
    <Switch
      checked={value}
      disabled={pending}
      aria-label={label}
      onCheckedChange={(next) => {
        setValue(next)
        start(async () => {
          const res = await action(next)
          if (!res.ok) {
            setValue(!next)
            toast.error(res.error)
          }
        })
      }}
    />
  )
}

/** Общая обработка результата действия в формах админки. */
export function useAdminAction() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const run = (
    fn: () => Promise<ActionResult>,
    success: string,
    after?: () => void
  ) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return void toast.error(res.error)
      toast.success(success)
      after?.()
      router.refresh()
    })
  return { pending, run }
}
