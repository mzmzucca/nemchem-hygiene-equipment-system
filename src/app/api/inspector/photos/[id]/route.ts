import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess, editable } from "@/lib/inspector-guard"

/**
 * DELETE /api/inspector/photos/[id] — spec §9.5.
 * Removes an evidence photograph while the inspection is still editable.
 * The photograph's parent record (equipment / consumable / observation)
 * must belong to the requesting inspector's inspection.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const photo = await db.inspectionPhoto.findUnique({ where: { id } })
    if (!photo || !photo.inspectionId) return err("Photo not found", 404)

    const ctx = await resolveInspectorAccess(photo.inspectionId, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Evidence is read-only while the inspection is ${inspection.status}`, 409)
    }

    await db.inspectionPhoto.delete({ where: { id } })
    return ok({ deleted: id })
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
