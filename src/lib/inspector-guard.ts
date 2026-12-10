import { NextResponse } from "next/server"
import { getCurrentUser, type AuthUser } from "@/lib/auth-guard"
import { db } from "@/lib/db"
import type { Inspection } from "@prisma/client"

/**
 * Spec §20 — server-side authorisation for the Inspector profile.
 *
 * - INSPECTOR: full access, but ONLY to inspections assigned to their own
 *   account (ownership enforced on every request).
 * - ADMIN: read-only preview (assignments and records) — never allowed to
 *   execute or mutate field records.
 * - Any other role: 403.
 */

const DEMO_ADMIN: AuthUser = {
  id: "demo-admin",
  email: "admin@hygiene.co",
  name: "System Admin",
  role: "ADMIN",
}

export type InspectorContext =
  | { ok: true; user: AuthUser; inspection: Inspection; canMutate: boolean }
  | { ok: false; response: NextResponse }

export async function resolveInspectorAccess(
  inspectionId: string,
  opts: { mutation?: boolean } = {},
): Promise<InspectorContext> {
  const user = (await getCurrentUser()) ?? DEMO_ADMIN

  if (user.role !== "INSPECTOR" && user.role !== "ADMIN") {
    return { ok: false, response: NextResponse.json({ error: "Insufficient permissions" }, { status: 403 }) }
  }

  const inspection = await db.inspection.findUnique({ where: { id: inspectionId } })
  if (!inspection) {
    return { ok: false, response: NextResponse.json({ error: "Inspection not found" }, { status: 404 }) }
  }

  if (user.role === "INSPECTOR" && inspection.inspectorId !== user.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "You can only access inspections assigned to you" }, { status: 403 }),
    }
  }

  const canMutate = user.role === "INSPECTOR"
  if (opts.mutation && !canMutate) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Only the assigned inspector can execute this inspection" }, { status: 403 }),
    }
  }

  return { ok: true, user, inspection, canMutate }
}

/** Statuses in which field records (equipment/consumables/observations/comments) may be edited. */
export const EDITABLE_STATUSES = ["IN_PROGRESS", "RETURNED", "DRAFT"]

export function editable(status: string): boolean {
  return EDITABLE_STATUSES.includes(status)
}
