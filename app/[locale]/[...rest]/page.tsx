import { notFound } from "next/navigation"

// Любой неизвестный адрес внутри языка показывает [locale]/not-found.tsx с шапкой и футером.
export default function CatchAll() {
  notFound()
}
