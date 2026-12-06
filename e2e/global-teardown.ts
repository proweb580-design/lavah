import { db, restore } from "./db"

export default async function globalTeardown() {
  await restore()
  await db.$disconnect()
}
