"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react"
import {
  getLangSnapshot,
  getServerLangSnapshot,
  setStoredLang,
  subscribeLang,
  type Lang,
} from "@/lib/i18n/lang-store"
import { ptDictionary } from "@/lib/i18n/app-dictionaries"
import { cn } from "@/lib/utils"

/**
 * Workspace i18n — shares the language store with the landing page and the
 * login screen (src/lib/i18n/lang-store.ts) so the choice made anywhere is
 * honoured everywhere. English is the source language: t() receives the
 * exact English string used in the component and returns the Portuguese
 * translation, falling back to the key itself when no entry exists.
 *
 * Server snapshot is always "pt" (the dictionaries are static imports, so
 * server and client render identically for the default language).
 */

interface AppI18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (text: string) => string
}

const AppI18nContext = createContext<AppI18nValue | null>(null)

export function AppI18nProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot)
  const setLang = useCallback((next: Lang) => setStoredLang(next), [])

  const t = useCallback(
    (text: string) => {
      if (lang === "en") return text
      return ptDictionary[text] ?? text
    },
    [lang]
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])

  // Keep <html lang> in sync for a11y/SEO. DOM write only — safe in an effect.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  return <AppI18nContext.Provider value={value}>{children}</AppI18nContext.Provider>
}

export function useAppI18n(): AppI18nValue {
  const ctx = useContext(AppI18nContext)
  if (!ctx) throw new Error("useAppI18n must be used within AppI18nProvider")
  return ctx
}

/**
 * PT | EN segmented toggle for the workspace chrome.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useAppI18n()
  return (
    <div
      className={`inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-medium ${className ?? ""}`}
      role="group"
      aria-label="Language"
    >
      {(["pt", "en"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn(
            "rounded px-2 py-1 transition-colors",
            lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {l === "pt" ? "PT" : "EN"}
        </button>
      ))}
    </div>
  )
}
