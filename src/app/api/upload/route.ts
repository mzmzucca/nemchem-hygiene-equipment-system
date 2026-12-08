import { ok, err, isDbWriteError, DB_WRITE_UNAVAILABLE } from "@/lib/api"
import { requireAuthOrDemo } from "@/lib/auth-guard"

/**
 * POST /api/upload — evidence upload (spec §8).
 * Accepts { dataUrl } (image/jpeg|png|webp, max ~2MB) and returns a URL that
 * can be persisted in InspectionPhoto.imageUrl. In this deployment phase the
 * image travels as a compressed data URL so it works on read-only serverless
 * filesystems; when the Supabase Storage bucket (inspection-evidence) is
 * wired, this route will stream to the bucket and return a signed URL instead.
 */
const MAX_BYTES = 2 * 1024 * 1024
const ALLOWED = ["image/jpeg", "image/png", "image/webp"]

export async function POST(req: Request) {
  await requireAuthOrDemo()
  const body = await req.json().catch(() => null)
  if (!body?.dataUrl) return err("dataUrl is required", 400)

  const match = /^data:([a-z/+.-]+);base64,(.+)$/i.exec(String(body.dataUrl))
  if (!match) return err("dataUrl must be a base64 data URL", 400)

  const [, mime, b64] = match
  if (!ALLOWED.includes(mime.toLowerCase())) {
    return err(`Unsupported file type: ${mime}. Use JPEG, PNG or WEBP.`, 415)
  }
  const size = Math.ceil((b64.length * 3) / 4)
  if (size > MAX_BYTES) {
    return err(`File too large (${Math.round(size / 1024)} KB). Max is 2 MB — compress before uploading.`, 413)
  }

  // DB round-trip keeps parity with future storage adapters; the data URL is
  // returned unchanged for now (client-side compression keeps it small).
  try {
    return ok({ url: body.dataUrl, mime, size, storage: "inline-data-url" }, 201)
  } catch (e) {
    if (isDbWriteError(e)) return err(DB_WRITE_UNAVAILABLE, 503)
    throw e
  }
}
