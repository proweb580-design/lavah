"use client"

import "./globals.css"
import { Button } from "@/components/ui/button"
import { onest, unbounded } from "@/lib/fonts"
import { cn } from "@/lib/utils"

// Срабатывает, только если упал сам корневой layout: переводов и шапки здесь нет, поэтому текст на трёх языках.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html
      lang="ru"
      className={cn("antialiased", onest.variable, unbounded.variable)}
    >
      <body className="grid min-h-dvh place-items-center p-6 text-center">
        <main className="flex flex-col items-center gap-6">
          <h1 className="type-display-lg">Что-то пошло не так</h1>
          <p className="text-muted-foreground">
            Nimadir xato ketdi · Something went wrong
          </p>
          <Button size="lg" onClick={reset}>
            Попробовать снова
          </Button>
        </main>
      </body>
    </html>
  )
}
