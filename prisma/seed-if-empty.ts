/**
 * Seeds the database ONLY when it is empty (no users yet).
 *
 * Used by the Postgres/Supabase deploy path: the database there is
 * persistent, so re-running the full demo seed on every deploy would wipe
 * real inspections, records and evidence. The bundled SQLite demo path
 * keeps using the full prisma/seed.ts (ephemeral by design).
 */
import { PrismaClient } from "@prisma/client"

const db = new PrismaClient()

async function main() {
  const users = await db.user.count()
  if (users === 0) {
    console.log("seed-if-empty: empty database — running full seed (prisma/seed.ts)")
    await import("./seed")
    console.log("seed-if-empty: seed complete")
  } else {
    console.log(`seed-if-empty: ${users} users exist — skipping seed, existing data preserved`)
  }
  await db.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
