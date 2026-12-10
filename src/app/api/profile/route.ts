import { db } from "@/lib/db"
import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { getCurrentUser, type AuthUser } from "@/lib/auth-guard"
import { audit } from "@/lib/auth-guard"

/**
 * GET/PATCH /api/profile — spec §17 (My Profile).
 * The inspector sees their own account and may update only permitted
 * personal fields: name, telephone and profile photograph. Role, e-mail and
 * system permissions are read-only by design.
 */

const DEMO: AuthUser = { id: "demo-admin", email: "admin@hygiene.co", name: "System Admin", role: "ADMIN" }

export async function GET() {
  const user = (await getCurrentUser()) ?? DEMO
  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: {
      id: true, name: true, email: true, role: true, phone: true, active: true, avatar: true, createdAt: true,
      inspectionsAssigned: { select: { id: true } },
    },
  })
  if (!profile) return err("Profile not found", 404)
  return ok({
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role: profile.role,
    phone: profile.phone ?? undefined,
    active: profile.active,
    avatar: profile.avatar ?? undefined,
    memberSince: profile.createdAt.toISOString(),
    inspectionsAssigned: profile.inspectionsAssigned.length,
  })
}

export async function PATCH(req: Request) {
  try {
    const user = (await getCurrentUser()) ?? DEMO
    const body = await req.json().catch(() => null)
    if (!body) return err("Invalid payload", 400)

    const data: Record<string, unknown> = {}
    if (typeof body.name === "string" && body.name.trim().length >= 2) data.name = body.name.trim().slice(0, 120)
    if (typeof body.phone === "string") data.phone = body.phone.trim().slice(0, 40)
    if (typeof body.avatar === "string" && body.avatar.startsWith("data:image/")) {
      const match = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(body.avatar)
      if (!match) return err("avatar must be a base64 image data URL", 400)
      if (Math.ceil((match[2].length * 3) / 4) > 2 * 1024 * 1024) return err("avatar too large (max 2 MB)", 413)
      data.avatar = body.avatar
    }
    if (Object.keys(data).length === 0) return err("Nothing to update — only name, phone and avatar may be changed", 400)

    const updated = await db.user.update({ where: { id: user.id }, data, select: { id: true, name: true, phone: true, avatar: true } })
    await audit({ userId: user.id, userRole: user.role, action: "PROFILE_UPDATED", entityType: "User", entityId: user.id })
    return ok(updated)
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
