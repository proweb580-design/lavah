import "dotenv/config"
import { defineConfig } from "prisma/config"

// CLI (миграции, seed) ходит напрямую: в Neon это DIRECT_URL без пулера.
// Приложение использует DATABASE_URL (pooled) через server/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    // Нужна только для `migrate dev` с локальной `prisma dev`; в Neon не задавайте.
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
})
