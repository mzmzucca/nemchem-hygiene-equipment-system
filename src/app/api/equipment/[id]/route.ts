import { db } from "@/lib/db"
import { ok, err } from "@/lib/api"
import { requireAuthOrDemo, audit } from "@/lib/auth-guard"
import { can } from "@/lib/permissions"

type Context = { params: Promise<{ id: string }> }

/**
 * GET /api/equipment/[id]
 * Returns a single installed equipment record with the dispenser info,
 * the compatible consumables for that dispenser, and the monthly
 * consumption history (Jan-Dez).
 */
export async function GET(_req: Request, { params }: Context) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:view")) {
    return err("Insufficient permissions: equipment:view required", 403)
  }

  const { id } = await params

  const equipment = await db.installedEquipment.findUnique({
    where: { id },
    include: {
      dispenser: {
        include: {
          consumables: {
            include: { consumable: true },
            orderBy: { consumable: { code: "asc" } },
          },
        },
      },
      location: true,
      consumption: {
        include: {
          consumable: true,
          location: { select: { id: true, name: true, code: true } },
        },
        orderBy: [{ year: "desc" }, { consumable: { code: "asc" } }],
      },
    },
  })

  if (!equipment) return err("Equipment not found", 404)

  // Flatten the dispenser-consumable join for client convenience.
  const compatibleConsumables = equipment.dispenser.consumables.map((link) => ({
    id: link.consumable.id,
    code: link.consumable.code,
    name: link.consumable.name,
    category: link.consumable.category,
  }))

  const { consumables: _omit, ...dispenser } = equipment.dispenser

  return ok({
    ...equipment,
    dispenser,
    compatibleConsumables,
  })
}

/**
 * PUT /api/equipment/[id]
 * Updates the quantity or notes of an installed equipment record.
 * The dispenserId and locationId are editable too, allowing relocation.
 * Requires the "equipment:manage" capability.
 */
export async function PUT(req: Request, { params }: Context) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:manage")) {
    return err("Insufficient permissions: equipment:manage required", 403)
  }

  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!body) return err("Invalid JSON body", 400)

  const existing = await db.installedEquipment.findUnique({
    where: { id },
    include: { dispenser: true, location: true },
  })
  if (!existing) return err("Equipment not found", 404)

  const data: Record<string, unknown> = {}
  if (typeof body.dispenserId === "string" && body.dispenserId) {
    const disp = await db.dispenser.findUnique({ where: { id: body.dispenserId } })
    if (!disp) return err("Dispenser not found", 404)
    data.dispenserId = body.dispenserId
  }
  if (typeof body.locationId === "string" && body.locationId) {
    const loc = await db.location.findUnique({ where: { id: body.locationId } })
    if (!loc) return err("Location not found", 404)
    data.locationId = body.locationId
  }
  if (body.quantity !== undefined) {
    const q = Number(body.quantity)
    if (!Number.isFinite(q) || q < 1) return err("Quantity must be a positive integer", 400)
    data.quantity = Math.floor(q)
  }
  if (body.notes !== undefined) {
    data.notes = typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null
  }

  const updated = await db.installedEquipment.update({
    where: { id },
    data: data as never,
    include: {
      dispenser: true,
      location: { select: { id: true, name: true, code: true, city: true, facilityType: true, status: true } },
    },
  })

  await audit({
    userId: user.id,
    userRole: user.role,
    action: "UPDATE",
    entityType: "InstalledEquipment",
    entityId: id,
    before: {
      dispenser: existing.dispenser.code,
      location: existing.location.code,
      quantity: existing.quantity,
      notes: existing.notes,
    },
    after: data,
  })

  return ok(updated)
}

/**
 * DELETE /api/equipment/[id]
 * Removes an installed equipment record (and cascades its monthly consumption).
 * Requires the "equipment:manage" capability.
 */
export async function DELETE(_req: Request, { params }: Context) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:manage")) {
    return err("Insufficient permissions: equipment:manage required", 403)
  }

  const { id } = await params
  const existing = await db.installedEquipment.findUnique({
    where: { id },
    include: { dispenser: true, location: true },
  })
  if (!existing) return err("Equipment not found", 404)

  // Cascade deletion of MonthlyConsumption is configured in the Prisma schema.
  await db.installedEquipment.delete({ where: { id } })

  await audit({
    userId: user.id,
    userRole: user.role,
    action: "DELETE",
    entityType: "InstalledEquipment",
    entityId: id,
    before: {
      dispenser: existing.dispenser.code,
      location: existing.location.code,
      quantity: existing.quantity,
    },
  })

  return ok({ success: true })
}
