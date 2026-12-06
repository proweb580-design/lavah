import { handlePayme } from "@/server/payments/payme"

// Payme вызывает этот адрес (Endpoint URL в настройках кассы). Ответ всегда 200, ошибки в JSON-RPC.
export async function POST(request: Request) {
  const result = await handlePayme(await request.text(), request.headers.get("authorization"))
  return Response.json(result, { headers: { "Cache-Control": "no-store" } })
}
