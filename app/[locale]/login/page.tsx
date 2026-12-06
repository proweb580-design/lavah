import type { Metadata } from "next"
import { redirect as plainRedirect } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LoginForm } from "@/components/shop/login-form"
import { Container } from "@/components/shop/section"
import { redirect } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getUser } from "@/server/auth"

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "auth" })
  return { title: t("title"), robots: { index: false } }
}

// Только путь внутри сайта: защищает от открытого редиректа на чужой домен.
const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "/account")

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = (await params) as { locale: Locale }
  setRequestLocale(locale)
  const next = safeNext((await searchParams).next)
  if (await getUser()) {
    if (next.startsWith("/admin")) plainRedirect(next)
    redirect({ href: next, locale })
  }
  const t = await getTranslations("auth")
  return (
    <Container className="flex justify-center py-12 md:py-20">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="type-display-md">{t("title")}</CardTitle>
          <CardDescription>{t("text")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm next={next} />
        </CardContent>
      </Card>
    </Container>
  )
}
