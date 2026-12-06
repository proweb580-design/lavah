"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { FormProvider, useForm, type FieldValues, type Resolver } from "react-hook-form"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { useAdminAction } from "@/components/admin/client"
import { categorySchema, optionSchema, promoSchema, zoneSchema } from "@/lib/validators/admin"
import type { ActionResult } from "@/server/admin"

// Схема выбирается по имени: функции и zod-схемы нельзя передать из серверного компонента.
const SCHEMAS = { category: categorySchema, option: optionSchema, promo: promoSchema, zone: zoneSchema }

/**
 * Диалог с формой. Поля приходят детьми (TextField, NumberField…) и работают через FormProvider,
 * сохранение — через переданное действие сервера с уже привязанным id.
 */
export function FormDialog({
  title,
  trigger,
  schema,
  defaults,
  action,
  success,
  children,
}: {
  title: string
  trigger: React.ReactElement
  schema: keyof typeof SCHEMAS
  defaults: FieldValues
  action: (input: unknown) => Promise<ActionResult>
  success: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const form = useForm<FieldValues>({
    // Схем несколько с разными типами; поля формы типизированы по именам в детях.
    resolver: zodResolver(SCHEMAS[schema] as typeof categorySchema) as unknown as Resolver<FieldValues>,
    defaultValues: defaults,
  })
  const { pending, run } = useAdminAction()

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v) form.reset(defaults)
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <FormProvider {...form}>
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((values) => run(() => action(values), success, () => setOpen(false)))}
          >
            {children}
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  )
}

/** Удаление с подтверждением. */
export function DeleteButton({
  title,
  description,
  action,
  success,
  label = "Удалить",
}: {
  title: string
  description: string
  action: () => Promise<ActionResult>
  success: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const { pending, run } = useAdminAction()
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={label} />}>
        <Trash2Icon />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={() => run(action, success, () => setOpen(false))}>
            {pending && <Spinner data-icon="inline-start" />}
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
