"use server"

import { quoteSchema } from "@/lib/validators/cart"
import { quoteCart } from "@/server/services/cart"

export async function quoteCartAction(input: unknown) {
  const parsed = quoteSchema.safeParse(input)
  if (!parsed.success) return { ok: false as const }
  return { ok: true as const, quote: await quoteCart(parsed.data) }
}
