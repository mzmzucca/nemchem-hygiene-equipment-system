/**
 * Simple in-memory sliding-window rate limiter for login attempts.
 *
 * Per-email + per-attempt tracking protects the credentials provider from
 * online password guessing. The store resets when the serverless instance
 * recycles — this is a mitigation, not a replacement for network-level
 * throttling (fine for the current single-instance deployment).
 */

const WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_ATTEMPTS = 8

const attempts = new Map<string, number[]>()

export function loginRateLimit(key: string): boolean {
  const now = Date.now()
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_ATTEMPTS) {
    attempts.set(key, recent)
    return false
  }
  recent.push(now)
  attempts.set(key, recent)
  return true
}

/** Called after a SUCCESSFUL login so legitimate users keep their budget. */
export function loginRateLimitReset(key: string) {
  attempts.delete(key)
}
