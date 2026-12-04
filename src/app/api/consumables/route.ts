import { db } from "@/lib/db"
import { ok, err } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"
import { can } from "@/lib/permissions"

/**
 * GET /api/consumables
 * Returns the full consumable catalog (C01-C19) with the count of
 * dispensers each consumable is compatible with.
 *
 * Optional query params:
 *   ?category=<slug>   filter by category (case-insensitive contains)
 *   ?q=<text>          search by code or name
 */
export async function GET(req: Request) {
  const user = await requireAuthOrDemo()
  if (!can(user.role, "equipment:view")) {
    return err("Insufficient permissions: equipment:view required", 403)
  }

  const { searchParams } = new URL(req.url)
  const category = searchParams.get("category")?.trim() ?? ""
  const q = searchParams.get("q")?.trim() ?? ""

  const consumables = await db.consumable.findMany({
    where: {
      AND: [
        category ? { category: { contains: category } } : {},
        q
          ? { OR: [{ code: { contains: q } }, { name: { contains: q } }] }
          : {},
      ],
    },
    include: {
      dispensers: {
        include: { dispenser: { select: { id: true, code: true, name: true, category: true } } },
      },
      _count: { select: { consumption: true } },
    },
    orderBy: { code: "asc" },
  })

  // Flatten the join table for easier client consumption.
  const result = consumables.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    category: c.category,
    createdAt: c.createdAt,
    dispensersCount: c.dispensers.length,
    consumptionRecords: c._count.consumption,
    dispensers: c.dispensers.map((link) => ({
      id: link.dispenser.id,
      code: link.dispenser.code,
      name: link.dispenser.name,
      category: link.dispenser.category,
    })),
  }))

  return ok(result)
}
