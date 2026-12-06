import { db, prepare } from "./db"

// Запускается перед сборкой тестового сервера (webServer) и в globalSetup.
await prepare()
await db.$disconnect()
