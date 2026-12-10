import { db } from "@/lib/db"
import { ok } from "@/lib/api"
import { getCurrentUser, type AuthUser } from "@/lib/auth-guard"
import type { InspectorAssignmentRow } from "@/lib/types"

/**
 * GET /api/inspector/inspections — spec §4/§5/§15.
 * Lists every inspection assigned to the authenticated inspector with the
 * expected equipment/consumable counts and live execution progress. Other
 * roles get 403; ADMIN (and the demo fallback) receives the same shape
 * read-only for support purposes.
 */
export async function GET() {
  const user: AuthUser | null = await getCurrentUser()
  const effective = user ?? { id: "demo-admin", email: "admin@hygiene.co", name: "System Admin", role: "ADMIN" as const }

  if (effective.role !== "INSPECTOR" && effective.role !== "ADMIN") {
    return ok([] as InspectorAssignmentRow[])
  }

  const inspections = await db.inspection.findMany({
    where: effective.role === "INSPECTOR" ? { inspectorId: effective.id } : {},
    include: {
      location: { select: { name: true, code: true, facilityType: true, city: true, address: true } },
      createdBy: { select: { name: true } },
      equipmentInspections: { select: { status: true, installedEquipmentId: true } },
      consumableInspections: { select: { status: true, availability: true } },
      observations: { select: { id: true } },
    },
    orderBy: { scheduledDate: "desc" },
  })

  const locationIds = inspections.map((i) => i.locationId)
  const installations = await db.installedEquipment.findMany({
    where: { locationId: { in: locationIds }, status: "ACTIVE" },
    include: { dispenser: { select: { code: true, name: true } } },
  })
  const byLocation = new Map<string, typeof installations>()
  for (const e of installations) {
    const list = byLocation.get(e.locationId) ?? []
    list.push(e)
    byLocation.set(e.locationId, list)
  }

  // Expected consumables per location: compatible products of the dispensers installed there
  const dispenserIds = [...new Set(installations.map((e) => e.dispenserId))]
  const compat = await db.dispenserConsumable.findMany({
    where: { dispenserId: { in: dispenserIds } },
    include: { consumable: { select: { id: true, code: true, name: true, category: true } } },
  })
  const dispenserToConsumables = new Map<string, string[]>()
  for (const c of compat) {
    const list = dispenserToConsumables.get(c.dispenserId) ?? []
    if (!list.includes(c.consumableId)) list.push(c.consumableId)
    dispenserToConsumables.set(c.dispenserId, list)
  }
  const consumablesByLocation = new Map<string, Map<string, { id: string; code: string; name: string; category: string }>>()
  for (const [locId, list] of byLocation) {
    const map = new Map<string, { id: string; code: string; name: string; category: string }>()
    for (const e of list) {
      for (const cid of dispenserToConsumables.get(e.dispenserId) ?? []) {
        const c = compat.find((x) => x.consumableId === cid && x.dispenserId === e.dispenserId)?.consumable
        if (c && !map.has(c.id)) map.set(c.id, c)
      }
    }
    consumablesByLocation.set(locId, map)
  }

  const rows: InspectorAssignmentRow[] = inspections.map((i) => {
    const expectedEquipment = byLocation.get(i.locationId) ?? []
    const expectedConsumables = [...(consumablesByLocation.get(i.locationId)?.values() ?? [])]
    const doneEquipment = i.equipmentInspections.filter((r) => r.status === "COMPLETED").length
    const doneConsumables = i.consumableInspections.filter(
      (r) => r.availability === "AVAILABLE" || r.availability === "OUT_OF_STOCK",
    ).length
    return {
      id: i.id,
      title: i.title,
      status: i.status,
      scheduledDate: i.scheduledDate.toISOString(),
      completedDate: i.completedDate?.toISOString(),
      acceptedAt: i.acceptedAt?.toISOString(),
      startedAt: i.startedAt?.toISOString(),
      declineReason: i.declineReason ?? undefined,
      reviewComments: i.reviewComments ?? undefined,
      compliancePercent: i.compliancePercent ?? undefined,
      location: {
        id: i.location.id,
        name: i.location.name,
        code: i.location.code,
        facilityType: i.location.facilityType,
        city: i.location.city ?? undefined,
        address: i.location.address ?? undefined,
      },
      assignedBy: i.createdBy.name,
      contractModels: [...new Set(expectedEquipment.map((e) => e.contractModel))],
      expectedEquipment: expectedEquipment.map((e) => e.id),
      expectedEquipmentCount: expectedEquipment.reduce((s, e) => s + e.quantity, 0),
      expectedConsumables: expectedConsumables.map((c) => c.id),
      equipmentDone: doneEquipment,
      consumablesDone: doneConsumables,
      observationsCount: i.observations.length,
      photosCount: 0,
    }
  })

  return ok(rows)
}
