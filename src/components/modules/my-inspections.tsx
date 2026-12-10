"use client"

import { useEffect, useMemo, useState } from "react"
import {
  RefreshCw, Search, ClipboardCheck, CalendarDays, MapPin, Building2,
  Handshake, CreditCard, Wrench, Package,
  PlayCircle, CheckCircle2, Eye, AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { SectionTitle, EmptyState, StatusBadge, fmtDateTime } from "@/components/shared"
import { useApi } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import { useNav } from "@/lib/nav-store"
import { INSPECTION_STATUS } from "@/lib/labels"
import type { InspectorAssignmentRow } from "@/lib/types"
import { cn } from "@/lib/utils"
import { InspectorWorkspace } from "@/components/modules/inspector-workspace"

/**
 * §5 My Inspections + §15 Inspection History. Only inspections assigned to
 * the authenticated inspector are returned by the API (server-side scope).
 * Status-appropriate actions per §4: pending → Accept/Decline (inside the
 * workspace), accepted → Start, in progress/returned → Continue, submitted+ →
 * View (read-only).
 */

const ACTIVE_FILTERS = ["ALL", "ASSIGNED", "ACCEPTED", "IN_PROGRESS", "SUBMITTED", "UNDER_REVIEW", "RETURNED"] as const
const HISTORY_FILTERS = ["ALL", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED"] as const

export function MyInspectionsModule({ mode }: { mode: "active" | "history" }) {
  const { data, isLoading, refetch, isFetching } = useApi<InspectorAssignmentRow[]>(["inspector", "my-list"], "/api/inspector/inspections")
  const { t } = useAppI18n()
  const [q, setQ] = useState("")
  const [status, setStatus] = useState<string>("ALL")
  const [openId, setOpenId] = useState<string | null>(null)
  const { selectedMyInspectionId, setView } = useNav()

  useEffect(() => {
    if (selectedMyInspectionId) {
      setOpenId(selectedMyInspectionId)
      useNav.getState().selectInspection(null)
      // clear the deep-link so refreshing returns to the list
      window.setTimeout(() => useNav.setState({ selectedMyInspectionId: null }), 0)
    }
  }, [selectedMyInspectionId])

  const rows = useMemo(() => data ?? [], [data])
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (mode === "history" && !["SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED"].includes(r.status)) return false
      if (mode === "active" && ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED"].includes(r.status) && status === "ALL") return false
      if (status !== "ALL" && r.status !== status) return false
      if (!term) return true
      return `${r.id} ${r.title} ${r.location.name} ${r.location.code} ${r.location.city ?? ""}`.toLowerCase().includes(term)
    })
  }, [rows, q, status, mode])

  if (openId) {
    return <InspectorWorkspace inspectionId={openId} onBack={() => { setOpenId(null); refetch() }} />
  }

  const filters = mode === "history" ? HISTORY_FILTERS : ACTIVE_FILTERS

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SectionTitle title={mode === "history" ? t("Inspection History") : t("My Inspections")} />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <SectionTitle
        title={mode === "history" ? t("Inspection History") : t("My Inspections")}
        description={mode === "history"
          ? t("Submitted and completed inspections — read-only, with Supervisor feedback")
          : t("Inspections assigned to you by the Supervisor — review, accept and execute")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
            {t("Refresh")}
          </Button>
        }
      />

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search by ID, customer or building…")} className="pl-8" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setStatus(f)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              status === f ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
            )}
          >
            {f === "ALL" ? t("All") : t(INSPECTION_STATUS[f] ?? f)}
            <span className="opacity-70"> · {f === "ALL" ? (mode === "history" ? rows.filter((r) => ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED"].includes(r.status)).length : rows.filter((r) => !(mode === "active" && ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED"].includes(r.status))).length) : rows.filter((r) => r.status === f).length}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="p-6">
          <EmptyState
            title={mode === "history" ? t("No completed inspections yet") : t("No inspections assigned to you right now")}
            description={mode === "history" ? t("Submitted inspections will appear here after execution.") : t("New assignments appear here and in your notifications.")}
            icon={ClipboardCheck}
          />
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const totalExpected = r.expectedEquipment.length + r.expectedConsumables.length
            const done = r.equipmentDone + r.consumablesDone
            const pct = totalExpected ? Math.round((done / totalExpected) * 100) : 0
            const isOpen = false
            return (
              <Card key={r.id} className={cn("transition-shadow hover:shadow-sm", isOpen && "border-primary/50")}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm leading-tight">{r.title}</p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{r.id}</p>
                    </div>
                    <StatusBadge status={r.status} label={t(INSPECTION_STATUS[r.status] ?? r.status)} />
                  </div>

                  <div className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                    <span className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 shrink-0" />{r.location.name} <span className="opacity-60">({r.location.code})</span></span>
                    <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 shrink-0" />{fmtDateTime(r.scheduledDate)}</span>
                    <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" />{[r.location.address, r.location.city].filter(Boolean).join(", ") || "—"}</span>
                    <span className="flex items-center gap-1.5"><ClipboardCheck className="h-3.5 w-3.5 shrink-0" />{t("Assigned by")}: {r.assignedBy}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {r.contractModels.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                    {r.contractModels.map((m) => (
                      <span key={m} className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                        m === "FOL" ? "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                          : m === "RENTAL" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          : "bg-muted text-muted-foreground",
                      )}>
                        {m === "FOL" ? <Handshake className="h-3 w-3" /> : m === "RENTAL" ? <CreditCard className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                        {m === "FOL" ? "FOL" : m === "RENTAL" ? t("Rental") : m}
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Wrench className="h-3 w-3" />{r.expectedEquipment.length} · <Package className="h-3 w-3" />{r.expectedConsumables.length}</span>
                    {r.reviewComments && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-[11px] font-medium text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"><AlertCircle className="h-3 w-3" />{t("Supervisor feedback")}</span>
                    )}
                  </div>

                  {["IN_PROGRESS", "RETURNED", "DRAFT"].includes(r.status) && totalExpected > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-muted-foreground">{t("Dispensers")}: {r.equipmentDone}/{r.expectedEquipment.length} · {t("Consumables")}: {r.consumablesDone}/{r.expectedConsumables.length}</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {["ASSIGNED", "PENDING"].includes(r.status) && (
                      <Button size="sm" onClick={() => setOpenId(r.id)}><CheckCircle2 className="h-4 w-4 mr-1.5" />{t("Review & Accept")}</Button>
                    )}
                    {["ACCEPTED", "RETURNED"].includes(r.status) && (
                      <Button size="sm" onClick={() => setOpenId(r.id)}><PlayCircle className="h-4 w-4 mr-1.5" />{r.status === "RETURNED" ? t("Start corrections") : t("Start inspection")}</Button>
                    )}
                    {["IN_PROGRESS", "DRAFT"].includes(r.status) && (
                      <Button size="sm" variant="outline" onClick={() => setOpenId(r.id)}><PlayCircle className="h-4 w-4 mr-1.5" />{t("Continue inspection")}</Button>
                    )}
                    {["SUBMITTED", "UNDER_REVIEW", "APPROVED", "CLOSED", "DECLINED"].includes(r.status) && (
                      <Button size="sm" variant="outline" onClick={() => setOpenId(r.id)}><Eye className="h-4 w-4 mr-1.5" />{t("View submitted inspection")}</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
