import { db } from "@/lib/db"
import { ok } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"
import type { ClientRow } from "@/lib/types"

/**
 * GET /api/clients
 *
 * Spec §5 — Customer Management. In this schema the customer entity is the
 * Location (client site): facilityType is the customer category and the
 * supervisor is the primary contact. This route aggregates each customer's
 * contracts (derived from active installations), installed equipment units,
 * inspection history and open defects into a single 360° row.
 */
export async function GET() {
  await requireAuthOrDemo()

  const locations = await db.location.findMany({
    where: { status: { notIn: ["ARCHIVED"] } },
    include: {
      supervisor: { select: { name: true, phone: true } },
      equipment: {
        where: { status: "ACTIVE" },
        select: {
          quantity: true,
          contractModel: true,
          condition: true,
          dispenser: { select: { id: true, code: true, name: true } },
        },
      },
      inspections: { select: { compliancePercent: true, completedDate: true, scheduledDate: true } },
      _count: { select: { defects: { where: { status: { notIn: ["RESOLVED", "CLOSED"] } } } } },
    },
    orderBy: { name: "asc" },
  })

  const clients: ClientRow[] = locations.map((l) => {
    const contractMap = new Map<string, number>()
    let units = 0
    const dispenserIds = new Set<string>()
    for (const e of l.equipment) {
      units += e.quantity
      dispenserIds.add(e.dispenser.id)
      contractMap.set(e.contractModel, (contractMap.get(e.contractModel) ?? 0) + e.quantity)
    }

    const dated = l.inspections.filter((i) => i.completedDate || i.scheduledDate)
    const last = dated.length
      ? dated.reduce((a, b) => ((a.completedDate ?? a.scheduledDate ?? 0) > (b.completedDate ?? b.scheduledDate ?? 0) ? a : b))
      : undefined
    const scored = l.inspections.filter((i) => i.compliancePercent != null)
    const avg = scored.length
      ? Math.round(scored.reduce((s, i) => s + (i.compliancePercent ?? 0), 0) / scored.length)
      : undefined

    return {
      id: l.id,
      code: l.code,
      name: l.name,
      facilityType: l.facilityType,
      city: l.city ?? undefined,
      address: l.address ?? undefined,
      status: l.status,
      supervisorName: l.supervisor?.name,
      supervisorPhone: l.supervisor?.phone,
      contracts: [...contractMap.entries()]
        .map(([model, u]) => ({ model, units: u }))
        .sort((a, b) => b.units - a.units),
      equipmentUnits: units,
      dispenserTypes: dispenserIds.size,
      inspections: l.inspections.length,
      lastInspection: last ? (last.completedDate ?? last.scheduledDate)?.toISOString() : undefined,
      avgCompliance: avg,
      openDefects: l._count.defects,
    }
  })

  return ok(clients)
}
