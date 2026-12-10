import { db } from "@/lib/db"
import { ok } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"
import type { ContractRow } from "@/lib/types"

/**
 * GET /api/contracts
 *
 * Spec §6 — Contract Management (FOL vs Rental). The Contract table exists but
 * is not yet populated operationally, so contracts are derived from the real
 * source of truth: ACTIVE installations grouped by (location × contractModel).
 * Each derived contract carries its equipment items (contract-items
 * relationship §6), installation dates and condition breakdown. No financial
 * values are invented — monthlyValue stays empty until real contract data is
 * imported.
 */
export async function GET() {
  await requireAuthOrDemo()

  const installations = await db.installedEquipment.findMany({
    where: { status: "ACTIVE" },
    include: {
      dispenser: { select: { code: true, name: true, category: true } },
      location: { select: { id: true, code: true, name: true, city: true, facilityType: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  const groups = new Map<string, typeof installations>()
  for (const e of installations) {
    const key = `${e.locationId}__${e.contractModel}`
    const list = groups.get(key) ?? []
    list.push(e)
    groups.set(key, list)
  }

  const contracts: ContractRow[] = [...groups.entries()].map(([key, rows]) => {
    const [, model] = key.split("__")
    const first = rows[0]
    const dates = rows.map((r) => r.installationDate).filter(Boolean) as Date[]
    const startDate = dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : undefined
    const latestInstall = dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : undefined

    const conditions = { good: 0, fair: 0, poor: 0, critical: 0 }
    const itemMap = new Map<string, { dispenserCode: string; dispenserName: string; category: string; quantity: number }>()
    const ownershipSet = new Set<string>()
    const maintSet = new Set<string>()
    for (const r of rows) {
      if (r.condition === "EXCELLENT" || r.condition === "GOOD") conditions.good += r.quantity
      else if (r.condition === "FAIR") conditions.fair += r.quantity
      else if (r.condition === "POOR") conditions.poor += r.quantity
      else conditions.critical += r.quantity
      const itemKey = r.dispenser.code
      const existing = itemMap.get(itemKey)
      if (existing) existing.quantity += r.quantity
      else itemMap.set(itemKey, { dispenserCode: r.dispenser.code, dispenserName: r.dispenser.name, category: r.dispenser.category, quantity: r.quantity })
      ownershipSet.add(r.ownership)
      maintSet.add(r.maintenanceResponsibility)
    }

    return {
      id: key,
      code: `CT-${first.location.code}-${model}`,
      clientName: first.location.name,
      clientCode: first.location.code,
      city: first.location.city ?? undefined,
      facilityType: first.location.facilityType,
      model,
      units: rows.reduce((s, r) => s + r.quantity, 0),
      items: [...itemMap.values()].sort((a, b) => a.dispenserCode.localeCompare(b.dispenserCode)),
      startDate: startDate?.toISOString(),
      latestInstall: latestInstall?.toISOString(),
      status: startDate ? "ACTIVE" : "NO_DATES",
      conditions,
      ownership: ownershipSet.size === 1 ? [...ownershipSet][0] : "MIXED",
      maintenanceResponsibility: maintSet.size === 1 ? [...maintSet][0] : "MIXED",
    }
  })

  const split = {
    fol: contracts.filter((c) => c.model === "FOL").length,
    rental: contracts.filter((c) => c.model === "RENTAL").length,
    directPurchase: contracts.filter((c) => c.model === "DIRECT_PURCHASE").length,
    other: contracts.filter((c) => !["FOL", "RENTAL", "DIRECT_PURCHASE"].includes(c.model)).length,
    unitsFOL: contracts.filter((c) => c.model === "FOL").reduce((s, c) => s + c.units, 0),
    unitsRental: contracts.filter((c) => c.model === "RENTAL").reduce((s, c) => s + c.units, 0),
  }

  return ok({ contracts: contracts.sort((a, b) => b.units - a.units), split })
}
