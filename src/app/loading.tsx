/**
 * Route-level loading boundary. Without this, client-side transitions (e.g.
 * right after signing in, before the workspace segment streams in) render an
 * empty content area — the "blank page" reported when clicking catalogue
 * entries immediately after login. Next.js shows this fallback instead.
 */
export default function Loading() {
  return (
    <div className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto space-y-4">
      <div className="h-9 w-72 animate-pulse rounded-md bg-muted" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}
