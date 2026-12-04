import { db } from "@/lib/db"
import { ok, err } from "@/lib/api"
import { requireAuthOrDemo, audit } from "@/lib/auth-guard"
import { can } from "@/lib/permissions"

/**
 * GET /api/equipment
 * Lists installed equipment (field instances at customer locations).
 *
 * Optional query params:
 *   ?q=<text>            search by dispenser name/code or location name/code
 *   ?locationId=<id>     filter by location
 *   ?dispenserId=<id>    filter by dispenser type
 *   ?category=<slug>     filter by dispenser category (contains match)
 */
export async function GET(req: Request) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:view")) {
    return err("Insufficient permissions: equipment:view required", 403)
  }

  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim() ?? ""
  const locationId = searchParams.get("locationId")?.trim() ?? ""
  const dispenserId = searchParams.get("dispenserId")?.trim() ?? ""
  const category = searchParams.get("category")?.trim() ?? ""

  const where: Record<string, unknown> = {
    AND: [
      locationId ? { locationId } : {},
      dispenserId ? { dispenserId } : {},
      category ? { dispenser: { category: { contains: category } } } : {},
      q
        ? {
            OR: [
              { dispenser: { name: { contains: q } } },
              { dispenser: { code: { contains: q } } },
              { location: { name: { contains: q } } },
              { location: { code: { contains: q } } },
            ],
          }
        : {},
    ],
  }

  const equipment = await db.installedEquipment.findMany({
    // Prisma's strict typing rejects an object literal with AND as an array
    // when the field types don't match each clause, so cast through unknown.
    where: where as never,
    include: {
      dispenser: true,
      location: { select: { id: true, name: true, code: true, city: true, facilityType: true, status: true } },
      _count: { select: { consumption: true } },
    },
    orderBy: [{ dispenser: { code: "asc" } }, { location: { name: "asc" } }],
  })

  return ok(equipment)
}

/**
 * POST /api/equipment
 * Adds an installed equipment record at a customer location.
 * Requires the "equipment:manage" capability.
 */
export async function POST(req: Request) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:manage")) {
    return err("Insufficient permissions: equipment:manage required", 403)
  }

  const body = await req.json().catch(() => null)
  if (!body) return err("Invalid JSON body", 400)

  const dispenserId = typeof body.dispenserId === "string" ? body.dispenserId : ""
  const locationId = typeof body.locationId === "string" ? body.locationId : ""
  const quantity = Number(body.quantity ?? 1)
  const notes = typeof body.notes === "string" ? body.notes.trim() : null

  if (!dispenserId) return err("Dispenser is required", 400)
  if (!locationId) return err("Location is required", 400)
  if (!Number.isFinite(quantity) || quantity < 1) {
    return err("Quantity must be a positive integer", 400)
  }

  const [dispenser, location] = await Promise.all([
    db.dispenser.findUnique({ where: { id: dispenserId } }),
    db.location.findUnique({ where: { id: locationId } }),
  ])
  if (!dispenser) return err("Dispenser not found", 404)
  if (!location) return err("Location not found", 404)

  const created = await db.installedEquipment.create({
    data: {
      dispenserId,
      locationId,
      quantity: Math.floor(quantity),
      notes: notes || null,
    },
    include: {
      dispenser: true,
      location: { select: { id: true, name: true, code: true, city: true, facilityType: true, status: true } },
    },
  })

  await audit({
    userId: user.id,
    userRole: user.role,
    action: "CREATE",
    entityType: "InstalledEquipment",
    entityId: created.id,
    after: {
      dispenser: dispenser.code,
      location: location.code,
      quantity: created.quantity,
    },
  })

  return ok(created, 201)
}
