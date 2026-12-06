"use client"

import { ArrowRightIcon, XIcon } from "lucide-react"
import { useState } from "react"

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
import { Spinner } from "@/components/ui/spinner"
import { useAdminAction } from "@/components/admin/client"
import { canTransition, nextStatus, type OrderStatus, type OrderType } from "@/lib/order-status"
import { changeOrderStatusAction } from "@/server/actions/admin/orders"

/** Кнопка следующего шага и отмена с подтверждением. Пропустить шаг нельзя: так проверяет и сервер. */
export function OrderActions({
  orderId,
  number,
  type,
  status,
  labels,
}: {
  orderId: string
  number: number
  type: OrderType
  status: OrderStatus
  labels: Record<OrderStatus, string>
}) {
  const { pending, run } = useAdminAction()
  const [confirm, setConfirm] = useState(false)
  const next = nextStatus(type, status)
  const canCancel = canTransition(type, status, "CANCELLED")
  if (!next && !canCancel) return null

  return (
    <div className="flex flex-wrap gap-2">
      {next && (
        <Button
          size="lg"
          disabled={pending}
          onClick={() => run(() => changeOrderStatusAction(orderId, next), `Заказ №${number}: ${labels[next]}`)}
        >
          {pending ? <Spinner data-icon="inline-start" /> : <ArrowRightIcon data-icon="inline-start" />}
          {labels[next]}
        </Button>
      )}
      {canCancel && (
        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogTrigger render={<Button size="lg" variant="outline" disabled={pending} />}>
            <XIcon data-icon="inline-start" />
            Отменить заказ
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Отменить заказ №{number}?</AlertDialogTitle>
              <AlertDialogDescription>
                Клиент увидит статус «Отменён». Промокод вернётся клиенту. Отмену нельзя откатить.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Не отменять</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={pending}
                onClick={() =>
                  run(() => changeOrderStatusAction(orderId, "CANCELLED"), `Заказ №${number} отменён`, () => setConfirm(false))
                }
              >
                {pending && <Spinner data-icon="inline-start" />}
                Отменить заказ
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
