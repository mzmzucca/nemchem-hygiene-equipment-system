/**
 * Shared language store for the whole application (landing, login and the
 * internal workspace).
 *
 * Resolution order: ?lang= URL parameter → localStorage ("nemchem.lang",
 * with legacy fallback "nemchem.landing.lang") → "pt" (default).
 *
 * Implemented with module-level state + useSyncExternalStore so hydration
 * always matches the server render (Portuguese) and the stored preference
 * is applied right after hydration without setState-in-effect.
 */

export type Lang = "pt" | "en"

const STORAGE_KEY = "nemchem.lang"
const LEGACY_STORAGE_KEY = "nemchem.landing.lang"

function readPreferredLang(): Lang {
  if (typeof window === "undefined") return "pt"
  try {
    const param = new URLSearchParams(window.location.search).get("lang")
    if (param === "en" || param === "pt") return param
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === "en" || stored === "pt") return stored
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy === "en" || legacy === "pt") return legacy
  } catch {
    // storage unavailable — fall through to default
  }
  return "pt"
}

const listeners = new Set<() => void>()
let clientLang: Lang | null = null

export function subscribeLang(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener("storage", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function getLangSnapshot(): Lang {
  if (clientLang === null) clientLang = readPreferredLang()
  return clientLang
}

export function getServerLangSnapshot(): Lang {
  return "pt"
}

export function setStoredLang(next: Lang) {
  clientLang = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // ignore
  }
  listeners.forEach((notify) => notify())
}
