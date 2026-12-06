"use client"

import { ArrowLeftIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState, useTransition } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { useRouter } from "@/i18n/navigation"
import { formatPhone } from "@/lib/phone"
import { uzPhone } from "@/lib/validators/checkout"
import { requestOtpAction, verifyOtpAction } from "@/server/actions/auth"

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth")
  const te = useTranslations("checkout.errors")
  const router = useRouter()
  const [phone, setPhone] = useState("+998 ")
  const [phoneError, setPhoneError] = useState(false)
  const [step, setStep] = useState<"phone" | "code">("phone")
  const [code, setCode] = useState("")
  const [codeError, setCodeError] = useState<string | null>(null)
  const [left, setLeft] = useState(0)
  const [demoCode, setDemoCode] = useState<string | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    if (left <= 0) return
    const id = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [left])

  const sendCode = () => {
    const parsed = uzPhone.safeParse(phone)
    setPhoneError(!parsed.success)
    if (!parsed.success) return
    start(async () => {
      const res = await requestOtpAction(parsed.data)
      if (res.ok || res.error === "WAIT") {
        // WAIT: код уже отправлен меньше минуты назад, он ещё действует.
        setPhone(formatPhone(parsed.data))
        setStep("code")
        setCode("")
        setCodeError(null)
        setLeft(res.retryIn)
        if (res.ok) setDemoCode(res.demoCode ?? null)
        return
      }
      if (res.error === "PHONE") setPhoneError(true)
      else toast.error(t(res.error === "LIMIT" ? "errors.limit" : "errors.sms"))
    })
  }

  const verify = (value: string) =>
    start(async () => {
      const res = await verifyOtpAction({ phone, code: value })
      if (res.ok) {
        // Админка живёт вне языковых путей: туда обычным переходом, без префикса локали.
        if (next.startsWith("/admin")) window.location.assign(next)
        else {
          router.replace(next)
          router.refresh()
        }
        return
      }
      setCode("")
      if (res.error === "WRONG" && res.attemptsLeft) setCodeError(t("errors.wrong", { left: res.attemptsLeft }))
      else setCodeError(t(res.error === "TOO_MANY" ? "errors.tooMany" : "errors.expired"))
    })

  if (step === "phone")
    return (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          sendCode()
        }}
      >
        <FieldGroup>
          <Field data-invalid={phoneError || undefined}>
            <FieldLabel htmlFor="login-phone">{t("phone")}</FieldLabel>
            <Input
              id="login-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              autoFocus
              value={phone}
              aria-invalid={phoneError}
              onChange={(e) => setPhone(e.target.value)}
            />
            <FieldError errors={phoneError ? [{ message: te("phone") }] : undefined} />
          </Field>
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            {t("sendCode")}
          </Button>
        </FieldGroup>
      </form>
    )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (code.length === 6) verify(code)
      }}
    >
      <FieldGroup>
        <Field data-invalid={codeError ? true : undefined}>
          <FieldLabel htmlFor="login-code">{t("codeTitle")}</FieldLabel>
          {!demoCode && <FieldDescription>{t("codeSent", { phone })}</FieldDescription>}
          {demoCode && (
            <Alert>
              <AlertDescription>{t.rich("demoCode", { code: demoCode, b: (c) => <b className="tabular-nums">{c}</b> })}</AlertDescription>
            </Alert>
          )}
          <InputOTP
            id="login-code"
            maxLength={6}
            value={code}
            onChange={(v) => {
              setCode(v)
              setCodeError(null)
            }}
            onComplete={verify}
            disabled={pending}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={!!codeError}
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} aria-invalid={!!codeError} />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <FieldError errors={codeError ? [{ message: codeError }] : undefined} />
        </Field>
        <Button type="submit" size="lg" disabled={code.length !== 6 || pending}>
          {pending && <Spinner data-icon="inline-start" />}
          {t("verify")}
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setStep("phone")}>
            <ArrowLeftIcon data-icon="inline-start" />
            {t("changePhone")}
          </Button>
          <Button type="button" variant="link" size="sm" disabled={left > 0 || pending} onClick={sendCode}>
            {left > 0 ? t("resendIn", { seconds: left }) : t("resend")}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
