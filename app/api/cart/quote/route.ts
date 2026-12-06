import { quoteCartAction } from "@/server/actions/cart"

// Автопересчёт корзины идёт обычным запросом, а не server action: actions выполняются по очереди
// и после перехода на другую страницу отправлялись бы туда, где их нет.
export async function POST(request: Request) {
  const input = await request.json().catch(() => null)
  return Response.json(await quoteCartAction(input), {
    headers: { "Cache-Control": "no-store" },
  })
}
