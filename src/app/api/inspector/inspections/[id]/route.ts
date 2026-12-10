import { db } from "@/lib/db"
import { ok } from "@/lib/api"
import { resolveInspectorAccess } from "@/lib/inspector-guard"

/**
 * GET /api/inspector/inspections/[id] — spec §6/§8/§9.1/§10.1.
 * Full assignment detail for the inspection workspace: read-only assignment
 * information, expected equipment (with the unit's previous inspection date),
 * expected consumables (derived from the dispensers installed at the
 * location), saved field records, observations, evidence and general
 * comments. Ownership and role are enforced server-side.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await resolveInspectorAccess(id)
  if (!ctx.ok) return ctx.response
  const { inspection } = ctx

  const [location, installations] = await Promise.all([
    db.location.findUnique({
      where: { id: inspection.locationId },
      include: { supervisor: { select: { name: true, phone: true } } },
    }),
    db.installedEquipment.findMany({
      where: { locationId: inspection.locationId, status: "ACTIVE" },
      include: { dispenser: { select: { id: true, code: true, name: true, category: true, activationType: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ])

  // Saved field records + evidence
  const [equipmentRecords, consumableRecords, observations] = await Promise.all([
    db.equipmentInspection.findMany({
      where: { inspectionId: inspection.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
    }),
    db.consumableInspection.findMany({
      where: { inspectionId: inspection.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
    }),
    db.inspectionObservation.findMany({
      where: { inspectionId: inspection.id },
      include: { photos: { select: { id: true, imageUrl: true, caption: true, type: true, createdAt: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ])

  // §9.1 previous inspection date per equipment unit (latest completed record on any other inspection)
  const eqIds = installations.map((e) => e.id)
  const prevRecords = eqIds.length
    ? await db.equipmentInspection.findMany({
        where: { installedEquipmentId: { in: eqIds }, inspectionId: { not: inspection.id }, status: "COMPLETED" },
        include: { inspection: { select: { scheduledDate: true } } },
        orderBy: { updatedAt: "desc" },
      })
    : []
  const prevByEquipment = new Map<string, string>()
  for (const r of prevRecords) {
    if (!prevByEquipment.has(r.installedEquipmentId)) {
      prevByEquipment.set(r.installedEquipmentId, r.inspection.scheduledDate.toISOString())
    }
  }

  // Expected consumables: products compatible with the dispensers installed at this location
  const compat = installations.length
    ? await db.dispenserConsumable.findMany({
        where: { dispenserId: { in: installations.map((e) => e.dispenserId) } },
        include: { consumable: { select: { id: true, code: true, name: true, category: true } } },
      })
    : []
  const consumableMap = new Map<string, { id: string; code: string; name: string; category: string; viaDispensers: string[] }>()
  for (const c of compat) {
    const entry = consumableMap.get(c.consumableId) ?? { ...c.consumable, viaDispensers: [] }
    entry.viaDispensers.push(c.dispenserId)
    consumableMap.set(c.consumableId, entry)
  }

  const [template, creator] = await Promise.all([
    db.inspectionTemplate.findUnique({ where: { id: inspection.templateId }, select: { name: true } }),
    db.user.findUnique({ where: { id: inspection.createdById }, select: { name: true, email: true } }),
  ])
  const inspector = inspection.inspectorId
    ? await db.user.findUnique({ where: { id: inspection.inspectorId }, select: { name: true, email: true, phone: true } })
    : null

  return ok({
    inspection: {
      id: inspection.id,
      title: inspection.title,
      status: inspection.status,
      scheduledDate: inspection.scheduledDate.toISOString(),
      completedDate: inspection.completedDate?.toISOString(),
      acceptedAt: inspection.acceptedAt?.toISOString(),
      startedAt: inspection.startedAt?.toISOString(),
      declineReason: inspection.declineReason ?? undefined,
      reviewComments: inspection.reviewComments ?? undefined,
      correctionNotes: inspection.correctionNotes ?? undefined,
      compliancePercent: inspection.compliancePercent ?? undefined,
      inspectorComments: inspection.inspectorComments ?? undefined,
      createdAt: inspection.createdAt.toISOString(),
      updatedAt: inspection.updatedAt.toISOString(),
    },
    location: location
      ? {
          id: location.id,
          name: location.name,
          code: location.code,
          facilityType: location.facilityType,
          city: location.city ?? undefined,
          address: location.address ?? undefined,
          supervisorName: location.supervisor?.name,
          supervisorPhone: location.supervisor?.phone,
        }
      : null,
    assignedBy: creator?.name ?? null,
    assignedByEmail: creator?.email ?? null,
    inspector: inspector ? { name: inspector.name, email: inspector.email, phone: inspector.phone ?? undefined } : null,
    templateName: template?.name ?? null,
    expectedEquipment: installations.map((e) => ({
      installedEquipmentId: e.id,
      quantity: e.quantity,
      contractModel: e.contractModel,
      contractId: e.contractId ?? undefined,
      ownership: e.ownership,
      condition: e.condition,
      serialNumber: e.serialNumber ?? undefined,
      installationDate: e.installationDate?.toISOString(),
      dispenser: e.dispenser,
      previousInspectionDate: prevByEquipment.get(e.id),
    })),
    expectedConsumables: [...consumableMap.values()],
    equipmentRecords: equipmentRecords.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      photos: r.photos.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
    })),
    consumableRecords: consumableRecords.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      photos: r.photos.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
    })),
    observations: observations.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      photos: o.photos.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
    })),
    canMutate: ctx.canMutate,
  })
}
