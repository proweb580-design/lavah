import type { Metadata, Viewport } from "next"
import { LogoMark } from "@/components/shop/logo"
import { ExternalLinkIcon } from "lucide-react"
import Link from "next/link"

import "../globals.css"
import { buttonVariants } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AdminNav } from "@/components/admin/admin-nav"
import { onest, unbounded } from "@/lib/fonts"
import { formatPhone } from "@/lib/phone"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"
import { adminPage } from "@/server/admin"

export const metadata: Metadata = {
  title: { default: `Админка · ${site.name}`, template: `%s · Админка ${site.name}` },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: "#fff9f1" }

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await adminPage()
  return (
    <html lang="ru" className={cn("antialiased", onest.variable, unbounded.variable)}>
      <body className="min-h-dvh">
        <TooltipProvider>
          <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-4 py-4 md:px-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-6">
            <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]">
              <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start">
                <Link href="/admin" className="flex items-center gap-2 rounded-sm">
                  <LogoMark />
                  <span className="font-display text-lg font-bold">{site.name}</span>
                  <span className="text-sm text-muted-foreground">админка</span>
                </Link>
                <Link href="/" target="_blank" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "lg:-ml-3")}>
                  На сайт
                  <ExternalLinkIcon data-icon="inline-end" />
                </Link>
              </div>
              <AdminNav />
              <p className="mt-auto hidden text-sm text-muted-foreground lg:block">
                {admin.name ?? "Администратор"}
                <br />
                {formatPhone(admin.phone)}
              </p>
            </aside>
            <main className="flex min-w-0 flex-col gap-6">{children}</main>
          </div>
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  )
}
