import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"

interface RouteCtx {
  params: Promise<{ id: string }>
}

/**
 * POST /api/inspections/:id/location
 * Inspector shares live GPS while working on an assigned inspection.
 * Body: { lat: number, lng: number }
 * Stores the latest position on the inspection so supervisors/admins
 * can follow the inspector in real time (Field Map + detail view).
 */
export async function POST(req: Request, { params }: RouteCtx) {
  const user = await requireAuthOrDemo()
  const { id } = await params

  const body = await req.json().catch(() => null)
  if (!body) return err("Invalid JSON body", 400)

  const lat = Number(body.lat)
  const lng = Number(body.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return err("lat and lng are required numbers", 400)
  }

  const inspection = await db.inspection.findUnique({
    where: { id },
    select: { inspectorId: true, status: true },
  })
  if (!inspection) return err("Inspection not found", 404)
  if (user.role === "INSPECTOR" && inspection.inspectorId !== user.id) {
    return err("You can only share location on inspections assigned to you", 403)
  }
  if (!["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(inspection.status)) {
    return err("Location sharing is only allowed while the inspection is active", 409)
  }

  try {
    const updated = await db.inspection.update({
      where: { id },
      data: { lastLat: lat, lastLng: lng, lastLocationAt: new Date() },
      select: { id: true, lastLat: true, lastLng: true, lastLocationAt: true },
    })
    return ok(updated)
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
