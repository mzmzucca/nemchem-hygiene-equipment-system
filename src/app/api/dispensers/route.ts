import { db } from "@/lib/db"
import { ok, err } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"
import { can } from "@/lib/permissions"

/**
 * GET /api/dispensers
 * Returns the full dispenser catalog (D01-D27) with each dispenser's
 * compatible consumables (via DispenserConsumable join table).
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

  const dispensers = await db.dispenser.findMany({
    where: {
      AND: [
        category ? { category: { contains: category } } : {},
        q
          ? { OR: [{ code: { contains: q } }, { name: { contains: q } }] }
          : {},
      ],
    },
    include: {
      consumables: {
        include: { consumable: true },
        orderBy: { consumable: { code: "asc" } },
      },
      installations: { include: { location: { select: { name: true, code: true } } } },
      _count: { select: { installations: true } },
    },
    orderBy: { code: "asc" },
  })

  // Flatten the join table for easier client consumption.
  const result = dispensers.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    category: d.category,
    activationType: d.activationType,
    createdAt: d.createdAt,
    installationsCount: d._count.installations,
    status: d.status ?? "ACTIVE",
    installations: d.installations.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      status: i.status,
      condition: i.condition,
      ownership: i.ownership,
      contractModel: i.contractModel,
      client: i.location?.name ?? "—",
      clientCode: i.location?.code ?? "—",
    })),
    consumables: d.consumables.map((link) => ({
      id: link.consumable.id,
      code: link.consumable.code,
      name: link.consumable.name,
      category: link.consumable.category,
    })),
  }))

  return ok(result)
}
