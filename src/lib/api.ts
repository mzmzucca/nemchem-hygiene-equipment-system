import { NextResponse } from "next/server"

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function err(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status })
}

export function getId(req: Request) {
  const url = new URL(req.url)
  return url.pathname.split("/").pop()!
}

/**
 * Production deployments on serverless (Vercel) run with the bundled SQLite
 * file mounted read-only: reads work, writes throw. These helpers let the
 * write routes return a clear 503 instead of an opaque 500.
 */
export function isDbWriteError(e: unknown): boolean {
  const msg = String((e as Error)?.message ?? "") + " " + String((e as { code?: string })?.code ?? "")
  return /readonly|read-only|SQLITE_(READONLY|IOERR|BUSY)|6001/i.test(msg)
}

export const DB_WRITE_UNAVAILABLE =
  "Operação indisponível: a base de dados deste ambiente é só-de-leitura (SQLite em serverless). Para activar escritas é necessário configurar uma base de dados gerida (Supabase/Postgres)."
