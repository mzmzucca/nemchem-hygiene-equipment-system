"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "next-themes"
import { SessionProvider } from "next-auth/react"
import { useState, type ReactNode } from "react"
import { AppI18nProvider } from "@/components/i18n/app-i18n"

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  )
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <SessionProvider>
        <AppI18nProvider>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </AppI18nProvider>
      </SessionProvider>
    </ThemeProvider>
  )
}
