import { db, prepare } from "./db"

export default async function globalSetup() {
  await prepare()
  await db.$disconnect()
}
