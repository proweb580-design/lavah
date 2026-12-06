import "server-only"

import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "@/generated/prisma/client"

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function createClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error("DATABASE_URL не задан. См. .env.example")
  // Локальная `prisma dev` держит одно соединение: там DATABASE_POOL_MAX=1. Для Neon не задавайте.
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max }) })
}

// Один клиент на процесс; в dev переживает горячую перезагрузку.
export const db = globalForPrisma.prisma ?? createClient()
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db
