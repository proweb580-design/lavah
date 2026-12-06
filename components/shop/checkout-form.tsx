"use client"

import Image from "next/image"
import dynamic from "next/dynamic"
import { zodResolver } from "@hookform/resolvers/zod"
import { BanknoteIcon, BikeIcon, ClockIcon, MapPinIcon, CreditCardIcon, SmartphoneIcon, StoreIcon, type LucideIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ButtonLink } from "@/components/shop/button-link"
import { Price } from "@/components/shop/price"
import { useCartQuote } from "@/components/shop/use-cart-quote"
import { useHydrated } from "@/hooks/use-hydrated"
import { useRouter } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import { formatMoneyText } from "@/lib/money"
import { checkoutSchema, type CheckoutInput } from "@/lib/validators/checkout"
import { createOrderAction } from "@/server/actions/orders"
import type { SavedAddress } from "@/server/services/account"
import type { CartQuote } from "@/server/services/cart"
import { cartSubtotal, useCart } from "@/stores/cart"

// Leaflet работает только в браузере.
const LocationPicker = dynamic(() => import("@/components/shop/location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <Skeleton className="h-64 rounded-lg sm:h-72" />,
})

const KEY_STORAGE = "lavah-checkout-key"

const addressFields = (a?: SavedAddress) => ({
  street: a?.street ?? "",
  entrance: a?.entrance ?? "",
  floor: a?.floor ?? "",
  apartment: a?.apartment ?? "",
  intercom: a?.intercom ?? "",
  lat: a?.lat ?? null,
  lng: a?.lng ?? null,
})

/** Ключ идемпотентности живёт до успешного заказа: повторная отправка не создаст дубль. */
function idempotencyKey() {
  let key = sessionStorage.getItem(KEY_STORAGE)
  if (!key) {
    key = crypto.randomUUID()
    sessionStorage.setItem(KEY_STORAGE, key)
  }
  return key
}

export function CheckoutForm({
  payments,
  pickupAddress,
  pickupEnabled,
  restaurant,
  maxRadiusKm,
  profile,
}: {
  payments: { PAYME: boolean; CLICK: boolean }
  pickupAddress: string
  pickupEnabled: boolean
  restaurant: { lat: number; lng: number }
  maxRadiusKm: number
  /** Вошедший клиент: имя и телефон подставляются, основной адрес выбран заранее. */
  profile: { name: string; phone: string; addresses: SavedAddress[] } | null
}) {
  const t = useTranslations("checkout")
  const tc = useTranslations("cart")
  const tcommon = useTranslations("common")
  const to = useTranslations("order")
  const locale = useLocale() as Locale
  const router = useRouter()
  const hydrated = useHydrated()
  const lines = useCart((s) => s.lines)
  const promoCode = useCart((s) => s.promoCode)
  const clearCart = useCart((s) => s.clear)

  const form = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: profile?.name ?? "",
      phone: profile?.phone ?? "+998 ",
      type: "DELIVERY",
      ...addressFields(profile?.addresses[0]),
      comment: "",
      paymentMethod: "CASH",
    },
  })
  const [type, lat, lng, street, apartment] = useWatch({
    control: form.control,
    name: ["type", "lat", "lng", "street", "apartment"],
  })
  const addresses = profile?.addresses ?? []
  const pickedAddress = addresses.find((a) => a.lat === lat && a.lng === lng && a.street === street && a.apartment === apartment)
  const { quote, pending } = useCartQuote({ type, lat, lng })
  const errors = form.formState.errors
  const err = (key?: string) => (key ? [{ message: t(`errors.${key}` as "errors.name") }] : undefined)

  // После заказа корзина уже пуста, но идёт переход на страницу заказа: не мелькаем «Корзина пуста».
  if (!hydrated || (lines.length === 0 && form.formState.isSubmitSuccessful))
    return <Skeleton className="h-[600px] rounded-xl" />
  if (lines.length === 0)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{tc("emptyTitle")}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <ButtonLink href="/menu">{tcommon("toMenu")}</ButtonLink>
        </EmptyContent>
      </Empty>
    )

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await createOrderAction({
      ...values,
      lines: lines.map(({ productId, sizeId, optionIds, quantity }) => ({ productId, sizeId, optionIds, quantity })),
      promoCode,
      idempotencyKey: idempotencyKey(),
      locale,
    })
    if (res.ok) {
      sessionStorage.removeItem(KEY_STORAGE)
      clearCart()
      if (res.payUrl) {
        toast.success(t("toPayment", { number: res.number }))
        // Страница провайдера на другом домене: обычный переход. Вернётся клиент на страницу заказа.
        window.location.assign(res.payUrl)
        return
      }
      toast.success(t("success", { number: res.number }))
      router.replace(`/orders/${res.trackingToken}`)
      return
    }
    const known = ["UNAVAILABLE", "NOT_ACCEPTING", "CLOSED", "PICKUP_DISABLED", "OUT_OF_ZONE", "MIN_ORDER", "PROMO", "PAYMENT_UNAVAILABLE", "RATE_LIMIT", "INVALID"]
    const code = known.includes(res.error) ? res.error : "UNKNOWN"
    toast.error(
      t(`submitErrors.${code}` as "submitErrors.UNKNOWN", {
        amount: res.minOrder != null ? formatMoneyText(res.minOrder, locale) : "",
      })
    )
  })

  const paymentOptions: { value: CheckoutInput["paymentMethod"]; label: string; icon: LucideIcon; enabled: boolean }[] = [
    { value: "CASH", label: t("cash"), icon: BanknoteIcon, enabled: true },
    { value: "CARD_ON_DELIVERY", label: t("card"), icon: CreditCardIcon, enabled: true },
    { value: "PAYME", label: t("payme"), icon: SmartphoneIcon, enabled: payments.PAYME },
    { value: "CLICK", label: t("click"), icon: SmartphoneIcon, enabled: payments.CLICK },
  ]

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-10">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="type-title">{t("contact")}</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.name || undefined}>
                <FieldLabel htmlFor="name">{t("name")}</FieldLabel>
                <Input id="name" autoComplete="given-name" aria-invalid={!!errors.name} {...form.register("name")} />
                <FieldError errors={err(errors.name?.message)} />
              </Field>
              <Field data-invalid={!!errors.phone || undefined}>
                <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={!!errors.phone}
                  {...form.register("phone")}
                />
                <FieldError errors={err(errors.phone?.message)} />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">{t("receive")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {pickupEnabled && (
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <ToggleGroup
                    value={[field.value]}
                    onValueChange={(v) => v[0] && field.onChange(v[0])}
                    variant="outline"
                    className="grid w-full grid-cols-2"
                    aria-label={t("receive")}
                  >
                    <ToggleGroupItem value="DELIVERY">
                      <BikeIcon data-icon="inline-start" />
                      {t("delivery")}
                    </ToggleGroupItem>
                    <ToggleGroupItem value="PICKUP">
                      <StoreIcon data-icon="inline-start" />
                      {t("pickup")}
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
              />
            )}

            {type === "DELIVERY" ? (
              <FieldSet>
                <FieldLegend variant="label">{t("address")}</FieldLegend>
                {addresses.length > 0 && (
                  <ToggleGroup
                    value={pickedAddress ? [pickedAddress.id] : []}
                    onValueChange={(v) => {
                      const a = addresses.find((x) => x.id === v[0])
                      if (!a) return
                      for (const [k, val] of Object.entries(addressFields(a)))
                        form.setValue(k as keyof ReturnType<typeof addressFields>, val, { shouldValidate: form.formState.isSubmitted })
                    }}
                    variant="outline"
                    className="flex w-full flex-wrap justify-start"
                    aria-label={t("savedAddresses")}
                  >
                    {addresses.map((a) => (
                      <ToggleGroupItem key={a.id} value={a.id} className="max-w-full">
                        <MapPinIcon data-icon="inline-start" />
                        <span className="truncate">{[a.street, a.apartment && to("apartment", { value: a.apartment })].filter(Boolean).join(", ")}</span>
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                )}
                <Field data-invalid={!!errors.lat || undefined}>
                  <LocationPicker
                    value={lat != null && lng != null ? { lat, lng } : null}
                    center={restaurant}
                    radiusKm={maxRadiusKm}
                    onChange={(p, address) => {
                      form.setValue("lat", p.lat, { shouldValidate: form.formState.isSubmitted })
                      form.setValue("lng", p.lng)
                      if (address && !form.getValues("street").trim())
                        form.setValue("street", address, { shouldValidate: form.formState.isSubmitted })
                    }}
                  />
                  <FieldError errors={err(errors.lat?.message)} />
                </Field>
                {quote?.checkout?.outOfZone && (
                  <Alert variant="destructive">
                    <AlertDescription>{t("outOfZone")}</AlertDescription>
                  </Alert>
                )}
                <FieldGroup className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field data-invalid={!!errors.street || undefined} className="col-span-2 sm:col-span-4">
                    <FieldLabel htmlFor="street">{t("street")}</FieldLabel>
                    <Input id="street" autoComplete="street-address" aria-invalid={!!errors.street} {...form.register("street")} />
                    <FieldError errors={err(errors.street?.message)} />
                  </Field>
                  {(["entrance", "floor", "apartment", "intercom"] as const).map((name) => (
                    <Field key={name} data-invalid={!!errors[name] || undefined}>
                      <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
                      <Input id={name} inputMode={name === "intercom" ? "text" : "numeric"} {...form.register(name)} />
                      <FieldError errors={err(errors[name]?.message)} />
                    </Field>
                  ))}
                </FieldGroup>
              </FieldSet>
            ) : (
              <p className="rounded-lg bg-secondary p-4 text-sm">
                {t("pickupFrom")} <strong>{pickupAddress}</strong>
              </p>
            )}

            <Field>
              <FieldLabel htmlFor="comment">{t("comment")}</FieldLabel>
              <Textarea id="comment" placeholder={t("commentPlaceholder")} rows={3} {...form.register("comment")} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="type-title">{t("payment")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Controller
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <RadioGroup value={field.value} onValueChange={field.onChange} aria-label={t("payment")}>
                  {paymentOptions.map(({ value, label, icon: Icon, enabled }) => (
                    <FieldLabel key={value} htmlFor={`pay-${value}`}>
                      <Field orientation="horizontal" data-disabled={!enabled || undefined}>
                        <Icon className="size-5 text-muted-foreground" aria-hidden />
                        <FieldContent>
                          <FieldTitle>{label}</FieldTitle>
                          {!enabled && <FieldDescription>{t("onlineSoon")}</FieldDescription>}
                        </FieldContent>
                        <RadioGroupItem id={`pay-${value}`} value={value} disabled={!enabled} />
                      </Field>
                    </FieldLabel>
                  ))}
                </RadioGroup>
              )}
            />
          </CardContent>
        </Card>
      </div>

      <OrderSummary quote={quote} pending={pending} submitting={form.formState.isSubmitting} />
    </form>
  )
}

function OrderSummary({
  quote,
  pending,
  submitting,
}: {
  quote: CartQuote | null
  pending: boolean
  submitting: boolean
}) {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const lines = useCart((s) => s.lines)
  const money = (v: number) => formatMoneyText(v, locale)
  const checkout = quote?.checkout
  const subtotal = quote?.subtotal ?? cartSubtotal(lines)

  // Причина, по которой заказ сейчас нельзя отправить (кроме ошибок в полях формы).
  let blocker: string | null = null
  if (quote) {
    if (!quote.acceptingOrders) blocker = t("cart.closed")
    else if (!quote.isOpen) blocker = t("checkout.closedNow", { from: quote.hours.opensAt, to: quote.hours.closesAt })
    else if (quote.hasUnavailable) blocker = t("cart.unavailableHint")
    else if (checkout?.outOfZone) blocker = t("checkout.outOfZone")
    else if (checkout && quote.subtotal < checkout.minOrder)
      blocker = t("cart.minOrder", { amount: money(checkout.minOrder), left: money(checkout.minOrder - quote.subtotal) })
  }

  return (
    <Card className="lg:sticky lg:top-28">
      <CardHeader>
        <CardTitle className="type-title">{t("checkout.summary")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex max-h-72 flex-col gap-3 overflow-y-auto">
          {lines.map((line) => (
            <li key={line.key} className="flex items-center gap-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
                <Image src={line.image} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">{l(line.name, locale)}</span>
                <span className="text-xs text-muted-foreground">× {line.quantity}</span>
              </span>
              <Price value={line.unitPrice * line.quantity} className="font-sans text-sm font-semibold" />
            </li>
          ))}
        </ul>
        <Separator />
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("cart.subtotal")}</dt>
            <dd>
              <Price value={subtotal} className="font-sans text-sm font-semibold" />
            </dd>
          </div>
          {!!quote?.discount && (
            <div className="flex justify-between text-leaf">
              <dt>{t("cart.discount")}</dt>
              <dd className="font-semibold">−{money(quote.discount)}</dd>
            </div>
          )}
          {checkout?.type === "DELIVERY" && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("cart.delivery")}</dt>
              <dd className="text-right">
                {!checkout.hasLocation ? (
                  <span className="text-muted-foreground">{t("checkout.pickLocation")}</span>
                ) : checkout.outOfZone ? (
                  "—"
                ) : checkout.fee === 0 ? (
                  t("cart.deliveryFree")
                ) : (
                  money(checkout.fee)
                )}
              </dd>
            </div>
          )}
        </dl>
        {checkout?.etaMinutes != null && !checkout.outOfZone && (
          <p className="flex items-center gap-2 rounded-lg bg-secondary p-3 text-sm">
            <ClockIcon className="size-4 text-primary" aria-hidden />
            {t("checkout.etaMinutes", { minutes: checkout.etaMinutes })}
          </p>
        )}
        <Separator />
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{t("cart.total")}</span>
          <span className="flex items-center gap-2">
            {pending && <Spinner className="text-muted-foreground" />}
            <Price value={checkout?.total ?? subtotal} className="text-2xl" />
          </span>
        </div>
        {blocker && <p className="text-sm text-destructive">{blocker}</p>}
      </CardContent>
      <CardFooter>
        <Button type="submit" size="lg" className="w-full" disabled={!quote || submitting || !!blocker}>
          {submitting && <Spinner data-icon="inline-start" />}
          {t("checkout.submit")}
        </Button>
      </CardFooter>
    </Card>
  )
}
