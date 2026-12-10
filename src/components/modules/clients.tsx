"use client"

import { Fragment, useMemo, useState } from "react"
import {
  RefreshCw, Search, Building2, Users, Boxes, Gauge, MapPin, Phone,
  ChevronDown, ChevronRight, ClipboardCheck, Wrench, Handshake, CreditCard, Package, AlertTriangle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { KpiCard, SectionTitle, EmptyState, fmtDate } from "@/components/shared"
import { useApi } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import { FACILITY_TYPES, complianceColor } from "@/lib/labels"
import type { ClientRow } from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * Spec §5 — Customer Management. Customers are the client sites (Location
 * entity): facilityType is the customer category, the supervisor is the
 * primary contact. Each row aggregates contracts (FOL / Rental derived from
 * active installations), installed equipment units, inspection compliance and
 * open defects — a 360° customer view.
 */

const CATEGORY_ICON: Record<string, typeof Building2> = {
  HOTEL: Building2,
  HOSPITAL: Wrench,
  RESTAURANT: Users,
  OFFICE: Building2,
  FACTORY: Boxes,
  KITCHEN: Boxes,
  OTHER: Package,
}

const CATEGORY_BADGE: Record<string, string> = {
  HOTEL: "bg-violet-100 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
  HOSPITAL: "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
  RESTAURANT: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  OFFICE: "bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  FACTORY: "bg-slate-100 text-slate-800 dark:bg-slate-950/40 dark:text-slate-300",
  KITCHEN: "bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300",
  OTHER: "bg-muted text-muted-foreground",
}

function ContractChip({ model, units }: { model: string; units: number }) {
  const isFOL = model === "FOL"
  const isRental = model === "RENTAL"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        isFOL && "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300",
        isRental && "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
        !isFOL && !isRental && "bg-muted text-muted-foreground",
      )}
      title={`${model} · ${units} ${isFOL ? "unidades" : "unidades"}`}
    >
      {isFOL ? <Handshake className="h-3 w-3" /> : isRental ? <CreditCard className="h-3 w-3" /> : <Package className="h-3 w-3" />}
      {isFOL ? "FOL" : isRental ? "Rental" : model}
      <span className="opacity-70">×{units}</span>
    </span>
  )
}

export function ClientsModule() {
  const { data, isLoading, refetch, isFetching } = useApi<ClientRow[]>(["clients"], "/api/clients")
  const { t } = useAppI18n()
  const [q, setQ] = useState("")
  const [category, setCategory] = useState("ALL")
  const [selected, setSelected] = useState<string | null>(null)

  const clients = useMemo(() => data ?? [], [data])

  const kpis = useMemo(() => {
    const cities = new Set(clients.map((c) => c.city).filter(Boolean))
    const units = clients.reduce((s, c) => s + c.equipmentUnits, 0)
    const scored = clients.filter((c) => c.avgCompliance != null)
    return {
      total: clients.length,
      cities: cities.size,
      units,
      avgCompliance: scored.length
        ? Math.round(scored.reduce((s, c) => s + (c.avgCompliance ?? 0), 0) / scored.length)
        : 0,
    }
  }, [clients])

  const categories = useMemo(
    () => Array.from(new Set(clients.map((c) => c.facilityType))).sort(),
    [clients],
  )

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return clients.filter(
      (c) =>
        (category === "ALL" || c.facilityType === category) &&
        (!term || `${c.name} ${c.code} ${c.city ?? ""} ${c.supervisorName ?? ""}`.toLowerCase().includes(term)),
    )
  }, [clients, q, category])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SectionTitle title={t("Customers")} description={t("Customer directory with contracts and equipment")} />
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <SectionTitle
        title={t("Customers")}
        description={t("Customer directory with contracts, equipment and compliance")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
            {t("Refresh")}
          </Button>
        }
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <KpiCard title={t("Total customers")} value={kpis.total} icon={Building2} accent="teal" hint={`${t("Active")}: ${clients.filter((c) => c.status === "ACTIVE").length}`} />
        <KpiCard title={t("Cities")} value={kpis.cities} icon={MapPin} accent="violet" hint={t("operational coverage")} />
        <KpiCard title={t("Installed equipment")} value={kpis.units} icon={Boxes} accent="amber" hint={t("active units on site")} />
        <KpiCard title={t("Average compliance")} value={`${kpis.avgCompliance}%`} icon={Gauge} accent={kpis.avgCompliance >= 85 ? "emerald" : kpis.avgCompliance >= 70 ? "amber" : "rose"} hint={t("weighted by inspections")} />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search customer, city or contact…")} className="pl-8" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory("ALL")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              category === "ALL" ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
            )}
          >
            {t("All categories")} <span className="opacity-70">· {clients.length}</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                category === cat ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              {FACILITY_TYPES[cat] ?? cat} <span className="opacity-70">· {clients.filter((c) => c.facilityType === cat).length}</span>
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6"><EmptyState title={t("No customers found")} description={t("No customer matches the current filters.")} icon={Building2} /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>{t("Customer")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("Category")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("Contact")}</TableHead>
                  <TableHead>{t("Contracts")}</TableHead>
                  <TableHead className="text-right">{t("Equipment")}</TableHead>
                  <TableHead className="hidden md:table-cell text-right">{t("Inspections")}</TableHead>
                  <TableHead className="hidden lg:table-cell text-right">{t("Open defects")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => {
                  const open = selected === c.id
                  const Icon = CATEGORY_ICON[c.facilityType] ?? Building2
                  return (
                    <Fragment key={c.id}>
                      <TableRow className="cursor-pointer" onClick={() => setSelected(open ? null : c.id)}>
                        <TableCell><Icon className="h-4 w-4 text-muted-foreground" /></TableCell>
                        <TableCell>
                          <div className="font-medium leading-tight">{c.name}</div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono">{c.code}</span>
                            {c.city && <span className="flex items-center gap-0.5"><MapPin className="h-3 w-3" />{c.city}</span>}
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", CATEGORY_BADGE[c.facilityType] ?? "bg-muted text-muted-foreground")}>
                            {FACILITY_TYPES[c.facilityType] ?? c.facilityType}
                          </span>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm">
                          {c.supervisorName ? (
                            <div>
                              <div className="leading-tight">{c.supervisorName}</div>
                              {c.supervisorPhone && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{c.supervisorPhone}</div>
                              )}
                            </div>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {c.contracts.length
                              ? c.contracts.map((k) => <ContractChip key={k.model} model={k.model} units={k.units} />)
                              : <span className="text-xs text-muted-foreground">—</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="font-semibold tabular-nums leading-tight">{c.equipmentUnits}</div>
                          <div className="text-xs text-muted-foreground">{c.dispenserTypes} {t("types").toLowerCase()}</div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className="inline-flex items-center gap-1 text-sm tabular-nums"><ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground" />{c.inspections}</span>
                            {c.avgCompliance != null && <span className={cn("text-sm font-semibold tabular-nums", complianceColor(c.avgCompliance))}>{c.avgCompliance}%</span>}
                          </div>
                          {c.lastInspection && <div className="text-xs text-muted-foreground">{t("Last")}: {fmtDate(c.lastInspection)}</div>}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-right">
                          {c.openDefects > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                              <AlertTriangle className="h-3 w-3" />{c.openDefects}
                            </span>
                          ) : <span className="text-xs text-muted-foreground">0</span>}
                        </TableCell>
                      </TableRow>
                      {open && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={8} className="bg-muted/40 p-0">
                            <div className="grid gap-4 p-4 md:grid-cols-3 text-sm">
                              <div>
                                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Identification")}</p>
                                <ul className="space-y-1 text-xs">
                                  <li><strong>{c.name}</strong> <span className="font-mono text-muted-foreground">({c.code})</span></li>
                                  {c.address && <li className="text-muted-foreground">{c.address}</li>}
                                  <li>{FACILITY_TYPES[c.facilityType] ?? c.facilityType}{c.city ? ` · ${c.city}` : ""}</li>
                                  <li className="text-muted-foreground">{t("Status")}: {c.status === "ACTIVE" ? t("Active") : c.status}</li>
                                </ul>
                              </div>
                              <div>
                                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Contracts by model")}</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {c.contracts.length
                                    ? c.contracts.map((k) => <ContractChip key={k.model} model={k.model} units={k.units} />)
                                    : <span className="text-xs text-muted-foreground">{t("No active equipment")}</span>}
                                </div>
                              </div>
                              <div>
                                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Operation")}</p>
                                <ul className="space-y-1 text-xs">
                                  <li>{t("Inspections performed")}: <strong>{c.inspections}</strong></li>
                                  <li>{t("Average compliance")}: <strong className={cn(c.avgCompliance != null && complianceColor(c.avgCompliance))}>{c.avgCompliance != null ? `${c.avgCompliance}%` : "—"}</strong></li>
                                  <li>{t("Open defects")}: <strong>{c.openDefects}</strong></li>
                                  <li>{t("Last inspection")}: {c.lastInspection ? fmtDate(c.lastInspection) : "—"}</li>
                                </ul>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
