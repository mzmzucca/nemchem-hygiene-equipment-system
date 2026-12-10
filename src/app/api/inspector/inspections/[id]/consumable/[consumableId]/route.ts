import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess, editable } from "@/lib/inspector-guard"

/**
 * PUT /api/inspector/inspections/[id]/consumable/[consumableId] — spec §10.
 * Records the field evaluation of ONE expected consumable for this
 * inspection. §10.2: AVAILABLE (quantity required), OUT_OF_STOCK (confirmed
 * unavailable) and NOT_INSPECTED (not evaluated) are distinct states — the
 * inspector only records what was physically found; no consumption,
 * replenishment or warehouse calculations happen here.
 */

const CONDITIONS = ["GOOD", "FAIR", "POOR", "DAMAGED", "NOT_APPLICABLE"]
const AVAILABILITY = ["AVAILABLE", "OUT_OF_STOCK", "NOT_INSPECTED"]

type PhotoInput = { dataUrl?: string; caption?: string }

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; consumableId: string }> }) {
  try {
    const { id, consumableId } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Field records are read-only while the inspection is ${inspection.status}`, 409)
    }

    const consumable = await db.consumable.findUnique({ where: { id: consumableId } })
    if (!consumable) return err("Consumable not found", 404)

    const body = await req.json().catch(() => null)
    if (!body) return err("Invalid payload", 400)

    const availability = typeof body.availability === "string" && AVAILABILITY.includes(body.availability) ? body.availability : undefined
    if (!availability) return err("availability must be AVAILABLE, OUT_OF_STOCK or NOT_INSPECTED", 400)

    let quantityFound: number | null | undefined = undefined
    if (body.quantityFound !== undefined) {
      if (body.quantityFound === null) {
        quantityFound = null
      } else {
        const n = Number(body.quantityFound)
        if (!Number.isFinite(n) || n < 0) return err("quantityFound must be a non-negative number", 400)
        quantityFound = n
      }
    }

    if (availability === "AVAILABLE" && (quantityFound === undefined ? null : quantityFound) === null) {
      return err("A quantity found is required when the product is Available (quantity 0 means none was found)", 400)
    }

    const condition = typeof body.condition === "string" && CONDITIONS.includes(body.condition) ? body.condition : undefined
    const observations =
      typeof body.observations === "string"
        ? body.observations.trim().slice(0, 1000)
        : undefined

    const data: Record<string, unknown> = { availability }
    if (quantityFound !== undefined) data.quantityFound = quantityFound
    if (condition !== undefined) data.condition = condition
    if (observations !== undefined) data.observations = observations
    // A consumable record is complete once it has actually been evaluated
    data.status = availability === "NOT_INSPECTED" ? "PENDING" : "COMPLETED"

    const record = await db.consumableInspection.upsert({
      where: { inspectionId_consumableId: { inspectionId: inspection.id, consumableId } },
      create: { inspectionId: inspection.id, consumableId, ...data } as never,
      update: data,
    })

    // Evidence photos when necessary (§10.1)
    const photos = Array.isArray(body.photos) ? (body.photos as PhotoInput[]) : []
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
          consumableInspectionId: record.id,
          imageUrl: p.dataUrl,
          caption: p.caption?.slice(0, 300) ?? null,
          type: "EVIDENCE",
        },
      })
    }

    const refreshed = await db.consumableInspection.findUnique({
      where: { id: record.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
    })
    return ok({ record: refreshed, status: record.status })
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
