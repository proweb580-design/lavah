"use client"

import Image from "next/image"
import {
  ArrowRightIcon,
  BikeIcon,
  PencilIcon,
  ShoppingBagIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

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
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Price } from "@/components/shop/price"
import { ProductConfigurator } from "@/components/shop/product-configurator"
import { QuantityStepper } from "@/components/shop/quantity-stepper"
import { useCartQuote } from "@/components/shop/use-cart-quote"
import { useHydrated } from "@/hooks/use-hydrated"
import { Link } from "@/i18n/navigation"
import { ButtonLink } from "@/components/shop/button-link"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { formatMoneyText } from "@/lib/money"
import type { CartQuote } from "@/server/services/cart"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"
import { cartCount, cartSubtotal, useCart, type CartLine } from "@/stores/cart"

export function CartView({ products }: { products: Product[] }) {
  const t = useTranslations("cart")
  const tc = useTranslations("common")
  const th = useTranslations("home")
  const hydrated = useHydrated()
  const lines = useCart((s) => s.lines)
  const clear = useCart((s) => s.clear)
  const [editing, setEditing] = useState<CartLine | null>(null)
  const { quote, pending } = useCartQuote()
  const editingProduct = editing
    ? products.find((p) => p.id === editing.productId)
    : undefined

  if (!hydrated) return <CartSkeleton />

  if (lines.length === 0)
    return (
      <Empty className="border py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShoppingBagIcon />
          </EmptyMedia>
          <EmptyTitle className="type-display-md">{t("emptyTitle")}</EmptyTitle>
          <EmptyDescription>{t("emptyText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center">
          <ButtonLink href="/menu" size="lg">
            {tc("toMenu")}
          </ButtonLink>
          <ButtonLink href="/menu/combo" size="lg" variant="secondary">
            {th("heroSecondary")}
          </ButtonLink>
        </EmptyContent>
      </Empty>
    )

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            {t("count", { count: cartCount(lines) })}
          </p>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" size="sm" />}>
              <Trash2Icon data-icon="inline-start" />
              {t("clear")}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("clearConfirmTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("clearConfirmText")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{tc("cancel")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={clear}>
                  {t("clear")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <ul className="flex flex-col gap-3">
          {lines.map((line, i) => (
            <CartLineRow
              key={line.key}
              line={line}
              unavailable={quote?.lines[i]?.status === "unavailable"}
              editable={
                !!products.find(
                  (p) =>
                    p.id === line.productId &&
                    (p.sizes.length > 1 || p.optionGroups.length > 0)
                )
              }
              onEdit={() => setEditing(line)}
            />
          ))}
        </ul>
        {quote?.hasUnavailable && (
          <Alert variant="destructive">
            <AlertDescription>{t("unavailableHint")}</AlertDescription>
          </Alert>
        )}
      </div>

      <CartSummary quote={quote} pending={pending} />

      <Dialog
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("editTitle")}</DialogTitle>
          </DialogHeader>
          {editing && editingProduct && (
            <ProductConfigurator
              product={editingProduct}
              edit={editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CartLineRow({
  line,
  editable,
  unavailable,
  onEdit,
}: {
  line: CartLine
  editable: boolean
  unavailable: boolean
  onEdit: () => void
}) {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const setQuantity = useCart((s) => s.setQuantity)
  const remove = useCart((s) => s.remove)
  const restore = useCart((s) => s.restore)
  const name = l(line.name, locale)
  const details = [
    line.sizeName && l(line.sizeName, locale),
    ...line.optionNames.map((o) => `+ ${l(o, locale)}`),
  ].filter(Boolean)

  return (
    <li
      className={cn(
        "flex gap-3 rounded-xl bg-card p-3 ring-1 ring-border sm:gap-4 sm:p-4",
        unavailable && "ring-destructive/40"
      )}
    >
      <Link
        href={`/product/${line.slug}`}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-secondary sm:size-24"
      >
        <Image
          src={line.image}
          alt={name}
          fill
          sizes="96px"
          className="object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/product/${line.slug}`}
              className="line-clamp-1 type-title text-base hover:text-primary"
            >
              {name}
            </Link>
            {details.length > 0 && (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {details.join(", ")}
              </p>
            )}
            {unavailable && (
              <Badge variant="destructive" className="mt-1">
                {t("cart.unavailable")}
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${t("common.remove")}: ${name}`}
            onClick={() => {
              const index = useCart
                .getState()
                .lines.findIndex((x) => x.key === line.key)
              remove(line.key)
              toast(t("cart.removed", { name }), {
                duration: 6000,
                action: {
                  label: t("common.undo"),
                  onClick: () => restore(line, index),
                },
              })
            }}
          >
            <XIcon />
          </Button>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <QuantityStepper
              size="sm"
              value={line.quantity}
              onChange={(q) => setQuantity(line.key, q)}
            />
            {editable && (
              <Button variant="ghost" size="sm" onClick={onEdit}>
                <PencilIcon data-icon="inline-start" />
                {t("cart.edit")}
              </Button>
            )}
          </div>
          <Price
            value={line.unitPrice * line.quantity}
            className={cn(unavailable && "text-muted-foreground line-through")}
          />
        </div>
      </div>
    </li>
  )
}

function CartSummary({
  quote,
  pending,
}: {
  quote: CartQuote | null
  pending: boolean
}) {
  const t = useTranslations("cart")
  const locale = useLocale() as Locale
  const lines = useCart((s) => s.lines)
  const money = (v: number) => formatMoneyText(v, locale)

  const subtotal = quote?.subtotal ?? cartSubtotal(lines)
  const total = quote?.total ?? subtotal
  const belowMin = quote ? quote.subtotal < quote.minOrder : false
  const blocked =
    !quote || belowMin || quote.hasUnavailable || !quote.acceptingOrders

  return (
    <Card className="lg:sticky lg:top-28">
      <CardHeader>
        <CardTitle className="type-display-md">{t("total")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="flex flex-col gap-2 text-sm" aria-busy={pending}>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("subtotal")}</dt>
            <dd data-testid="cart-subtotal">
              <Price
                value={subtotal}
                className="font-sans text-sm font-semibold"
              />
            </dd>
          </div>
          {!!quote?.discount && (
            <div className="flex justify-between text-leaf">
              <dt>{t("discount")}</dt>
              <dd className="font-semibold">−{money(quote.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("delivery")}</dt>
            <dd className="text-muted-foreground">
              {!quote ? (
                <Skeleton className="h-4 w-20" />
              ) : quote.delivery.feeFrom === 0 ? (
                t("deliveryFree")
              ) : (
                t("deliveryFrom", { amount: money(quote.delivery.feeFrom) })
              )}
            </dd>
          </div>
        </dl>
        {quote?.delivery.freeDeliveryFrom != null && (
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-sm">
              <BikeIcon className="size-4 text-primary" aria-hidden />
              {quote.delivery.leftToFree
                ? t("freeLeft", { amount: money(quote.delivery.leftToFree) })
                : t("freeReached")}
            </p>
            <Progress
              value={Math.min(
                100,
                Math.round(
                  (quote.total / quote.delivery.freeDeliveryFrom) * 100
                )
              )}
              aria-label={t("delivery")}
              className="[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-card"
            />
          </div>
        )}
        <Separator />
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{t("total")}</span>
          <span className="flex items-center gap-2">
            {pending && <Spinner className="text-muted-foreground" />}
            <Price value={total} className="text-2xl" />
          </span>
        </div>
        {quote && belowMin && (
          <Alert>
            <AlertDescription>
              {t("minOrder", {
                amount: money(quote.minOrder),
                left: money(quote.minOrder - quote.subtotal),
              })}
            </AlertDescription>
          </Alert>
        )}
        {quote && !quote.acceptingOrders && (
          <Alert variant="destructive">
            <AlertDescription>{t("closed")}</AlertDescription>
          </Alert>
        )}
        <p className="text-xs text-muted-foreground">{t("totalNote")}</p>
      </CardContent>
      <CardFooter>
        {blocked ? (
          <Button size="lg" className="w-full" disabled>
            {t("checkout")}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ) : (
          <ButtonLink href="/checkout" size="lg" className="w-full">
            {t("checkout")}
            <ArrowRightIcon data-icon="inline-end" />
          </ButtonLink>
        )}
      </CardFooter>
    </Card>
  )
}

function CartSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  )
}
