import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { resolveInspectorAccess } from "@/lib/inspector-guard"

/**
 * POST /api/inspector/inspections/[id]/transition — spec §6/§14/§18.
 * Controlled status transitions executed by the assigned inspector only:
 *   ACCEPT  ASSIGNED|PENDING  -> ACCEPTED
 *   DECLINE ASSIGNED|PENDING  -> DECLINED   (reason required, notifies creator)
 *   START   ACCEPTED|RETURNED -> IN_PROGRESS
 *   SUBMIT  IN_PROGRESS|RETURNED|DRAFT -> SUBMITTED (full completeness validation)
 * The inspector can never approve, complete or review an inspection — those
 * transitions belong to the Supervisor review workflow.
 */

type Body = { action?: string; reason?: string }

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = await resolveInspectorAccess(id, { mutation: true })
    if (!ctx.ok) return ctx.response
    const { user, inspection } = ctx

    const body = (await req.json().catch(() => ({}))) as Body
    const action = body.action

    if (action === "ACCEPT") {
      if (!["ASSIGNED", "PENDING"].includes(inspection.status)) {
        return err(`Cannot accept an inspection in status ${inspection.status}`, 409)
      }
      const updated = await db.inspection.update({
        where: { id: inspection.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      })
      await db.notification.create({
        data: {
          userId: inspection.createdById,
          type: "TASK_ACCEPTED",
          title: "Assignment accepted",
          message: `${user.name} accepted "${inspection.title}".`,
          relatedId: inspection.id,
        },
      })
      return ok({ status: updated.status })
    }

    if (action === "DECLINE") {
      if (!["ASSIGNED", "PENDING"].includes(inspection.status)) {
        return err(`Cannot decline an inspection in status ${inspection.status}`, 409)
      }
      const reason = (body.reason ?? "").trim()
      if (reason.length < 10) {
        return err("A decline reason with at least 10 characters is required", 400)
      }
      const updated = await db.inspection.update({
        where: { id: inspection.id },
        data: { status: "DECLINED", declineReason: reason, acceptedAt: null },
      })
      await db.notification.create({
        data: {
          userId: inspection.createdById,
          type: "ASSIGNMENT_DECLINED",
          title: "Assignment declined",
          message: `${user.name} declined "${inspection.title}": ${reason}`,
          relatedId: inspection.id,
        },
      })
      return ok({ status: updated.status })
    }

    if (action === "START") {
      if (!["ACCEPTED", "RETURNED"].includes(inspection.status)) {
        return err(`Cannot start an inspection in status ${inspection.status}`, 409)
      }
      const updated = await db.inspection.update({
        where: { id: inspection.id },
        data: { status: "IN_PROGRESS", startedAt: inspection.startedAt ?? new Date() },
      })
      return ok({ status: updated.status })
    }

    if (action === "SUBMIT") {
      if (!["IN_PROGRESS", "RETURNED", "DRAFT"].includes(inspection.status)) {
        return err(`Cannot submit an inspection in status ${inspection.status}`, 409)
      }

      // ---- server-side completeness validation (spec §13/§14) ----
      const installations = await db.installedEquipment.findMany({
        where: { locationId: inspection.locationId, status: "ACTIVE" },
        include: { dispenser: { select: { name: true } } },
      })
      const records = await db.equipmentInspection.findMany({
        where: { inspectionId: inspection.id },
        include: { photos: { select: { id: true } } },
      })
      const byEquipment = new Map(records.map((r) => [r.installedEquipmentId, r]))
      const problems: string[] = []

      for (const inst of installations) {
        const label = `${inst.dispenser.name}${inst.serialNumber ? ` (${inst.serialNumber})` : ""}`
        const r = byEquipment.get(inst.id)
        if (!r || r.status !== "COMPLETED") {
          problems.push(`Equipment not evaluated: ${label}`)
          continue
        }
        const mandatory: [string, unknown][] = [
          ["physical condition", r.physicalCondition],
          ["functionality", r.functionality],
          ["installation condition", r.installationCondition],
          ["cleanliness", r.cleanliness],
          ["dispensing mechanism", r.dispensingMechanism],
          ["overall condition", r.overallCondition],
          ["maintenance required", r.maintenanceRequired],
          ["replacement required", r.replacementRequired],
          ["recommended action", r.recommendedAction],
        ]
        for (const [field, value] of mandatory) {
          if (value === null || value === undefined || value === "") problems.push(`${label}: missing ${field}`)
        }
        const needsDetails =
          ["DAMAGED", "NOT_OPERATIONAL", "NEEDS_REPLACEMENT"].includes(r.overallCondition ?? "") ||
          r.maintenanceRequired === true ||
          r.replacementRequired === true
        if (needsDetails) {
          if (!r.problemDescription?.trim()) problems.push(`${label}: problem description required for damaged/non-operational equipment`)
          if (r.photos.length === 0) problems.push(`${label}: photographic evidence required for damaged/non-operational equipment`)
        }
      }

      const consumables = await db.consumableInspection.findMany({ where: { inspectionId: inspection.id } })
      for (const c of consumables) {
        if (c.availability === "NOT_INSPECTED") problems.push("One or more consumables were not inspected (Not Inspected)")
        if (c.availability === "AVAILABLE" && c.quantityFound === null) {
          problems.push(`Consumable marked Available without a recorded quantity`)
        }
      }

      if (problems.length > 0) {
        return err("Incomplete inspection", 422, { problems: problems.slice(0, 12) })
      }

      const updated = await db.inspection.update({
        where: { id: inspection.id },
        data: { status: "SUBMITTED", completedDate: new Date() },
      })
      await db.notification.create({
        data: {
          userId: inspection.createdById,
          type: "INSPECTION_SUBMITTED",
          title: "Inspection submitted for review",
          message: `${user.name} submitted "${inspection.title}".`,
          relatedId: inspection.id,
        },
      })
      return ok({ status: updated.status })
    }

    return err("Unknown action", 400)
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
