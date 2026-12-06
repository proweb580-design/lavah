"use client"

import { UploadIcon } from "lucide-react"
import Image from "next/image"
import { useRef, useTransition } from "react"
import { Controller, get, useFormContext } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { uploadImageAction } from "@/server/actions/admin/catalog"

// Поля работают внутри <FormProvider>: имя поля — путь в форме ("name.ru", "sizes.0.price").

function useFieldError(name: string) {
  const { formState } = useFormContext()
  const error: { message?: string; root?: { message?: string } } | undefined = get(formState.errors, name)
  // У объектов и массивов сообщение лежит в root или message.
  const message: string | undefined = error?.message ?? error?.root?.message
  return message
}

export function TextField({
  name,
  label,
  description,
  multiline,
  ...props
}: { name: string; label: string; description?: string; multiline?: boolean } & React.ComponentProps<"input">) {
  const { register } = useFormContext()
  const error = useFieldError(name)
  return (
    <Field data-invalid={!!error || undefined}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {multiline ? (
        <Textarea id={name} aria-invalid={!!error} rows={3} {...register(name)} />
      ) : (
        <Input id={name} aria-invalid={!!error} {...props} {...register(name)} />
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  )
}

/** Текст на трёх языках. RU обязателен, пустые UZ и EN на сайте заменяются русским. */
export function LocalizedField({ name, label, multiline }: { name: string; label: string; multiline?: boolean }) {
  return (
    <div className={multiline ? "grid gap-3" : "grid gap-3 md:grid-cols-3"}>
      <TextField name={`${name}.ru`} label={`${label} · RU`} multiline={multiline} />
      <TextField name={`${name}.uz`} label={`${label} · UZ`} multiline={multiline} />
      <TextField name={`${name}.en`} label={`${label} · EN`} multiline={multiline} />
    </div>
  )
}

/** Число; пустое поле при nullable становится null («без ограничения»). */
export function NumberField({
  name,
  label,
  description,
  nullable,
  step = 1,
  suffix,
}: {
  name: string
  label: string
  description?: string
  nullable?: boolean
  step?: number
  suffix?: string
}) {
  const { register } = useFormContext()
  const error = useFieldError(name)
  return (
    <Field data-invalid={!!error || undefined}>
      <FieldLabel htmlFor={name}>{suffix ? `${label}, ${suffix}` : label}</FieldLabel>
      <Input
        id={name}
        type="number"
        inputMode="decimal"
        step={step}
        aria-invalid={!!error}
        {...register(name, {
          setValueAs: (v) => (v === "" || v == null ? (nullable ? null : Number.NaN) : Number(v)),
        })}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={error ? [{ message: error.includes("expected number") ? "Введите число" : error }] : undefined} />
    </Field>
  )
}

export function SwitchField({ name, label, description }: { name: string; label: string; description?: string }) {
  const { control } = useFormContext()
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal">
          <Switch id={name} checked={!!field.value} onCheckedChange={field.onChange} />
          <div className="flex flex-col">
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            {description && <FieldDescription>{description}</FieldDescription>}
          </div>
        </Field>
      )}
    />
  )
}

/** Фото: превью, ссылка и загрузка в Vercel Blob (кнопка есть, только если задан токен). */
export function ImageField({ name, uploadEnabled }: { name: string; uploadEnabled: boolean }) {
  const { register, setValue, watch } = useFormContext()
  const error = useFieldError(name)
  const value: string = watch(name)
  const file = useRef<HTMLInputElement>(null)
  const [pending, start] = useTransition()

  const upload = (f: File) =>
    start(async () => {
      const form = new FormData()
      form.set("file", f)
      const res = await uploadImageAction(form)
      if (!res.ok) return void toast.error(res.error)
      setValue(name, res.url, { shouldValidate: true, shouldDirty: true })
    })

  let preview: string | null = null
  try {
    if (value && !error) preview = new URL(value).toString()
  } catch {}

  return (
    <Field data-invalid={!!error || undefined}>
      <FieldLabel htmlFor={name}>Фото</FieldLabel>
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-lg bg-secondary">
          {preview && <Image src={preview} alt="" fill sizes="112px" className="object-cover" />}
        </div>
        <div className="flex min-w-60 flex-1 flex-col gap-2">
          <Input id={name} placeholder="https://…" aria-invalid={!!error} {...register(name)} />
          {uploadEnabled && (
            <>
              <input
                ref={file}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) upload(f)
                  e.target.value = ""
                }}
              />
              <Button type="button" variant="secondary" className="w-fit" disabled={pending} onClick={() => file.current?.click()}>
                {pending ? <Spinner data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
                Загрузить фото
              </Button>
            </>
          )}
          <FieldDescription>
            {uploadEnabled ? "JPG, PNG или WebP до 3,5 МБ, лучше квадрат от 800 px." : "Загрузка включится с BLOB_READ_WRITE_TOKEN. Пока — ссылка с images.unsplash.com."}
          </FieldDescription>
          <FieldError errors={error ? [{ message: error }] : undefined} />
        </div>
      </div>
    </Field>
  )
}
