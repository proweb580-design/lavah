import { ArrowRightIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { ButtonLink } from "@/components/shop/button-link"
import { Container } from "@/components/shop/section"

export default function NotFound() {
  const t = useTranslations("notFound")
  return (
    <Container className="flex flex-col items-center gap-6 py-20 text-center md:py-28">
      <p aria-hidden className="font-display text-[clamp(96px,20vw,200px)] leading-none font-bold text-primary">
        404
      </p>
      <h1 className="type-display-lg text-balance">{t("title")}</h1>
      <p className="max-w-md text-lg text-muted-foreground">{t("text")}</p>
      <ButtonLink href="/menu" size="lg">
        {t("cta")}
        <ArrowRightIcon data-icon="inline-end" />
      </ButtonLink>
    </Container>
  )
}
