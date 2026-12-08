"use client"

import { useMemo, useState } from "react"
import {
  Boxes, Plus, Search, Pencil, Trash2, Eye, RefreshCw, Hash, Tag,
  Layers, MapPin, Building2, Package, Settings2, PackageCheck,
  ChevronRight, X, Activity, CalendarDays, ClipboardList,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import {
  StatusBadge, KpiCard, SectionTitle, EmptyState, fmtDate,
} from "@/components/shared"
import { usePermissions } from "@/hooks/use-permissions"
import { useApi, useCreate, useUpdate, useDelete } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import { useNav } from "@/lib/nav-store"
import { cn } from "@/lib/utils"

// ============================================================
// Types — mirror the API payloads
// ============================================================

interface DispenserCatalogItem {
  id: string
  code: string
  name: string
  category: string
  activationType: string
  createdAt: string
  installationsCount: number
  consumables: { id: string; code: string; name: string; category: string }[]
}

interface ConsumableCatalogItem {
  id: string
  code: string
  name: string
  category: string
  createdAt: string
  dispensersCount: number
  consumptionRecords: number
  dispensers: { id: string; code: string; name: string; category: string }[]
}

interface InstalledEquipmentLocation {
  id: string
  name: string
  code: string
  city: string | null
  facilityType: string
  status: string
}

interface InstalledEquipmentItem {
  id: string
  dispenserId: string
  locationId: string
  quantity: number
  notes: string | null
  createdAt: string
  updatedAt: string
  dispenser: {
    id: string
    code: string
    name: string
    category: string
    activationType: string
    createdAt: string
  }
  location: InstalledEquipmentLocation
  _count?: { consumption: number }
}

interface EquipmentDetail extends InstalledEquipmentItem {
  dispenser: {
    id: string
    code: string
    name: string
    category: string
    activationType: string
    createdAt: string
  }
  location: InstalledEquipmentLocation
  consumption: MonthlyConsumptionEntry[]
  compatibleConsumables: { id: string; code: string; name: string; category: string }[]
}

interface MonthlyConsumptionEntry {
  id: string
  installedEquipmentId: string
  consumableId: string | null
  locationId: string | null
  year: number
  jan: number; feb: number; mar: number; apr: number; may: number; jun: number
  jul: number; aug: number; sep: number; oct: number; nov: number; dec: number
  consumable?: { id: string; code: string; name: string; category: string } | null
  location?: { id: string; name: string; code: string } | null
}

interface LocationListItem {
  id: string
  name: string
  code: string
  city?: string | null
  facilityType: string
  status: string
}

// ============================================================
// Constants & helpers
// ============================================================

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const

const MONTH_KEYS: (keyof MonthlyConsumptionEntry)[] = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
]

// Rotate category badges through the permitted accent palette
// (no indigo / blue). Stable hash from the string so the same
// category always renders in the same colour.
const CATEGORY_ACCENTS = [
  "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
]

function categoryAccent(name: string): string {
  if (!name) return CATEGORY_ACCENTS[0]
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return CATEGORY_ACCENTS[h % CATEGORY_ACCENTS.length]
}

function CategoryBadge({ name }: { name: string }) {
  if (!name) return <span className="text-xs text-muted-foreground">—</span>
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        categoryAccent(name)
      )}
    >
      {name}
    </span>
  )
}

function sumYear(row: MonthlyConsumptionEntry): number {
  return MONTH_KEYS.reduce((s, k) => s + (Number(row[k]) || 0), 0)
}

// ============================================================
// Main module
// ============================================================
export function EquipmentModule() {
  const { t } = useAppI18n()
  const [tab, setTab] = useState<"installed" | "dispensers" | "consumables">("installed")

  // Catalogue counts for the two selector labels (shared cache keys with the
  // catalog tabs — no extra network requests).
  const { data: dispenserCatalog } = useApi<DispenserCatalogItem[]>(["dispensers"], "/api/dispensers")
  const { data: consumableCatalog } = useApi<ConsumableCatalogItem[]>(["consumables"], "/api/consumables")

  return (
    <div className="space-y-6">
      <SectionTitle
        title={t("Equipment & Inventory")}
        description={t("Hygiene dispenser catalog, consumable compatibility and field-installed equipment at customer locations.")}
      />

      {/* Two catalogue labels — click one to open its full catalogue */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setTab("installed")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
            tab === "installed"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-muted-foreground hover:bg-muted",
          )}
        >
          <Boxes className="h-4 w-4" />
          {t("Installed Equipment")}
        </button>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTab("dispensers")}
            aria-pressed={tab === "dispensers"}
            className={cn(
              "flex items-center gap-4 rounded-xl border p-4 text-left transition-all",
              tab === "dispensers"
                ? "border-primary ring-2 ring-primary/30 bg-primary/5"
                : "border-border bg-card hover:border-primary/40 hover:bg-muted/40",
            )}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
              <Layers className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Dispensadores</span>
              <span className="block text-xs text-muted-foreground">Catálogo D01–D27 · {dispenserCatalog?.length ?? 0} tipos</span>
            </span>
            <ChevronRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", tab === "dispensers" && "rotate-90 text-primary")} />
          </button>

          <button
            type="button"
            onClick={() => setTab("consumables")}
            aria-pressed={tab === "consumables"}
            className={cn(
              "flex items-center gap-4 rounded-xl border p-4 text-left transition-all",
              tab === "consumables"
                ? "border-primary ring-2 ring-primary/30 bg-primary/5"
                : "border-border bg-card hover:border-primary/40 hover:bg-muted/40",
            )}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
              <Package className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Consumíveis</span>
              <span className="block text-xs text-muted-foreground">Catálogo C01–C19 · {consumableCatalog?.length ?? 0} itens</span>
            </span>
            <ChevronRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", tab === "consumables" && "rotate-90 text-primary")} />
          </button>
        </div>
      </div>

      {tab === "installed" && <div className="space-y-4"><InstalledEquipmentTab /></div>}
      {tab === "dispensers" && <div className="space-y-4"><DispenserCatalogTab /></div>}
      {tab === "consumables" && <div className="space-y-4"><ConsumableCatalogTab /></div>}
    </div>
  )
}

// ============================================================
// Tab 1 — Installed Equipment
// ============================================================
function InstalledEquipmentTab() {
  const { can } = usePermissions()
  const { t } = useAppI18n()
  const { goToLocation } = useNav()
  const canManage = can("equipment:manage")

  const [q, setQ] = useState("")
  const [locationId, setLocationId] = useState<string>("ALL")
  const [category, setCategory] = useState<string>("ALL")

  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<InstalledEquipmentItem | null>(null)
  const [detailTarget, setDetailTarget] = useState<InstalledEquipmentItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<InstalledEquipmentItem | null>(null)

  // Lookup data for filters + form
  const { data: locations } = useApi<LocationListItem[]>(["locations"], "/api/locations")
  const { data: dispensers } = useApi<DispenserCatalogItem[]>(["dispensers"], "/api/dispensers")

  // Categories derived from dispensers
  const categories = useMemo(() => {
    const set = new Set<string>()
    dispensers?.forEach((d) => set.add(d.category))
    return Array.from(set).sort()
  }, [dispensers])

  // Build the equipment list query string
  const params = new URLSearchParams({
    q,
    locationId: locationId === "ALL" ? "" : locationId,
    category: category === "ALL" ? "" : category,
  })
  const listKey = ["equipment", q, locationId, category]
  const { data, isLoading, refetch, isFetching } = useApi<InstalledEquipmentItem[]>(
    listKey,
    `/api/equipment?${params.toString()}`
  )

  const createMut = useCreate<InstalledEquipmentItem>("/api/equipment", [
    ["equipment"],
    ["dispensers"],
  ])
  const updateMut = useUpdate<InstalledEquipmentItem>("/api/equipment", [["equipment"]])
  const deleteMut = useDelete("/api/equipment", [["equipment"], ["dispensers"]])

  const equipment = data ?? []

  // Group installed equipment by client (location) — click a client to expand
  const [openClientId, setOpenClientId] = useState<string | null>(null)
  const clientGroups = useMemo(() => {
    const map = new Map<string, { name: string; city?: string | null; items: InstalledEquipmentItem[]; units: number; types: Set<string> }>()
    for (const e of equipment) {
      let g = map.get(e.locationId)
      if (!g) {
        g = { name: e.location.name, city: e.location.city, items: [], units: 0, types: new Set() }
        map.set(e.locationId, g)
      }
      g.items.push(e)
      g.units += e.quantity || 0
      g.types.add(e.dispenser.code)
    }
    return Array.from(map.entries()).sort((a, b) => a[1].name.localeCompare(b[1].name))
  }, [equipment])

  // KPI computations
  const totalUnits = equipment.reduce((s, e) => s + (e.quantity || 0), 0)
  const totalLocations = new Set(equipment.map((e) => e.locationId)).size
  const dispenserTypesInUse = new Set(equipment.map((e) => e.dispenserId)).size
  const avgUnitsPerLoc = totalLocations > 0 ? Math.round(totalUnits / totalLocations) : 0

  const handleSubmit = (formData: EquipmentFormValues) => {
    const payload = {
      dispenserId: formData.dispenserId,
      locationId: formData.locationId,
      quantity: Number(formData.quantity) || 1,
      notes: formData.notes,
    }
    if (editTarget) {
      updateMut.mutate(
        { id: editTarget.id, data: payload },
        { onSuccess: () => { setAddOpen(false); setEditTarget(null) } }
      )
    } else {
      createMut.mutate(payload, { onSuccess: () => setAddOpen(false) })
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMut.mutate(deleteTarget.id, {
      onSuccess: () => {
        if (detailTarget?.id === deleteTarget.id) setDetailTarget(null)
        setDeleteTarget(null)
      },
    })
  }

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard
          title={t("Total Equipment Units")}
          value={totalUnits.toLocaleString()}
          icon={Boxes}
          accent="teal"
          hint={t("Sum of quantities across all records")}
        />
        <KpiCard
          title={t("Total Locations")}
          value={totalLocations}
          icon={MapPin}
          accent="emerald"
          hint={t("With installed equipment")}
        />
        <KpiCard
          title={t("Dispenser Types in Use")}
          value={dispenserTypesInUse}
          icon={Layers}
          accent="violet"
          hint={t("Distinct catalog types")}
        />
        <KpiCard
          title={t("Avg Units / Location")}
          value={avgUnitsPerLoc}
          icon={Activity}
          accent="amber"
          hint={t("Mean deployment density")}
        />
      </div>

      {/* Filters + actions */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Search")}</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("Dispenser or location...")}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Location")}</Label>
              <Select value={locationId} onValueChange={setLocationId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("All locations")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("All locations")}</SelectItem>
                  {locations?.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name} ({l.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Dispenser category")}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("All categories")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("All categories")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
                {t("Refresh")}
              </Button>
              {canManage && (
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => { setEditTarget(null); setAddOpen(true) }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t("Add Equipment")}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Installed equipment grouped by client — click a client to expand */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("Installed Equipment")}</CardTitle>
          <CardDescription className="text-xs">
            {clientGroups.length} clientes · {equipment.length} registos — clique num cliente para ver o equipamento instalado
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : clientGroups.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title={t("No equipment installed")}
              description={t("Adjust filters or add new equipment at a location.")}
            />
          ) : (
            <div className="max-h-[32rem] overflow-y-auto">
              {clientGroups.map(([locId, g]) => {
                const open = openClientId === locId
                return (
                  <div key={locId} className="border-b last:border-b-0">
                    <button
                      type="button"
                      onClick={() => setOpenClientId(open ? null : locId)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
                    >
                      <ChevronRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-90 text-primary")} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{g.name}</p>
                        {g.city && <p className="text-xs text-muted-foreground">{g.city}</p>}
                      </div>
                      <span className="hidden sm:inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{g.types.size} tipos</span>
                      <span className="inline-flex rounded-md bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">{g.units} unidades</span>
                    </button>
                    {open && (
                      <div className="border-t bg-muted/20 px-4 py-4">
                        <div className="overflow-x-auto rounded-md border bg-background">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-28">Tipo</TableHead>
                                <TableHead>{t("Dispenser")}</TableHead>
                                <TableHead className="w-16">{t("Code")}</TableHead>
                                <TableHead>{t("Category")}</TableHead>
                                <TableHead>{t("Location")}</TableHead>
                                <TableHead className="text-right">{t("Quantity")}</TableHead>
                                <TableHead>{t("Activation")}</TableHead>
                                {canManage && <TableHead className="w-28 text-right">{t("Actions")}</TableHead>}
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {g.items.map((e) => (
                                <TableRow
                                  key={e.id}
                                  className="cursor-pointer hover:bg-muted/50"
                                  onClick={() => setDetailTarget(e)}
                                >
                                  <TableCell>
                                    <span className="inline-flex items-center rounded-md bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                                      <Boxes className="mr-1 h-3 w-3" />
                                      Dispensador
                                    </span>
                                  </TableCell>
                                  <TableCell className="font-medium">{e.dispenser.name}</TableCell>
                                  <TableCell>
                                    <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                                      <Hash className="h-3 w-3" />
                                      {e.dispenser.code}
                                    </span>
                                  </TableCell>
                                  <TableCell><CategoryBadge name={e.dispenser.category} /></TableCell>
                                  <TableCell>
                                    <div className="flex flex-col">
                                      <span className="text-sm">{e.location.name}</span>
                                      {e.location.city && (
                                        <span className="text-xs text-muted-foreground">{e.location.city}</span>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right font-mono font-semibold">{e.quantity}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{e.dispenser.activationType}</TableCell>
                                  {canManage && (
                                    <TableCell className="text-right" onClick={(ev) => ev.stopPropagation()}>
                                      <div className="flex items-center justify-end gap-1">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() => setDetailTarget(e)}
                                          title={t("View details")}
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() => { setEditTarget(e); setAddOpen(true) }}
                                          title={t("Edit")}
                                        >
                                          <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                          onClick={() => setDeleteTarget(e)}
                                          title={t("Remove")}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </TableCell>
                                  )}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit dialog */}
      <EquipmentFormDialog
        open={addOpen}
        onOpenChange={(o) => { setAddOpen(o); if (!o) setEditTarget(null) }}
        editTarget={editTarget}
        dispensers={dispensers ?? []}
        locations={locations ?? []}
        onSubmit={handleSubmit}
        submitting={createMut.isPending || updateMut.isPending}
      />

      {/* Detail dialog */}
      <EquipmentDetailDialog
        target={detailTarget}
        onOpenChange={(o) => { if (!o) setDetailTarget(null) }}
        onEdit={(e) => { setDetailTarget(null); setEditTarget(e); setAddOpen(true) }}
        onDelete={(e) => { setDetailTarget(null); setDeleteTarget(e) }}
        canManage={canManage}
        goToLocation={goToLocation}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Remove equipment?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This will permanently delete")}{" "}
              <span className="font-semibold">{deleteTarget?.dispenser.name}</span>
              {" "}({deleteTarget?.quantity} {t("units")}) {t("from")}{" "}
              <span className="font-semibold">{deleteTarget?.location.name}</span>.{" "}
              {t("Its monthly consumption history will also be removed.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {t("Remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ============================================================
// Equipment form dialog (Add / Edit)
// ============================================================
interface EquipmentFormValues {
  dispenserId: string
  locationId: string
  quantity: string
  notes: string
}

const EMPTY_FORM: EquipmentFormValues = {
  dispenserId: "",
  locationId: "",
  quantity: "1",
  notes: "",
}

function EquipmentFormDialog({
  open, onOpenChange, editTarget, dispensers, locations, onSubmit, submitting,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editTarget: InstalledEquipmentItem | null
  dispensers: DispenserCatalogItem[]
  locations: LocationListItem[]
  onSubmit: (data: EquipmentFormValues) => void
  submitting: boolean
}) {
  const { t } = useAppI18n()
  const [form, setForm] = useState<EquipmentFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof EquipmentFormValues, string>>>({})
  const [syncedId, setSyncedId] = useState<string | null>(null)

  // Sync form when the dialog opens / edit target changes
  if (open && editTarget && syncedId !== editTarget.id) {
    setForm({
      dispenserId: editTarget.dispenserId,
      locationId: editTarget.locationId,
      quantity: String(editTarget.quantity),
      notes: editTarget.notes ?? "",
    })
    setErrors({})
    setSyncedId(editTarget.id)
  } else if (open && !editTarget && syncedId !== null) {
    setForm(EMPTY_FORM)
    setErrors({})
    setSyncedId(null)
  } else if (!open && syncedId !== null) {
    setSyncedId(null)
  }

  const handleSubmit = () => {
    const errs: Partial<Record<keyof EquipmentFormValues, string>> = {}
    if (!form.dispenserId) errs.dispenserId = t("Select a dispenser")
    if (!form.locationId) errs.locationId = t("Select a location")
    const qty = Number(form.quantity)
    if (!Number.isFinite(qty) || qty < 1) errs.quantity = t("Must be ≥ 1")
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    onSubmit(form)
  }

  const selectedDispenser = dispensers.find((d) => d.id === form.dispenserId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editTarget ? t("Edit Equipment") : t("Add Installed Equipment")}</DialogTitle>
          <DialogDescription>
            {editTarget
              ? t("Update the dispenser, location, quantity or notes.")
              : t("Register a dispenser installation at a customer location.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="dispenserId">
              {t("Dispenser")} <span className="text-rose-600">*</span>
            </Label>
            <Select
              value={form.dispenserId}
              onValueChange={(v) => setForm((f) => ({ ...f, dispenserId: v }))}
            >
              <SelectTrigger id="dispenserId">
                <SelectValue placeholder={t("Select dispenser type")} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {dispensers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    <span className="font-mono text-xs text-muted-foreground mr-2">{d.code}</span>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.dispenserId && (
              <p className="text-xs text-rose-600">{errors.dispenserId}</p>
            )}
            {selectedDispenser && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <CategoryBadge name={selectedDispenser.category} />
                <Badge variant="outline" className="text-xs">
                  <Settings2 className="h-3 w-3 mr-1" />
                  {selectedDispenser.activationType}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <PackageCheck className="h-3 w-3 mr-1" />
                  {selectedDispenser.consumables.length} {t("compatible")}
                </Badge>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="locationId">
              {t("Location")} <span className="text-rose-600">*</span>
            </Label>
            <Select
              value={form.locationId}
              onValueChange={(v) => setForm((f) => ({ ...f, locationId: v }))}
            >
              <SelectTrigger id="locationId">
                <SelectValue placeholder={t("Select customer location")} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name} {l.city ? `— ${l.city}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.locationId && (
              <p className="text-xs text-rose-600">{errors.locationId}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quantity">
                {t("Quantity")} <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
              {errors.quantity && (
                <p className="text-xs text-rose-600">{errors.quantity}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Type preview")}</Label>
              <div className="flex items-center h-9 text-sm text-muted-foreground">
                {selectedDispenser
                  ? `${selectedDispenser.code} — ${selectedDispenser.name}`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">{t("Notes")}</Label>
            <Textarea
              id="notes"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder={t("Optional installation notes (location within facility, mounting, etc.)")}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? t("Saving...") : editTarget ? t("Save changes") : t("Add equipment")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================
// Equipment detail dialog
// ============================================================
function EquipmentDetailDialog({
  target, onOpenChange, onEdit, onDelete, canManage, goToLocation,
}: {
  target: InstalledEquipmentItem | null
  onOpenChange: (open: boolean) => void
  onEdit: (e: InstalledEquipmentItem) => void
  onDelete: (e: InstalledEquipmentItem) => void
  canManage: boolean
  goToLocation: (id: string) => void
}) {
  const { t } = useAppI18n()
  const { data, isLoading, isFetching } = useApi<EquipmentDetail | null>(
    ["equipment", target?.id ?? ""],
    `/api/equipment/${target?.id ?? ""}`,
    !!target
  )

  const open = !!target
  const detail = data ?? null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            {target && (
              <>
                <span className="font-mono text-xs text-muted-foreground bg-muted rounded px-1.5 py-0.5">
                  {target.dispenser.code}
                </span>
                <span className="truncate">{target.dispenser.name}</span>
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {t("Installed at")} <span className="font-medium text-foreground">{target?.location.name}</span>
            {" "}· {target?.quantity} {t("unit(s)")}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !detail ? (
          <EmptyState icon={Boxes} title={t("Equipment not found")} />
        ) : (
          <div className="overflow-y-auto pr-1 -mr-1 space-y-4">
            {/* Header card — dispenser info */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300">
                      <Boxes className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold leading-tight">{detail.dispenser.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{detail.dispenser.code}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <CategoryBadge name={detail.dispenser.category} />
                    <Badge variant="outline" className="text-xs">
                      <Settings2 className="h-3 w-3 mr-1" />
                      {detail.dispenser.activationType}
                    </Badge>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <InfoTile label={t("Quantity")} value={String(detail.quantity)} />
                  <InfoTile
                    label={t("Location")}
                    value={detail.location.name}
                    hint={detail.location.city ?? undefined}
                    action={canManage ? () => goToLocation(detail.locationId) : undefined}
                  />
                  <InfoTile label={t("Facility")} value={detail.location.facilityType} />
                  <InfoTile label={t("Installed")} value={fmtDate(detail.createdAt)} />
                </div>
                {detail.notes && (
                  <>
                    <Separator />
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">{t("Notes")}</p>
                      <p className="text-sm whitespace-pre-wrap">{detail.notes}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Compatible consumables */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-emerald-600" />
                  {t("Compatible Consumables")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {detail.compatibleConsumables.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">
                    {t("This dispenser has no registered consumables (e.g. electric hand dryers).")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {detail.compatibleConsumables.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-2 rounded-md border bg-muted/30 px-2.5 py-1.5"
                      >
                        <span className="font-mono text-xs text-muted-foreground">{c.code}</span>
                        <span className="text-sm">{c.name}</span>
                        <CategoryBadge name={c.category} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Consumption history */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-amber-600" />
                  {t("Monthly Consumption History")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {detail.consumption.length} {t("record(s) — per consumable per year")}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {detail.consumption.length === 0 ? (
                  <EmptyState
                    icon={CalendarDays}
                    title={t("No consumption recorded")}
                    description={t("Monthly consumption tracking will appear here once visits start reporting usage.")}
                  />
                ) : (
                  <div className="max-h-64 overflow-y-auto rounded-md border">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                          <TableHead>{t("Year")}</TableHead>
                          <TableHead>{t("Consumable")}</TableHead>
                          {MONTHS.map((m) => (
                            <TableHead key={m} className="text-center text-xs px-2">{t(m)}</TableHead>
                          ))}
                          <TableHead className="text-right">{t("Total")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detail.consumption.map((row) => {
                          const total = sumYear(row)
                          return (
                            <TableRow key={row.id}>
                              <TableCell className="font-mono text-xs">{row.year}</TableCell>
                              <TableCell>
                                {row.consumable ? (
                                  <div className="flex flex-col">
                                    <span className="text-sm">
                                      <span className="font-mono text-xs text-muted-foreground mr-1">{row.consumable.code}</span>
                                      {row.consumable.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{row.consumable.category}</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              {MONTH_KEYS.map((k) => {
                                const v = Number(row[k]) || 0
                                return (
                                  <TableCell key={k} className="text-center font-mono text-xs px-2">
                                    {v > 0 ? v : <span className="text-muted-foreground/40">·</span>}
                                  </TableCell>
                                )
                              })}
                              <TableCell className="text-right font-mono font-semibold">{total}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <DialogFooter className="gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {isFetching && <RefreshCw className="h-3 w-3 animate-spin" />}
          </div>
          <div className="flex-1" />
          {canManage && target && (
            <>
              <Button variant="outline" size="sm" onClick={() => onEdit(target)}>
                <Pencil className="h-4 w-4 mr-1.5" />
                {t("Edit")}
              </Button>
              <Button variant="outline" size="sm" className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40" onClick={() => onDelete(target)}>
                <Trash2 className="h-4 w-4 mr-1.5" />
                {t("Remove")}
              </Button>
            </>
          )}
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-1" />
            {t("Close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function InfoTile({
  label, value, hint, action,
}: {
  label: string
  value: string
  hint?: string
  action?: () => void
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      {action ? (
        <button
          onClick={action}
          className="text-sm font-medium hover:underline inline-flex items-center gap-1"
        >
          {value}
          <ChevronRight className="h-3 w-3" />
        </button>
      ) : (
        <p className="text-sm font-medium">{value}</p>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

// ============================================================
// Tab 2 — Dispenser Catalog
// ============================================================
function DispenserCatalogTab() {
  const { t } = useAppI18n()
  const [category, setCategory] = useState<string>("ALL")

  const { data, isLoading, refetch, isFetching } = useApi<DispenserCatalogItem[]>(
    ["dispensers"],
    "/api/dispensers"
  )

  const dispensers = data ?? []
  const categories = useMemo(
    () => Array.from(new Set(dispensers.map((d) => d.category))).sort(),
    [dispensers]
  )

  const filtered = category === "ALL"
    ? dispensers
    : dispensers.filter((d) => d.category === category)

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KpiCard
          title={t("Total Dispenser Types")}
          value={dispensers.length}
          icon={Layers}
          accent="teal"
          hint={t("D01 - D27 catalog")}
        />
        <KpiCard
          title={t("Categories")}
          value={categories.length}
          icon={Tag}
          accent="violet"
          hint={t("Functional groups")}
        />
        <KpiCard
          title={t("Compatible Consumables")}
          value={dispensers.reduce((s, d) => s + d.consumables.length, 0)}
          icon={PackageCheck}
          accent="emerald"
          hint={t("Compatibility links")}
        />
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label className="text-xs whitespace-nowrap">{t("Category:")}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={t("All categories")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("All categories")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1" />
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
              {t("Refresh")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Card grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Layers} title={t("No dispensers")} description={t("No dispensers match the selected category.")} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((d) => (
            <DispenserCard key={d.id} dispenser={d} />
          ))}
        </div>
      )}
    </div>
  )
}

function DispenserCard({ dispenser }: { dispenser: DispenserCatalogItem }) {
  const { t } = useAppI18n()
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300">
              <Boxes className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm leading-tight truncate">{dispenser.name}</CardTitle>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">{dispenser.code}</p>
            </div>
          </div>
          <CategoryBadge name={dispenser.category} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Settings2 className="h-3.5 w-3.5" />
            {dispenser.activationType}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" />
            {dispenser.installationsCount} {t("installation(s)")}
          </span>
        </div>

        <Separator />

        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
            <PackageCheck className="h-3.5 w-3.5" />
            {t("Compatible Consumables")} ({dispenser.consumables.length})
          </p>
          {dispenser.consumables.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              {t("No consumables (e.g. electric hand dryers)")}
            </p>
          ) : (
            <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
              {dispenser.consumables.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-muted-foreground shrink-0">{c.code}</span>
                  <span className="truncate flex-1">{c.name}</span>
                  <CategoryBadge name={c.category} />
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// Tab 3 — Consumable Catalog
// ============================================================
function ConsumableCatalogTab() {
  const { t } = useAppI18n()
  const [category, setCategory] = useState<string>("ALL")
  const [q, setQ] = useState("")

  const { data, isLoading, refetch, isFetching } = useApi<ConsumableCatalogItem[]>(
    ["consumables"],
    "/api/consumables"
  )

  const consumables = data ?? []
  const categories = useMemo(
    () => Array.from(new Set(consumables.map((c) => c.category))).sort(),
    [consumables]
  )

  const filtered = consumables.filter((c) => {
    if (category !== "ALL" && c.category !== category) return false
    if (q && !`${c.code} ${c.name}`.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <KpiCard
          title={t("Total Consumable Types")}
          value={consumables.length}
          icon={Package}
          accent="amber"
          hint={t("C01 - C19 catalog")}
        />
        <KpiCard
          title={t("Categories")}
          value={categories.length}
          icon={Tag}
          accent="orange"
          hint={t("Functional groups")}
        />
        <KpiCard
          title={t("Compatibility Links")}
          value={consumables.reduce((s, c) => s + c.dispensersCount, 0)}
          icon={Layers}
          accent="teal"
          hint={t("Consumable → Dispenser pairs")}
        />
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("Search by code or name...")}
                className="pl-8"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs whitespace-nowrap">{t("Category:")}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={t("All categories")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">{t("All categories")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
              {t("Refresh")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("Consumables")}</CardTitle>
          <CardDescription className="text-xs">
            {filtered.length} {t("of")} {consumables.length} {t("types — click a row for compatibility details")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Package} title={t("No consumables")} description={t("No consumables match the current filters.")} />
          ) : (
            <div className="max-h-96 overflow-y-auto rounded-md border mx-4 mb-4">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="w-20">{t("Code")}</TableHead>
                    <TableHead>{t("Name")}</TableHead>
                    <TableHead>{t("Category")}</TableHead>
                    <TableHead className="text-right">{t("Compatible Dispensers")}</TableHead>
                    <TableHead className="text-right">{t("Consumption Records")}</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <ConsumableRow key={c.id} consumable={c} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ConsumableRow({ consumable }: { consumable: ConsumableCatalogItem }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <TableRow
        className="cursor-pointer hover:bg-muted/50"
        onClick={() => consumable.dispensersCount > 0 && setExpanded((e) => !e)}
      >
        <TableCell>
          <span className="inline-flex items-center gap-1 font-mono text-xs">
            <Hash className="h-3 w-3 text-muted-foreground" />
            {consumable.code}
          </span>
        </TableCell>
        <TableCell className="font-medium">{consumable.name}</TableCell>
        <TableCell><CategoryBadge name={consumable.category} /></TableCell>
        <TableCell className="text-right">
          <span className="font-mono font-semibold">{consumable.dispensersCount}</span>
        </TableCell>
        <TableCell className="text-right text-muted-foreground font-mono">
          {consumable.consumptionRecords}
        </TableCell>
        <TableCell>
          {consumable.dispensersCount > 0 && (
            <ChevronRight
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform",
                expanded && "rotate-90"
              )}
            />
          )}
        </TableCell>
      </TableRow>
      {expanded && consumable.dispensersCount > 0 && (
        <TableRow className="bg-muted/30 hover:bg-muted/30">
          <TableCell colSpan={6} className="py-3">
            <div className="flex flex-wrap gap-2">
              {consumable.dispensers.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-1"
                >
                  <span className="font-mono text-xs text-muted-foreground">{d.code}</span>
                  <span className="text-xs">{d.name}</span>
                  <CategoryBadge name={d.category} />
                </div>
              ))}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}
