"use client"

import { useEffect } from "react"

/**
 * Global error boundary for unexpected runtime errors. Offers a retry that
 * remounts the failed route segment.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error)
  }, [error])

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <p className="text-4xl">⚠️</p>
        <h1 className="mt-3 text-lg font-semibold">Ocorreu um erro inesperado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo falhou ao carregar esta secção. Pode tentar novamente — se o
          problema persistir, contacte o administrador.
          {error.digest ? ` (ref: ${error.digest})` : ""}
        </p>
        <button
          onClick={reset}
          className="mt-6 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  )
}
