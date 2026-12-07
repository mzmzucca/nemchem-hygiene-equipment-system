"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react"
import {
  getLangSnapshot,
  getServerLangSnapshot,
  setStoredLang,
  subscribeLang,
  type Lang,
} from "@/lib/i18n/lang-store"
import { landingDictionaries, type LandingKey } from "@/lib/i18n/landing-dictionaries"

/**
 * Lightweight i18n context for the public landing page.
 *
 * The language itself lives in the SHARED store (src/lib/i18n/lang-store.ts)
 * used by the landing page, the login screen and the internal workspace —
 * the choice made anywhere is honoured everywhere. Resolution order:
 * ?lang= URL parameter → localStorage → "pt" (default). documentElement.lang
 * is kept in sync for accessibility and SEO.
 */

interface LandingI18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: LandingKey) => string
}

const LandingI18nContext = createContext<LandingI18nValue | null>(null)

export function LandingI18nProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot)
  const setLang = useCallback((next: Lang) => setStoredLang(next), [])

  // Keep <html lang> in sync with the landing language for a11y/SEO.
  // DOM write only — safe inside an effect (no setState).
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback(
    (key: LandingKey) => {
      const dict = landingDictionaries[lang] as Record<string, string>
      const fallback = landingDictionaries.pt as Record<string, string>
      return dict[key] ?? fallback[key] ?? key
    },
    [lang]
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])

  return <LandingI18nContext.Provider value={value}>{children}</LandingI18nContext.Provider>
}

export function useLandingI18n(): LandingI18nValue {
  const ctx = useContext(LandingI18nContext)
  if (!ctx) throw new Error("useLandingI18n must be used within LandingI18nProvider")
  return ctx
}
