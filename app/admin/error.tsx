"use client"

import { RotateCcwIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Не удалось загрузить раздел</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {/* digest совпадает с записью в логах сервера (Vercel → Logs). */}
        {error.digest && <span>Код ошибки: {error.digest}</span>}
        <Button variant="outline" onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          Попробовать снова
        </Button>
      </AlertDescription>
    </Alert>
  )
}
