import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess, editable } from "@/lib/inspector-guard"

/**
 * PUT /api/inspector/inspections/[id]/comments — spec §12.
 * Persists the Inspector's General Comments (draft-safe): free text attached
 * to the inspection as a whole, not to any individual equipment unit.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Field records are read-only while the inspection is ${inspection.status}`, 409)
    }

    const body = await req.json().catch(() => null)
    const comments = typeof body?.comments === "string" ? body.comments.trim().slice(0, 4000) : null
    if (comments === null) return err("comments (string) is required", 400)

    const updated = await db.inspection.update({
      where: { id: inspection.id },
      data: { inspectorComments: comments },
    })
    return ok({ inspectorComments: updated.inspectorComments })
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
