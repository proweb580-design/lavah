import { timingSafeEqual } from "node:crypto"

import { db } from "@/server/db"

// Vercel Cron (vercel.json) раз в сутки: удаляет истёкшие сессии и SMS-коды старше суток.
// Vercel присылает заголовок Authorization: Bearer <CRON_SECRET>.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const got = Buffer.from(request.headers.get("authorization") ?? "")
  const want = Buffer.from(`Bearer ${secret}`)
  if (!secret || got.length !== want.length || !timingSafeEqual(got, want))
    return new Response(null, { status: 401 })

  const now = new Date()
  const [sessions, codes] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    // Лимиты на коды считаются за последний час, поэтому сутки — с запасом.
    db.otpCode.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 86_400_000) } },
    }),
  ])
  return Response.json({ sessions: sessions.count, codes: codes.count })
}
