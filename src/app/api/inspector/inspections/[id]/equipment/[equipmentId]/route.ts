import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess, editable } from "@/lib/inspector-guard"

/**
 * PUT /api/inspector/inspections/[id]/equipment/[equipmentId] — spec §9.
 * Upserts the field assessment of ONE physical equipment unit for this
 * inspection (one record per unit, unique per inspection). Conditional
 * validation per §9.4/§12: damaged / non-operational / maintenance /
 * replacement assessments require a problem description and photographic
 * evidence. Evidence photographs are linked to the equipment inspection
 * record (InspectionPhoto.equipmentInspectionId).
 */

const PHYSICAL = ["GOOD", "FAIR", "POOR", "DAMAGED"]
const FUNCTIONALITY = ["FUNCTIONAL", "PARTIALLY_FUNCTIONAL", "NOT_FUNCTIONAL"]
const INSTALLATION = ["GOOD", "NEEDS_ATTENTION", "POOR"]
const CLEANLINESS = ["CLEAN", "NEEDS_CLEANING", "DIRTY"]
const BATTERY = ["GOOD", "LOW", "NOT_APPLICABLE"]
const DISPENSING = ["WORKING", "PARTIALLY_WORKING", "NOT_WORKING", "NOT_APPLICABLE"]
const OVERALL = ["GOOD", "FAIR", "POOR", "DAMAGED", "NOT_OPERATIONAL", "NEEDS_REPLACEMENT"]
const ACTIONS = ["NO_ACTION_REQUIRED", "CLEANING", "MINOR_MAINTENANCE", "TECHNICAL_MAINTENANCE", "REPAIR", "REPLACEMENT", "FURTHER_ASSESSMENT"]

type PhotoInput = { dataUrl?: string; caption?: string }

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; equipmentId: string }> }) {
  try {
    const { id, equipmentId } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { inspection } = ctx

    if (!editable(inspection.status)) {
      return err(`Field records are read-only while the inspection is ${inspection.status}`, 409)
    }

    const installation = await db.installedEquipment.findUnique({
      where: { id: equipmentId },
      include: { dispenser: { select: { name: true } } },
    })
    if (!installation || installation.locationId !== inspection.locationId) {
      return err("Equipment is not part of this inspection scope", 400)
    }

    const body = await req.json().catch(() => null)
    if (!body) return err("Invalid payload", 400)

    const pick = (v: unknown, allowed: string[]) => {
      const s = typeof v === "string" ? v : undefined
      if (s !== undefined && s !== "" && !allowed.includes(s)) return undefined
      return s === "" ? undefined : s
    }

    const data = {
      exactLocation: typeof body.exactLocation === "string" && body.exactLocation.trim() ? body.exactLocation.trim().slice(0, 300) : undefined,
      physicalCondition: pick(body.physicalCondition, PHYSICAL),
      functionality: pick(body.functionality, FUNCTIONALITY),
      installationCondition: pick(body.installationCondition, INSTALLATION),
      cleanliness: pick(body.cleanliness, CLEANLINESS),
      batteryLevel: pick(body.batteryLevel, BATTERY),
      dispensingMechanism: pick(body.dispensingMechanism, DISPENSING),
      overallCondition: pick(body.overallCondition, OVERALL),
      maintenanceRequired: typeof body.maintenanceRequired === "boolean" ? body.maintenanceRequired : undefined,
      replacementRequired: typeof body.replacementRequired === "boolean" ? body.replacementRequired : undefined,
      recommendedAction: pick(body.recommendedAction, ACTIONS),
      problemDescription:
        typeof body.problemDescription === "string" && body.problemDescription.trim()
          ? body.problemDescription.trim().slice(0, 2000)
          : body.problemDescription === "" ? "" : undefined,
    }

    // Preserve explicit clears when the inspector fixes earlier answers
    const explicitClear = body.problemDescription === ""

    const completeness =
      data.physicalCondition && data.functionality && data.installationCondition && data.cleanliness &&
      data.dispensingMechanism && data.overallCondition &&
      typeof data.maintenanceRequired === "boolean" && typeof data.replacementRequired === "boolean" &&
      data.recommendedAction

    const needsDetails =
      ["DAMAGED", "NOT_OPERATIONAL", "NEEDS_REPLACEMENT"].includes(data.overallCondition ?? "") ||
      data.maintenanceRequired === true ||
      data.replacementRequired === true

    const status = completeness ? "COMPLETED" : "PENDING"

    const record = await db.equipmentInspection.upsert({
      where: { inspectionId_installedEquipmentId: { inspectionId: inspection.id, installedEquipmentId: equipmentId } },
      create: { inspectionId: inspection.id, installedEquipmentId: equipmentId, ...data, status },
      update: { ...data, status },
    })

    // problemDescription: only overwrite when the client sent the field
    if (data.problemDescription !== undefined || explicitClear) {
      await db.equipmentInspection.update({
        where: { id: record.id },
        data: { problemDescription: explicitClear ? "" : data.problemDescription ?? record.problemDescription },
      })
    }

    // Evidence photos — validate size/mime per /api/upload rules, link to this record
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
          equipmentInspectionId: record.id,
          imageUrl: p.dataUrl,
          caption: p.caption?.slice(0, 300) ?? null,
          type: "EVIDENCE",
        },
      })
    }

    // Conditional evidence check (advisory — blocks submission, not the save)
    const finalRecord = await db.equipmentInspection.findUnique({
      where: { id: record.id },
      include: { photos: { select: { id: true } } },
    })
    const warnings: string[] = []
    if (needsDetails && finalRecord && finalRecord.photos.length === 0) {
      warnings.push("Photographic evidence is required for damaged/non-operational equipment before submission")
    }
    if (needsDetails && !record.problemDescription?.trim()) {
      warnings.push("A problem description is required for damaged/non-operational equipment before submission")
    }

    const refreshed = await db.equipmentInspection.findUnique({
      where: { id: record.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
    })

    return ok({ record: refreshed, status: record.status, warnings })
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
