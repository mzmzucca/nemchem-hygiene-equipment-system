import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess, editable } from "@/lib/inspector-guard"

/**
 * POST /api/inspector/inspections/[id]/observations — spec §11.
 * Adds an additional observation (missing/additional/unregistered equipment
 * or consumables, location issues, other). Observations NEVER modify the
 * official inventory — they are forwarded to the Supervisor with the
 * inspection for review.
 */

const TYPES = [
  "MISSING_EQUIPMENT",
  "ADDITIONAL_EQUIPMENT",
  "UNREGISTERED_EQUIPMENT",
  "MISSING_CONSUMABLE",
  "ADDITIONAL_CONSUMABLE",
  "UNREGISTERED_PRODUCT",
  "LOCATION_ISSUE",
  "OTHER",
]

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Field records are read-only while the inspection is ${inspection.status}`, 409)
    }

    const body = await req.json().catch(() => null)
    if (!body) return err("Invalid payload", 400)

    const type = typeof body.type === "string" && TYPES.includes(body.type) ? body.type : null
    if (!type) return err("A valid observation type is required", 400)

    const description = typeof body.description === "string" ? body.description.trim().slice(0, 2000) : ""
    if (description.length < 5) return err("A description of at least 5 characters is required", 400)

    const quantityFound =
      body.quantityFound !== undefined && body.quantityFound !== null && body.quantityFound !== ""
        ? Number(body.quantityFound)
        : null
    if (quantityFound !== null && (!Number.isFinite(quantityFound) || quantityFound < 0)) {
      return err("quantityFound must be a non-negative number", 400)
    }

    const observation = await db.inspectionObservation.create({
      data: {
        inspectionId: inspection.id,
        type,
        description,
        quantityFound,
        exactLocation: typeof body.exactLocation === "string" && body.exactLocation.trim() ? body.exactLocation.trim().slice(0, 300) : null,
        relatedRef: typeof body.relatedRef === "string" && body.relatedRef.trim() ? body.relatedRef.trim().slice(0, 100) : null,
      },
    })

    // Evidence photos (§11)
    const photos = Array.isArray(body.photos) ? body.photos : []
    for (const p of photos) {
      if (!p?.dataUrl) continue
      const match = /^data:([a-z/+.-]+);base64,(.+)$/i.exec(p.dataUrl)
      if (!match) return err("Photo must be a base64 data URL", 400)
      const [, mime, b64] = match
      if (!["image/jpeg", "image/png", "image/webp"].includes(mime.toLowerCase())) {
        return err(`Unsupported photo type: ${mime}. Use JPEG, PNG or WEBP.`, 415)
      }
      if (Math.ceil((b64.length * 3) / 4) > 2 * 1024 * 1024) {
        return err("Photo too large (max 2 MB) — compress before uploading", 413)
      }
      await db.inspectionPhoto.create({
        data: {
          inspectionId: inspection.id,
          observationId: observation.id,
          imageUrl: p.dataUrl,
          caption: p.caption?.slice(0, 300) ?? null,
          type: "EVIDENCE",
        },
      })
    }

    const refreshed = await db.inspectionObservation.findUnique({
      where: { id: observation.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
    })
    return ok({ observation: refreshed }, 201)
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Field records are read-only while the inspection is ${inspection.status}`, 409)
    }

    const observationId = new URL(req.url).searchParams.get("observationId")
    if (!observationId) return err("observationId is required", 400)

    const obs = await db.inspectionObservation.findUnique({ where: { id: observationId } })
    if (!obs || obs.inspectionId !== inspection.id) return err("Observation not found", 404)

    await db.inspectionObservation.delete({ where: { id: observationId } })
    return ok({ deleted: observationId })
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
