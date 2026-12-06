import { handleClick } from "@/server/payments/click"

// Click вызывает этот адрес на этапе prepare (action=0). Ответ всегда JSON с кодом error.
export async function POST(request: Request) {
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: -8, error_note: "Error in request from click" })
  }
  return Response.json(await handleClick(form, "0"), { headers: { "Cache-Control": "no-store" } })
}
