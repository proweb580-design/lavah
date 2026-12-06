import { getOrderStatus } from "@/server/services/orders"

export const dynamic = "force-dynamic"

/** Статус для опроса со страницы отслеживания. Токен в ссылке и есть доступ к заказу. */
export async function GET(_req: Request, ctx: RouteContext<"/api/orders/[token]/status">) {
  const { token } = await ctx.params
  if (!/^[\w-]{20,40}$/.test(token)) return Response.json({ error: "not_found" }, { status: 404 })
  const order = await getOrderStatus(token)
  if (!order) return Response.json({ error: "not_found" }, { status: 404 })
  return Response.json(order, { headers: { "Cache-Control": "no-store" } })
}
