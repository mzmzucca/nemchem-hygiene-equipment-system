#!/usr/bin/env node
/**
 * Derives prisma/schema.postgres.prisma from prisma/schema.prisma so the two
 * providers can never drift.
 *
 * Why: local/dev runs on the bundled SQLite file, while production writes
 * require a managed database (Supabase/Postgres). Prisma allows exactly one
 * provider per schema, so the Vercel build picks the schema that matches the
 * configured DATABASE_URL:
 *   - postgres:// / postgresql://  -> schema.postgres.prisma (writable)
 *   - otherwise                    -> schema.prisma (SQLite, read-only on
 *                                     serverless — legacy demo behaviour)
 */
import { readFileSync, writeFileSync } from "node:fs"

const src = readFileSync("prisma/schema.prisma", "utf8")
if (!/provider\s*=\s*"sqlite"/.test(src)) {
  console.error("prepare-postgres-schema: prisma/schema.prisma is not a sqlite schema — nothing to derive")
  process.exit(1)
}
const out = src.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"')
writeFileSync("prisma/schema.postgres.prisma", out)
console.log("prepare-postgres-schema: wrote prisma/schema.postgres.prisma (postgresql provider)")
