"use client"

import { RotateCcwIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Container } from "@/components/shop/section"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common")
  return (
    <Container className="flex flex-col items-center gap-6 py-24 text-center">
      <h1 className="type-display-lg text-balance">{t("error")}</h1>
      <Button size="lg" onClick={reset}>
        <RotateCcwIcon data-icon="inline-start" />
        {t("retry")}
      </Button>
    </Container>
  )
}
