"use client"

import { useMemo, useRef, useState } from "react"
import {
  ArrowLeft, CheckCircle2, Circle, Camera, ImagePlus, X, Save, Send,
  MapPin, Building2, CalendarDays, ClipboardCheck, Handshake, CreditCard,
  AlertTriangle, MessageSquareText, Package, Wrench, ChevronDown, ChevronRight,
  Loader2, FileWarning, Trash2, CircleAlert, History,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge, EmptyState, fmtDate, fmtDateTime } from "@/components/shared"
import { useApi } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import { INSPECTION_STATUS } from "@/lib/labels"
import type {
  InspectorDetail, EquipmentRecord, ConsumableRecord, ObservationRecord, EquipmentPhoto,
} from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * Inspector workspace — spec §6-§14. One inspection = one assigned location
 * (existing schema). The workspace shows the read-only assignment header,
 * the location overview with live progress, then tabs for the individual
 * dispenser assessments (one record per physical unit), the consumables
 * evaluation (Available / Out of Stock / Not Inspected are distinct), the
 * additional observations, the general comments and the pre-submission
 * summary with validation.
 */

// ---- option sets (§9.2/§9.3/§10.1/§11) ----
const OPT = {
  physicalCondition: ["GOOD", "FAIR", "POOR", "DAMAGED"],
  functionality: ["FUNCTIONAL", "PARTIALLY_FUNCTIONAL", "NOT_FUNCTIONAL"],
  installationCondition: ["GOOD", "NEEDS_ATTENTION", "POOR"],
  cleanliness: ["CLEAN", "NEEDS_CLEANING", "DIRTY"],
  batteryLevel: ["GOOD", "LOW", "NOT_APPLICABLE"],
  dispensingMechanism: ["WORKING", "PARTIALLY_WORKING", "NOT_WORKING", "NOT_APPLICABLE"],
  overallCondition: ["GOOD", "FAIR", "POOR", "DAMAGED", "NOT_OPERATIONAL", "NEEDS_REPLACEMENT"],
  recommendedAction: ["NO_ACTION_REQUIRED", "CLEANING", "MINOR_MAINTENANCE", "TECHNICAL_MAINTENANCE", "REPAIR", "REPLACEMENT", "FURTHER_ASSESSMENT"],
  consumableCondition: ["GOOD", "FAIR", "POOR", "DAMAGED", "NOT_APPLICABLE"],
  availability: ["AVAILABLE", "OUT_OF_STOCK", "NOT_INSPECTED"],
  observationType: ["MISSING_EQUIPMENT", "ADDITIONAL_EQUIPMENT", "UNREGISTERED_EQUIPMENT", "MISSING_CONSUMABLE", "ADDITIONAL_CONSUMABLE", "UNREGISTERED_PRODUCT", "LOCATION_ISSUE", "OTHER"],
} as const

const AVAILABILITY_BADGE: Record<string, string> = {
  AVAILABLE: "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300",
  OUT_OF_STOCK: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  NOT_INSPECTED: "bg-muted text-muted-foreground",
}

/** Client-side compression keeps camera photos under the 2 MB API limit. */
async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("read failed"))
    reader.readAsDataURL(file)
  })
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image()
      im.onload = () => resolve(im)
      im.onerror = () => reject(new Error("decode failed"))
      im.src = dataUrl
    })
    const max = 1280
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    if (scale >= 1 && dataUrl.length < 1_400_000) return dataUrl
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    const ctx = canvas.getContext("2d")
    if (!ctx) return dataUrl
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", 0.72)
  } catch {
    return dataUrl
  }
}

function PhotoPicker({
  photos, onAdd, onRemove, disabled,
}: {
  photos: { dataUrl: string; caption: string }[]
  onAdd: (p: { dataUrl: string; caption: string }) => void
  onRemove: (idx: number) => void
  disabled?: boolean
}) {
  const { t } = useAppI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <div key={i} className="relative w-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.dataUrl} alt={p.caption || "evidence"} className="h-20 w-20 rounded-md border object-cover" />
            {!disabled && (
              <button
                onClick={() => onRemove(i)}
                className="absolute -top-1.5 -right-1.5 rounded-full bg-rose-600 text-white p-0.5 shadow"
                aria-label="remove photo"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
        {!disabled && (
          <button
            onClick={() => fileRef.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground hover:bg-muted"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            <span className="text-[10px]">{t("Camera / Gallery")}</span>
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (!file) return
          setBusy(true)
          try {
            const dataUrl = await compressImage(file)
            onAdd({ dataUrl, caption: "" })
          } catch {
            toast.error(t("Could not read the image"))
          } finally {
            setBusy(false)
          }
        }}
      />
    </div>
  )
}

function OptionChips({
  value, options, onChange, disabled,
}: {
  value?: string | null
  options: readonly string[]
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const { t } = useAppI18n()
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          disabled={disabled}
          onClick={() => onChange(o)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors min-h-9",
            disabled && "opacity-60",
            value === o
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-background text-muted-foreground hover:bg-muted",
          )}
        >
          {t(o)}
        </button>
      ))}
    </div>
  )
}

function YesNoChips({ value, onChange, disabled }: { value?: boolean | null; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { t } = useAppI18n()
  return (
    <div className="flex gap-1.5">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          disabled={disabled}
          onClick={() => onChange(v)}
          className={cn(
            "rounded-full border px-4 py-1.5 text-xs font-semibold min-h-9",
            disabled && "opacity-60",
            value === v ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
          )}
        >
          {v ? t("Yes") : t("No")}
        </button>
      ))}
    </div>
  )
}

function Criterion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-foreground">{label}</p>
      {children}
    </div>
  )
}

// ============================================================
// Main workspace
// ============================================================

export function InspectorWorkspace({ inspectionId, onBack }: { inspectionId: string; onBack: () => void }) {
  const { data, isLoading, isError, refetch, isFetching } = useApi<InspectorDetail>(
    ["inspector-detail", inspectionId],
    `/api/inspector/inspections/${inspectionId}`,
  )
  const { t } = useAppI18n()
  const [tab, setTab] = useState<"dispensers" | "consumables" | "observations" | "comments" | "summary">("dispensers")
  const [busy, setBusy] = useState(false)

  // ---- transitions (§6 actions) ----
  const [declineOpen, setDeclineOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState("")
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitProblems, setSubmitProblems] = useState<string[] | null>(null)

  async function transition(action: string, reason?: string) {
    setBusy(true)
    try {
      const res = await fetch(`/api/inspector/inspections/${inspectionId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (res.status === 422 && Array.isArray(json.problems)) {
          setSubmitProblems(json.problems)
        } else {
          toast.error(json.error ?? t("Action failed"))
        }
        return
      }
      toast.success(t("Saved"))
      setSubmitProblems(null)
      setSubmitOpen(false)
      setDeclineOpen(false)
      await refetch()
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" />{t("Back")}</Button>
        <Skeleton className="h-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    )
  }
  if (isError || !data) {
    return (
      <div className="space-y-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" />{t("Back")}</Button>
        <EmptyState title={t("Unable to load assignment")} icon={AlertTriangle} />
      </div>
    )
  }

  const { inspection, location, expectedEquipment, expectedConsumables, equipmentRecords, consumableRecords, observations } = data
  const readOnly = !data.canMutate || !["IN_PROGRESS", "RETURNED", "DRAFT", "ACCEPTED", "ASSIGNED", "PENDING"].includes(inspection.status)
  const unitsTotal = expectedEquipment.reduce((s, e) => s + e.quantity, 0)
  const eqDone = expectedEquipment.filter((e) => equipmentRecords.find((r) => r.installedEquipmentId === e.installedEquipmentId)?.status === "COMPLETED").length
  const conDone = consumableRecords.filter((r) => r.availability === "AVAILABLE" || r.availability === "OUT_OF_STOCK").length
  const progressPct = expectedEquipment.length + expectedConsumables.length
    ? Math.round(((eqDone + conDone) / (expectedEquipment.length + expectedConsumables.length)) * 100)
    : 0

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
        <ArrowLeft className="h-4 w-4 mr-1" />{t("My Inspections")}
      </Button>

      {/* ---------- Assignment information (read-only, §6) ---------- */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-base leading-tight">{inspection.title}</CardTitle>
              <CardDescription className="text-xs mt-0.5 font-mono">{inspection.id}</CardDescription>
            </div>
            <StatusBadge status={inspection.status} label={t(INSPECTION_STATUS[inspection.status] ?? inspection.status)} />
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground shrink-0" /><span>{location?.name ?? "—"} <span className="text-xs text-muted-foreground">({location?.code})</span></span></div>
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground shrink-0" /><span>{[location?.address, location?.city].filter(Boolean).join(", ") || "—"}</span></div>
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" /><span>{fmtDateTime(inspection.scheduledDate)}</span></div>
            <div className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-muted-foreground shrink-0" /><span>{t("Assigned by")}: <strong>{data.assignedBy ?? "—"}</strong></span></div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{t("Contract type")}:</span>
            {(() => {
              const models = [...new Set(expectedEquipment.map((e) => e.contractModel))]
              if (models.length === 0) return <span className="text-xs text-muted-foreground">—</span>
              return models.map((m) => (
                <span key={m} className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold",
                  m === "FOL" ? "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                    : m === "RENTAL" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    : "bg-muted text-muted-foreground",
                )}>
                  {m === "FOL" ? <Handshake className="h-3 w-3" /> : m === "RENTAL" ? <CreditCard className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                  {m === "FOL" ? "FOL" : m === "RENTAL" ? t("Rental") : m}
                </span>
              ))
            })()}
          </div>
          {inspection.reviewComments && (
            <div className="rounded-md border border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/20 p-2.5 text-xs">
              <p className="font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1"><FileWarning className="h-3.5 w-3.5" />{t("Supervisor feedback")}</p>
              <p className="text-rose-700/80 dark:text-rose-300/80 mt-0.5">{inspection.reviewComments}</p>
            </div>
          )}
          {inspection.declineReason && inspection.status === "DECLINED" && (
            <div className="rounded-md border p-2.5 text-xs text-muted-foreground">
              <p className="font-semibold flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />{t("Decline reason")}</p>
              <p className="mt-0.5">{inspection.declineReason}</p>
            </div>
          )}

          {/* ---------- Assignment actions (§6) ---------- */}
          {data.canMutate && ["ASSIGNED", "PENDING"].includes(inspection.status) && (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" onClick={() => transition("ACCEPT")} disabled={busy}>
                <CheckCircle2 className="h-4 w-4 mr-1.5" />{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{t("Accept inspection")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDeclineOpen(true)} disabled={busy}>
                <X className="h-4 w-4 mr-1.5" />{t("Decline assignment")}
              </Button>
            </div>
          )}
          {data.canMutate && ["ACCEPTED", "RETURNED"].includes(inspection.status) && (
            <div className="pt-1">
              <Button size="sm" onClick={() => transition("START")} disabled={busy}>
                <ClipboardCheck className="h-4 w-4 mr-1.5" />
                {inspection.status === "RETURNED" ? t("Start corrections") : t("Start inspection")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---------- Location overview + progress (§7/§8) ---------- */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t("Location overview")}</CardTitle>
          <CardDescription className="text-xs">{location?.name} · {location?.facilityType} · {t("assigned building for this inspection")}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium">{t("Overall progress")}</span>
              <span className="text-muted-foreground tabular-nums">{progressPct}%</span>
            </div>
            <Progress value={progressPct} className="h-2" />
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Wrench className="h-3.5 w-3.5" />{t("Dispensers")}</p>
              <p className="font-semibold tabular-nums">{eqDone}/{expectedEquipment.length} <span className="text-xs font-normal text-muted-foreground">({unitsTotal} {t("units").toLowerCase()})</span></p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Package className="h-3.5 w-3.5" />{t("Consumables")}</p>
              <p className="font-semibold tabular-nums">{conDone}/{expectedConsumables.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ---------- Tabs ---------- */}
      <div className="grid grid-cols-5 gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
        {([
          ["dispensers", t("Dispensers")], ["consumables", t("Consumables")],
          ["observations", t("Observations")], ["comments", t("Comments")], ["summary", t("Summary")],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-md px-1 py-2 transition-colors truncate",
              tab === k ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "dispensers" && (
        <DispensersTab
          detail={data} readOnly={readOnly} refetch={refetch}
          onNext={() => setTab("consumables")}
        />
      )}
      {tab === "consumables" && <ConsumablesTab detail={data} readOnly={readOnly} refetch={refetch} />}
      {tab === "observations" && <ObservationsTab detail={data} readOnly={readOnly} refetch={refetch} />}
      {tab === "comments" && <CommentsTab detail={data} readOnly={readOnly} refetch={refetch} />}
      {tab === "summary" && (
        <SummaryTab
          detail={data}
          eqDone={eqDone} conDone={conDone} progressPct={progressPct}
          onSubmit={() => setSubmitOpen(true)}
          onDraft={async () => {
            setBusy(true)
            try { await refetch(); toast.success(t("Draft saved — you can resume later")) } finally { setBusy(false) }
          }}
          busy={busy}
          readOnly={readOnly}
        />
      )}

      {/* ---------- Decline dialog (§6 — reason required) ---------- */}
      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Decline assignment")}</DialogTitle>
            <DialogDescription>{t("Explain why you cannot execute this inspection. The Supervisor will be notified.")}</DialogDescription>
          </DialogHeader>
          <Textarea value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} rows={3} placeholder={t("Reason…")} />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDeclineOpen(false)}>{t("Cancel")}</Button>
            <Button
              variant="destructive" size="sm" disabled={busy || declineReason.trim().length < 10}
              onClick={() => transition("DECLINE", declineReason.trim())}
            >
              {t("Decline assignment")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- Submit confirmation (§14) ---------- */}
      <Dialog open={submitOpen} onOpenChange={(o) => { setSubmitOpen(o); if (!o) setSubmitProblems(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Submit inspection")}</DialogTitle>
            <DialogDescription>
              {t("After submission the inspection becomes read-only and goes to the Supervisor for review. All completed evaluations are preserved.")}
            </DialogDescription>
          </DialogHeader>
          {submitProblems && (
            <div className="rounded-md border border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/20 p-3 text-xs space-y-1.5 max-h-40 overflow-y-auto">
              <p className="font-semibold text-rose-700 dark:text-rose-300">{t("Mandatory items incomplete")}:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-rose-700/90 dark:text-rose-300/90">
                {submitProblems.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSubmitOpen(false)}>{t("Back")}</Button>
            <Button size="sm" disabled={busy} onClick={() => transition("SUBMIT")}>
              <Send className="h-4 w-4 mr-1.5" />{t("Confirm submission")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============================================================
// Dispensers tab — §9, one record per physical unit
// ============================================================

function DispensersTab({ detail, readOnly, refetch, onNext }: {
  detail: InspectorDetail
  readOnly: boolean
  refetch: () => Promise<void>
  onNext: () => void
}) {
  const { t } = useAppI18n()
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{t("Every registered dispenser must be evaluated individually — one record per physical unit.")}</p>
      {detail.expectedEquipment.length === 0 && (
        <Card><CardContent className="p-6"><EmptyState title={t("No dispensers expected at this location")} icon={Wrench} /></CardContent></Card>
      )}
      {detail.expectedEquipment.map((e, idx) => {
        const rec = detail.equipmentRecords.find((r) => r.installedEquipmentId === e.installedEquipmentId)
        const open = openId === e.installedEquipmentId
        return (
          <Card key={e.installedEquipmentId} className={cn(open && "border-primary/50")}>
            <button
              className="w-full text-left"
              onClick={() => setOpenId(open ? null : e.installedEquipmentId)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-bold">{e.dispenser.code}</span>
                    <div className="min-w-0">
                      <CardTitle className="text-sm leading-tight truncate">{e.dispenser.name} <span className="text-xs font-normal text-muted-foreground">×{e.quantity}</span></CardTitle>
                      <CardDescription className="text-xs mt-0.5 truncate">
                        {e.dispenser.category} · {e.activationType}
                        {e.previousInspectionDate && <> · {t("Previous inspection")}: {fmtDate(e.previousInspectionDate)}</>}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={cn(
                      "rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                      e.contractModel === "FOL" ? "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                        : e.contractModel === "RENTAL" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        : "bg-muted text-muted-foreground",
                    )}>{e.contractModel}</span>
                    {rec?.status === "COMPLETED"
                      ? <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100"><CheckCircle2 className="h-3 w-3 mr-0.5" />{t("Done")}</Badge>
                      : <Badge variant="outline">{t("Pending")}</Badge>}
                    {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </div>
                </div>
              </CardHeader>
            </button>
            {open && (
              <CardContent className="pt-0 border-t">
                <EquipmentForm
                  key={e.installedEquipmentId + (rec?.updatedAt ?? "")}
                  detail={detail}
                  installedEquipment={e}
                  record={rec}
                  readOnly={readOnly}
                  index={idx}
                  total={detail.expectedEquipment.length}
                  onSaved={refetch}
                  onNext={() => {
                    const next = detail.expectedEquipment[idx + 1]
                    if (next) setOpenId(next.installedEquipmentId)
                    else { setOpenId(null); onNext() }
                  }}
                  onPrev={() => {
                    const prev = detail.expectedEquipment[idx - 1]
                    if (prev) setOpenId(prev.installedEquipmentId)
                  }}
                />
              </CardContent>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function EquipmentForm({ detail, installedEquipment, record, readOnly, index, total, onSaved, onNext, onPrev }: {
  detail: InspectorDetail
  installedEquipment: InspectorDetail["expectedEquipment"][number]
  record?: EquipmentRecord
  readOnly: boolean
  index: number
  total: number
  onSaved: () => Promise<void>
  onNext: () => void
  onPrev: () => void
}) {
  const { t } = useAppI18n()
  const [form, setForm] = useState({
    exactLocation: record?.exactLocation ?? "",
    physicalCondition: record?.physicalCondition ?? undefined as string | undefined,
    functionality: record?.functionality ?? undefined,
    installationCondition: record?.installationCondition ?? undefined,
    cleanliness: record?.cleanliness ?? undefined,
    batteryLevel: record?.batteryLevel ?? undefined,
    dispensingMechanism: record?.dispensingMechanism ?? undefined,
    overallCondition: record?.overallCondition ?? undefined,
    maintenanceRequired: record?.maintenanceRequired ?? undefined as boolean | undefined,
    replacementRequired: record?.replacementRequired ?? undefined,
    recommendedAction: record?.recommendedAction ?? undefined,
    problemDescription: record?.problemDescription ?? "",
  })
  const [photos, setPhotos] = useState<{ dataUrl: string; caption: string }[]>([])
  const [savedPhotos, setSavedPhotos] = useState<EquipmentPhoto[]>(record?.photos ?? [])
  const [saving, setSaving] = useState(false)

  const needsDetails =
    ["DAMAGED", "NOT_OPERATIONAL", "NEEDS_REPLACEMENT"].includes(form.overallCondition ?? "") ||
    form.maintenanceRequired === true ||
    form.replacementRequired === true

  const complete =
    form.physicalCondition && form.functionality && form.installationCondition && form.cleanliness &&
    form.dispensingMechanism && form.overallCondition &&
    typeof form.maintenanceRequired === "boolean" && typeof form.replacementRequired === "boolean" &&
    form.recommendedAction

  async function save() {
    setSaving(true)
    try {
      const res = await fetch(`/api/inspector/inspections/${detail.inspection.id}/equipment/${installedEquipment.installedEquipmentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, photos }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? t("Save failed")); return }
      if (Array.isArray(json.warnings)) json.warnings.forEach((w: string) => toast.warning(t(w)))
      else toast.success(t("Assessment saved"))
      setPhotos([])
      await onSaved()
    } finally {
      setSaving(false)
    }
  }

  const contractLabel = installedEquipment.contractModel === "FOL" ? "FOL" : installedEquipment.contractModel === "RENTAL" ? t("Rental") : installedEquipment.contractModel

  return (
    <div className="space-y-4 py-4">
      {/* §9.1 identification */}
      <div className="rounded-lg bg-muted/50 p-3 text-xs grid gap-1.5 sm:grid-cols-2">
        <span><strong>{t("Asset")}: </strong><span className="font-mono">{installedEquipment.dispenser.code}</span>{installedEquipment.serialNumber ? ` · SN ${installedEquipment.serialNumber}` : ""}</span>
        <span><strong>{t("Product")}: </strong>{installedEquipment.dispenser.name}</span>
        <span><strong>{t("Category")}: </strong>{installedEquipment.dispenser.category}</span>
        <span><strong>{t("Contract type")}: </strong>{contractLabel}</span>
        <span><strong>{t("Location")}: </strong>{detail.location?.name}</span>
        <span><strong>{t("Registered condition")}: </strong>{installedEquipment.condition}</span>
        {installedEquipment.previousInspectionDate && (
          <span className="flex items-center gap-1"><History className="h-3 w-3" /><strong>{t("Previous inspection")}: </strong>{fmtDate(installedEquipment.previousInspectionDate)}</span>
        )}
      </div>

      <Criterion label={`${t("Exact physical location")} (${t("confirm or correct")})`}>
        <Input
          value={form.exactLocation}
          disabled={readOnly}
          onChange={(e) => setForm({ ...form, exactLocation: e.target.value })}
          placeholder={t("e.g. Left side of the washbasin, entrance of the bathroom…")}
        />
      </Criterion>

      <Criterion label={t("Physical Condition")}>
        <OptionChips value={form.physicalCondition} options={OPT.physicalCondition} disabled={readOnly} onChange={(v) => setForm({ ...form, physicalCondition: v })} />
      </Criterion>
      <Criterion label={t("Functionality")}>
        <OptionChips value={form.functionality} options={OPT.functionality} disabled={readOnly} onChange={(v) => setForm({ ...form, functionality: v })} />
      </Criterion>
      <Criterion label={t("Installation Condition")}>
        <OptionChips value={form.installationCondition} options={OPT.installationCondition} disabled={readOnly} onChange={(v) => setForm({ ...form, installationCondition: v })} />
      </Criterion>
      <Criterion label={t("Cleanliness")}>
        <OptionChips value={form.cleanliness} options={OPT.cleanliness} disabled={readOnly} onChange={(v) => setForm({ ...form, cleanliness: v })} />
      </Criterion>
      <Criterion label={t("Battery Level")}>
        <OptionChips value={form.batteryLevel} options={OPT.batteryLevel} disabled={readOnly} onChange={(v) => setForm({ ...form, batteryLevel: v })} />
      </Criterion>
      <Criterion label={t("Dispensing Mechanism")}>
        <OptionChips value={form.dispensingMechanism} options={OPT.dispensingMechanism} disabled={readOnly} onChange={(v) => setForm({ ...form, dispensingMechanism: v })} />
      </Criterion>

      <div className="h-px bg-border" />

      <Criterion label={t("Overall Condition")}>
        <OptionChips value={form.overallCondition} options={OPT.overallCondition} disabled={readOnly} onChange={(v) => setForm({ ...form, overallCondition: v })} />
      </Criterion>
      <div className="grid gap-3 sm:grid-cols-2">
        <Criterion label={t("Maintenance Required")}>
          <YesNoChips value={form.maintenanceRequired} disabled={readOnly} onChange={(v) => setForm({ ...form, maintenanceRequired: v })} />
        </Criterion>
        <Criterion label={t("Replacement Required")}>
          <YesNoChips value={form.replacementRequired} disabled={readOnly} onChange={(v) => setForm({ ...form, replacementRequired: v })} />
        </Criterion>
      </div>
      <Criterion label={t("Recommended Action")}>
        <Select
          value={form.recommendedAction ?? undefined}
          disabled={readOnly}
          onValueChange={(v) => setForm({ ...form, recommendedAction: v })}
        >
          <SelectTrigger className="min-h-11"><SelectValue placeholder={t("Select…")} /></SelectTrigger>
          <SelectContent>
            {OPT.recommendedAction.map((a) => <SelectItem key={a} value={a}>{t(a)}</SelectItem>)}
          </SelectContent>
        </Select>
      </Criterion>

      {(needsDetails || form.problemDescription) && (
        <Criterion label={t("Problem description")}>
          <Textarea
            value={form.problemDescription}
            disabled={readOnly}
            rows={3}
            onChange={(e) => setForm({ ...form, problemDescription: e.target.value })}
            placeholder={t("Describe the problem found…")}
          />
          {needsDetails && !form.problemDescription.trim() && (
            <p className="text-xs text-amber-600 flex items-center gap-1"><CircleAlert className="h-3.5 w-3.5" />{t("Required when the equipment is damaged, not operational, or needs maintenance/replacement.")}</p>
          )}
        </Criterion>
      )}

      <Criterion label={t("Evidence photographs")}>
        <PhotoPicker photos={photos} disabled={readOnly} onAdd={(p) => setPhotos([...photos, p])} onRemove={(i) => setPhotos(photos.filter((_, x) => x !== i))} />
        {savedPhotos.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {savedPhotos.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.id} src={p.imageUrl} alt={p.caption ?? ""} className="h-14 w-14 rounded border object-cover" />
            ))}
          </div>
        )}
        {needsDetails && savedPhotos.length === 0 && photos.length === 0 && (
          <p className="text-xs text-amber-600 flex items-center gap-1"><CircleAlert className="h-3.5 w-3.5" />{t("Photographic evidence is required for damaged/non-operational equipment.")}</p>
        )}
      </Criterion>

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}{t("Save assessment")}
          </Button>
          <Button size="sm" variant="outline" onClick={async () => { await save(); }} disabled={saving || !complete}>
            <Save className="h-4 w-4 mr-1.5" />{t("Save and continue")}
          </Button>
          <div className="flex gap-1 ml-auto">
            <Button size="sm" variant="ghost" onClick={onPrev} disabled={index === 0}>{t("Previous")}</Button>
            <Button size="sm" variant="ghost" onClick={onNext} disabled={index >= total - 1}>{t("Next")}</Button>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {complete ? <span className="text-emerald-600 font-medium flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" />{t("All mandatory fields completed")}</span> : <span>{t("An assessment is complete only when all mandatory fields are filled.")}</span>}
        <span className="ml-2">({index + 1}/{total})</span>
      </p>
    </div>
  )
}

// ============================================================
// Consumables tab — §10, distinct availability states
// ============================================================

function ConsumablesTab({ detail, readOnly, refetch }: { detail: InspectorDetail; readOnly: boolean; refetch: () => Promise<void> }) {
  const { t } = useAppI18n()

  if (detail.expectedConsumables.length === 0) {
    return (
      <Card><CardContent className="p-6">
        <EmptyState title={t("No consumables expected at this location")} description={t("Expected products are derived from the dispensers installed here.")} icon={Package} />
      </CardContent></Card>
    )
  }

  return (
    <div className="space-y-3">
      <div className="rounded-md border bg-sky-50/60 dark:bg-sky-950/20 p-2.5 text-xs text-muted-foreground">
        {t("Quantity rules")}: <strong>0</strong> = {t("inspected, none found")} · <strong>{t("Out of Stock")}</strong> = {t("confirmed unavailable")} · <strong>{t("Not Inspected")}</strong> = {t("not evaluated yet")}.
      </div>
      {detail.expectedConsumables.map((c) => {
        const rec = detail.consumableRecords.find((r) => r.consumableId === c.id)
        return (
          <ConsumableForm
            key={c.id + (rec?.updatedAt ?? "")}
            consumable={c}
            record={rec}
            readOnly={readOnly}
            inspectionId={detail.inspection.id}
            locationName={detail.location?.name ?? ""}
            onSaved={refetch}
          />
        )
      })}
    </div>
  )
}

function ConsumableForm({ consumable, record, readOnly, inspectionId, locationName, onSaved }: {
  consumable: InspectorDetail["expectedConsumables"][number]
  record?: ConsumableRecord
  readOnly: boolean
  inspectionId: string
  locationName: string
  onSaved: () => Promise<void>
}) {
  const { t } = useAppI18n()
  const [availability, setAvailability] = useState<string | undefined>(record?.availability)
  const [quantity, setQuantity] = useState<string>(record?.quantityFound != null ? String(record.quantityFound) : "")
  const [condition, setCondition] = useState<string | undefined>(record?.condition ?? undefined)
  const [observations, setObservations] = useState(record?.observations ?? "")
  const [photos, setPhotos] = useState<{ dataUrl: string; caption: string }[]>([])
  const [savedPhotos] = useState<EquipmentPhoto[]>(record?.photos ?? [])
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!availability) { toast.error(t("Select the product availability first")); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/inspector/inspections/${inspectionId}/consumable/${consumable.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          availability,
          quantityFound: availability === "AVAILABLE" ? (quantity === "" ? null : Number(quantity)) : null,
          condition,
          observations,
          photos,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? t("Save failed")); return }
      toast.success(t("Product evaluation saved"))
      setPhotos([])
      await onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className={cn(record?.status === "COMPLETED" && "border-emerald-200/70 dark:border-emerald-900/50")}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-bold">{consumable.code}</span>
            <div className="min-w-0">
              <CardTitle className="text-sm leading-tight">{consumable.name}</CardTitle>
              <CardDescription className="text-xs mt-0.5">{consumable.category} · {locationName}</CardDescription>
            </div>
          </div>
          {record && (
            <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-semibold shrink-0", AVAILABILITY_BADGE[record.availability])}>
              {t(record.availability)}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <Criterion label={t("Product availability")}>
          <OptionChips value={availability} options={OPT.availability} disabled={readOnly} onChange={(v) => { setAvailability(v); if (v !== "AVAILABLE") setQuantity("") }} />
        </Criterion>
        {availability === "AVAILABLE" && (
          <Criterion label={`${t("Actual quantity found")} (${t("unit")} — ${t("to be confirmed with the catalogue")})`}>
            <div className="flex items-center gap-2">
              <Input
                type="number" min="0" step="any" inputMode="decimal"
                value={quantity}
                disabled={readOnly}
                onChange={(e) => setQuantity(e.target.value)}
                className="max-w-32"
                placeholder="0"
              />
              <span className="text-xs text-muted-foreground">{t("0 = inspected, none found")}</span>
            </div>
          </Criterion>
        )}
        <Criterion label={t("Product condition")}>
          <OptionChips value={condition} options={OPT.consumableCondition} disabled={readOnly} onChange={(v) => setCondition(v)} />
        </Criterion>
        <Criterion label={t("Observations")}>
          <Textarea value={observations} disabled={readOnly} rows={2} onChange={(e) => setObservations(e.target.value)} placeholder={t("Optional notes about this product…")} />
        </Criterion>
        <Criterion label={t("Evidence photographs")}>
          <PhotoPicker photos={photos} disabled={readOnly} onAdd={(p) => setPhotos([...photos, p])} onRemove={(i) => setPhotos(photos.filter((_, x) => x !== i))} />
          {savedPhotos.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedPhotos.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.imageUrl} alt={p.caption ?? ""} className="h-14 w-14 rounded border object-cover" />
              ))}
            </div>
          )}
        </Criterion>
        {!readOnly && (
          <Button size="sm" onClick={save} disabled={saving || !availability}>
            {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}{t("Save")}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// Observations tab — §11
// ============================================================

function ObservationsTab({ detail, readOnly, refetch }: { detail: InspectorDetail; readOnly: boolean; refetch: () => Promise<void> }) {
  const { t } = useAppI18n()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<string>("MISSING_EQUIPMENT")
  const [description, setDescription] = useState("")
  const [quantity, setQuantity] = useState("")
  const [exactLocation, setExactLocation] = useState("")
  const [relatedRef, setRelatedRef] = useState("")
  const [photos, setPhotos] = useState<{ dataUrl: string; caption: string }[]>([])
  const [saving, setSaving] = useState(false)

  async function submit() {
    setSaving(true)
    try {
      const res = await fetch(`/api/inspector/inspections/${detail.inspection.id}/observations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type, description,
          quantityFound: quantity === "" ? null : Number(quantity),
          exactLocation, relatedRef, photos,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? t("Save failed")); return }
      toast.success(t("Observation recorded — it does not change the official inventory"))
      setOpen(false)
      setType("MISSING_EQUIPMENT"); setDescription(""); setQuantity(""); setExactLocation(""); setRelatedRef(""); setPhotos([])
      await refetch()
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/inspector/inspections/${detail.inspection.id}/observations?observationId=${id}`, { method: "DELETE" })
    if (res.ok) { toast.success(t("Observation removed")); await refetch() }
    else toast.error(t("Remove failed"))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{t("Situations not covered by the expected lists (missing/additional equipment, unregistered products, location issues).")}</p>
        {!readOnly && <Button size="sm" onClick={() => setOpen(true)}><ImagePlus className="h-4 w-4 mr-1.5" />{t("New observation")}</Button>}
      </div>

      {detail.observations.length === 0 && (
        <Card><CardContent className="p-6"><EmptyState title={t("No observations recorded")} icon={MessageSquareText} /></CardContent></Card>
      )}
      {detail.observations.map((o: ObservationRecord) => (
        <Card key={o.id}>
          <CardContent className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <Badge variant="outline" className="font-medium">{t(o.type)}</Badge>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{fmtDateTime(o.createdAt)}</span>
                {!readOnly && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove(o.id)}><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>}
              </div>
            </div>
            <p className="text-sm">{o.description}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {o.quantityFound != null && <span>{t("Quantity found")}: <strong className="text-foreground">{o.quantityFound}</strong></span>}
              {o.exactLocation && <span>{t("Exact location")}: {o.exactLocation}</span>}
              {o.relatedRef && <span className="font-mono">{o.relatedRef}</span>}
            </div>
            {o.photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {o.photos.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.id} src={p.imageUrl} alt={p.caption ?? ""} className="h-14 w-14 rounded border object-cover" />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("New observation")}</DialogTitle>
            <DialogDescription>{t("Recorded for Supervisor review — the official inventory is never modified automatically.")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Criterion label={t("Observation type")}>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="min-h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OPT.observationType.map((v) => <SelectItem key={v} value={v}>{t(v)}</SelectItem>)}
                </SelectContent>
              </Select>
            </Criterion>
            <Criterion label={t("Description")}>
              <Textarea value={description} rows={3} onChange={(e) => setDescription(e.target.value)} placeholder={t("What did you find? Which asset or product is involved?")} />
            </Criterion>
            <div className="grid grid-cols-2 gap-3">
              <Criterion label={`${t("Quantity found")} (${t("optional")})`}>
                <Input type="number" min="0" inputMode="decimal" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </Criterion>
              <Criterion label={`${t("Related equipment / product")} (${t("optional")})`}>
                <Input value={relatedRef} onChange={(e) => setRelatedRef(e.target.value)} placeholder="DISP-003 / C07" />
              </Criterion>
            </div>
            <Criterion label={`${t("Exact location")} (${t("optional")})`}>
              <Input value={exactLocation} onChange={(e) => setExactLocation(e.target.value)} placeholder={t("e.g. Near the exit, left side…")} />
            </Criterion>
            <Criterion label={t("Evidence photographs")}>
              <PhotoPicker photos={photos} onAdd={(p) => setPhotos([...photos, p])} onRemove={(i) => setPhotos(photos.filter((_, x) => x !== i))} />
            </Criterion>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
            <Button size="sm" onClick={submit} disabled={saving || description.trim().length < 5}>
              {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}{t("Record observation")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============================================================
// Comments tab — §12
// ============================================================

function CommentsTab({ detail, readOnly, refetch }: { detail: InspectorDetail; readOnly: boolean; refetch: () => Promise<void> }) {
  const { t } = useAppI18n()
  const [comments, setComments] = useState(detail.inspection.inspectorComments ?? "")
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      const res = await fetch(`/api/inspector/inspections/${detail.inspection.id}/comments`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comments }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? t("Save failed")); return }
      toast.success(t("General comments saved"))
      await refetch()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{t("Inspector's General Comments")}</CardTitle>
        <CardDescription className="text-xs">
          {t("General site conditions, operational problems, customer observations, access difficulties, recommendations…")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <Textarea value={comments} disabled={readOnly} rows={6} onChange={(e) => setComments(e.target.value)} />
        {!readOnly && (
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}{t("Save comments")}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// Summary tab — §13/§14
// ============================================================

function SummaryTab({ detail, eqDone, conDone, progressPct, onSubmit, onDraft, busy, readOnly }: {
  detail: InspectorDetail
  eqDone: number
  conDone: number
  progressPct: number
  onSubmit: () => void
  onDraft: () => void
  busy: boolean
  readOnly: boolean
}) {
  const { t } = useAppI18n()
  const stats = useMemo(() => {
    const conds = { good: 0, fair: 0, poor: 0, damaged: 0, notOperational: 0, maintenance: 0, replacement: 0 }
    for (const r of detail.equipmentRecords) {
      if (r.status !== "COMPLETED") continue
      if (["GOOD", "EXCELLENT"].includes(r.overallCondition ?? "")) conds.good++
      else if (r.overallCondition === "FAIR") conds.fair++
      else if (r.overallCondition === "POOR") conds.poor++
      else if (r.overallCondition === "DAMAGED") conds.damaged++
      else if (r.overallCondition === "NOT_OPERATIONAL") conds.notOperational++
      if (r.maintenanceRequired) conds.maintenance++
      if (r.replacementRequired) conds.replacement++
    }
    const cons = { available: 0, outOfStock: 0, notInspected: 0 }
    for (const r of detail.consumableRecords) {
      if (r.availability === "AVAILABLE") cons.available++
      else if (r.availability === "OUT_OF_STOCK") cons.outOfStock++
      else cons.notInspected++
    }
    const obs = {
      missingEquipment: detail.observations.filter((o) => o.type === "MISSING_EQUIPMENT").length,
      additionalEquipment: detail.observations.filter((o) => ["ADDITIONAL_EQUIPMENT", "UNREGISTERED_EQUIPMENT"].includes(o.type)).length,
      missingConsumables: detail.observations.filter((o) => o.type === "MISSING_CONSUMABLE").length,
      other: detail.observations.filter((o) => ["OTHER", "LOCATION_ISSUE", "UNREGISTERED_PRODUCT", "ADDITIONAL_CONSUMABLE"].includes(o.type)).length,
    }
    const photosCount =
      detail.equipmentRecords.reduce((s, r) => s + r.photos.length, 0) +
      detail.consumableRecords.reduce((s, r) => s + r.photos.length, 0) +
      detail.observations.reduce((s, o) => s + o.photos.length, 0)
    return { conds, cons, obs, photosCount }
  }, [detail])

  const expected = detail.expectedEquipment.length + detail.expectedConsumables.length
  const done = eqDone + conDone
  const incomplete = done < expected
  const unitsTotal = detail.expectedEquipment.reduce((s, e) => s + e.quantity, 0)

  return (
    <div className="space-y-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t("Inspection summary")}</CardTitle>
          <CardDescription className="text-xs">{detail.inspection.title} · {fmtDate(detail.inspection.scheduledDate)}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 space-y-4 text-sm">
          <div>
            <div className="flex items-center justify-between text-xs mb-1"><span className="font-medium">{t("Location progress")}</span><span className="tabular-nums text-muted-foreground">{done}/{expected} ({progressPct}%)</span></div>
            <Progress value={progressPct} className="h-2" />
            {incomplete && <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1"><CircleAlert className="h-3.5 w-3.5" />{t("There are pending locations/evaluations — submission is blocked until they are completed.")}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-3 space-y-1.5 text-xs">
              <p className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">{t("Equipment summary")}</p>
              <p className="flex justify-between"><span>{t("Registered equipment")}</span><strong className="tabular-nums">{unitsTotal} ({detail.expectedEquipment.length} {t("dispensers").toLowerCase()})</strong></p>
              <p className="flex justify-between"><span>{t("Equipment inspected")}</span><strong className="tabular-nums">{eqDone}/{detail.expectedEquipment.length}</strong></p>
              <p className="flex justify-between"><span>{t("Good condition")}</span><strong className="tabular-nums text-emerald-600">{stats.conds.good}</strong></p>
              <p className="flex justify-between"><span>{t("Fair condition")}</span><strong className="tabular-nums text-amber-600">{stats.conds.fair}</strong></p>
              <p className="flex justify-between"><span>{t("Poor condition")}</span><strong className="tabular-nums text-orange-600">{stats.conds.poor}</strong></p>
              <p className="flex justify-between"><span>{t("Damaged")}</span><strong className="tabular-nums text-rose-600">{stats.conds.damaged}</strong></p>
              <p className="flex justify-between"><span>{t("Not operational")}</span><strong className="tabular-nums text-rose-600">{stats.conds.notOperational}</strong></p>
              <p className="flex justify-between"><span>{t("Maintenance required")}</span><strong className="tabular-nums">{stats.conds.maintenance}</strong></p>
              <p className="flex justify-between"><span>{t("Replacement required")}</span><strong className="tabular-nums">{stats.conds.replacement}</strong></p>
            </div>
            <div className="rounded-lg border p-3 space-y-1.5 text-xs">
              <p className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">{t("Consumables summary")}</p>
              <p className="flex justify-between"><span>{t("Expected products")}</span><strong className="tabular-nums">{detail.expectedConsumables.length}</strong></p>
              <p className="flex justify-between"><span>{t("Products inspected")}</span><strong className="tabular-nums">{conDone}</strong></p>
              <p className="flex justify-between"><span>{t("Available")}</span><strong className="tabular-nums text-teal-600">{stats.cons.available}</strong></p>
              <p className="flex justify-between"><span>{t("Out of Stock")}</span><strong className="tabular-nums text-rose-600">{stats.cons.outOfStock}</strong></p>
              <p className="flex justify-between"><span>{t("Not Inspected")}</span><strong className="tabular-nums">{stats.cons.notInspected}</strong></p>
              <p className="pt-2 font-semibold text-xs uppercase tracking-wide text-muted-foreground">{t("Observations")}</p>
              <p className="flex justify-between"><span>{t("Total observations")}</span><strong className="tabular-nums">{detail.observations.length}</strong></p>
              <p className="flex justify-between"><span>{t("Missing equipment")}</span><strong className="tabular-nums">{stats.obs.missingEquipment}</strong></p>
              <p className="flex justify-between"><span>{t("Additional / unregistered")}</span><strong className="tabular-nums">{stats.obs.additionalEquipment}</strong></p>
              <p className="flex justify-between"><span>{t("Missing consumables")}</span><strong className="tabular-nums">{stats.obs.missingConsumables}</strong></p>
            </div>
          </div>

          <p className="flex justify-between border-t pt-3 text-xs"><span className="flex items-center gap-1.5"><Camera className="h-3.5 w-3.5" />{t("Total uploaded photographs")}</span><strong className="tabular-nums">{stats.photosCount}</strong></p>
        </CardContent>
      </Card>

      {!readOnly && (
        <div className="flex flex-col gap-2">
          <Button variant="outline" onClick={onDraft} disabled={busy} className="min-h-11">
            <Save className="h-4 w-4 mr-2" />{t("Save as Draft")}
          </Button>
          <Button onClick={onSubmit} disabled={busy || incomplete} className="min-h-11">
            <Send className="h-4 w-4 mr-2" />{t("Submit Inspection")}
          </Button>
          {incomplete && <p className="text-xs text-muted-foreground text-center">{t("Complete all dispensers and consumables to enable submission.")}</p>}
        </div>
      )}
      {readOnly && (
        <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground flex items-center gap-2">
          <Circle className="h-3.5 w-3.5" />
          {t("Read-only: the inspection was submitted and is now in the Supervisor review workflow.")}
        </div>
      )}
    </div>
  )
}
