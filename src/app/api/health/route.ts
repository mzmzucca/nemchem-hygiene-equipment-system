import { NextResponse } from "next/server"
import { db } from "@/lib/db"

/**
 * Health probe for uptime monitoring (Vercel checks, external monitors).
 * Verifies the process is up AND the database answers a trivial query.
 */
export async function GET() {
  try {
    await db.user.count()
    return NextResponse.json({ status: "ok", db: "up", timestamp: new Date().toISOString() })
  } catch (error) {
    console.error("Health check failed:", error)
    return NextResponse.json({ status: "degraded", db: "down", timestamp: new Date().toISOString() }, { status: 503 })
  }
}
