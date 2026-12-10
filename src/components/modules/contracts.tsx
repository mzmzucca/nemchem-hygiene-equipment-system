"use client"

import { Fragment, useMemo, useState } from "react"
import {
  RefreshCw, Search, ScrollText, CreditCard, Handshake, Package, MapPin,
  ChevronDown, ChevronRight, CalendarDays, ShieldCheck, Wrench, Boxes,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { KpiCard, SectionTitle, EmptyState, StatusBadge, fmtDate } from "@/components/shared"
import { useApi } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import type { ContractRow } from "@/lib/types"
import { cn } from "@/lib/utils"

/**
 * Spec §6 — Contract Management. Contracts are derived from active
 * installations grouped by customer × contractModel (FOL / RENTAL /
 * DIRECT_PURCHASE), so every contract automatically carries its
 * contract-items relationship (equipment list). No financial values are
 * invented; monthly value appears once real contract data is imported.
 */

const MODEL_BADGE: Record<string, string> = {
  FOL: "bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300",
  RENTAL: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  DIRECT_PURCHASE: "bg-violet-100 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
}
const MODEL_LABEL: Record<string, string> = {
  FOL: "FOL — Free On Loan",
  RENTAL: "Rental",
  DIRECT_PURCHASE: "Compra Direta",
  OTHER: "Outro",
  MIXED: "Misto",
}

const OWNERSHIP_LABEL: Record<string, string> = {
  NENCHEM_OWNED: "NemChem",
  CLIENT_OWNED: "Cliente",
  THIRD_PARTY_OWNED: "Terceiros",
  MIXED: "Misto",
}

const MAINT_LABEL: Record<string, string> = {
  NENCHEM: "NemChem",
  CLIENT: "Cliente",
  THIRD_PARTY: "Terceiros",
  MIXED: "Misto",
}

function conditionBar(c: ContractRow) {
  const total = c.conditions.good + c.conditions.fair + c.conditions.poor + c.conditions.critical || 1
  return (
    <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-muted" title={`${c.conditions.good} bom · ${c.conditions.fair} regular · ${c.conditions.poor} mau · ${c.conditions.critical} crítico`}>
      <div className="bg-emerald-500" style={{ width: `${(c.conditions.good / total) * 100}%` }} />
      <div className="bg-amber-500" style={{ width: `${(c.conditions.fair / total) * 100}%` }} />
      <div className="bg-orange-500" style={{ width: `${(c.conditions.poor / total) * 100}%` }} />
      <div className="bg-rose-500" style={{ width: `${(c.conditions.critical / total) * 100}%` }} />
    </div>
  )
}

export function ContractsModule() {
  const { data, isLoading, refetch, isFetching } = useApi<{ contracts: ContractRow[]; split: { fol: number; rental: number; directPurchase: number; other: number; unitsFOL: number; unitsRental: number } }>(["contracts"], "/api/contracts")
  const { t } = useAppI18n()
  const [q, setQ] = useState("")
  const [modelFilter, setModelFilter] = useState("ALL")
  const [selected, setSelected] = useState<string | null>(null)

  const contracts = data?.contracts ?? []
  const split = data?.split

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return contracts.filter(
      (c) =>
        (modelFilter === "ALL" || c.model === modelFilter) &&
        (!term || `${c.code} ${c.clientName} ${c.city ?? ""}`.toLowerCase().includes(term)),
    )
  }, [contracts, q, modelFilter])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SectionTitle title={t("Contracts")} description={t("FOL and Rental agreements per customer")} />
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  const chips = [
    { key: "ALL", label: t("All"), count: contracts.length },
    { key: "FOL", label: "FOL", count: split?.fol ?? 0 },
    { key: "RENTAL", label: t("Rental"), count: split?.rental ?? 0 },
    { key: "DIRECT_PURCHASE", label: t("Direct purchase"), count: split?.directPurchase ?? 0 },
  ]

  return (
    <div className="space-y-4">
      <SectionTitle
        title={t("Contracts")}
        description={t("FOL and Rental agreements derived from active installed equipment")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
            {t("Refresh")}
          </Button>
        }
      />

      {split && (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <KpiCard title={t("Total contracts")} value={contracts.length} icon={ScrollText} accent="teal" hint={t("customer × model groups")} />
          <KpiCard title={t("FOL contracts")} value={split.fol} icon={Handshake} accent="emerald" hint={`${split.unitsFOL} ${t("units installed").toLowerCase()}`} />
          <KpiCard title={t("Rental contracts")} value={split.rental} icon={CreditCard} accent="amber" hint={`${split.unitsRental} ${t("units installed").toLowerCase()}`} />
          <KpiCard title={t("Direct purchase / other")} value={split.directPurchase + split.other} icon={Package} accent="violet" hint={t("customer-owned equipment")} />
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search contract, customer or city…")} className="pl-8" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip.key}
              onClick={() => setModelFilter(chip.key)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                modelFilter === chip.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              {chip.label} <span className="opacity-70">· {chip.count}</span>
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6"><EmptyState title={t("No contracts found")} description={t("No contract groups match the current filters.")} icon={ScrollText} /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>{t("Contract")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("Customer")}</TableHead>
                  <TableHead>{t("Model")}</TableHead>
                  <TableHead className="text-right">{t("Units")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("Items")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("Condition")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("Since")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => {
                  const open = selected === c.id
                  return (
                    <Fragment key={c.id}>
                      <TableRow className="cursor-pointer" onClick={() => setSelected(open ? null : c.id)}>
                        <TableCell>
                          {open ? <ChevronDown className="h-4 w-4 text-primary" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{c.code}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="font-medium leading-tight">{c.clientName}</div>
                          {c.city && <div className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{c.city}</div>}
                        </TableCell>
                        <TableCell>
                          <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap", MODEL_BADGE[c.model] ?? "bg-muted text-muted-foreground")}>
                            {MODEL_LABEL[c.model] ?? c.model}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{c.units}</TableCell>
                        <TableCell className="hidden lg:table-cell text-muted-foreground">{c.items.length}</TableCell>
                        <TableCell className="hidden lg:table-cell">{conditionBar(c)}</TableCell>
                        <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                          {c.startDate ? fmtDate(c.startDate) : "—"}
                        </TableCell>
                      </TableRow>
                      {open && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={8} className="bg-muted/40 p-0">
                            <div className="p-4 space-y-3">
                              <div className="flex flex-wrap gap-2 text-xs">
                                <StatusBadge status={c.status} label={c.status === "ACTIVE" ? t("Active") : t("No dates")} />
                                <span className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-0.5 text-muted-foreground">
                                  <ShieldCheck className="h-3 w-3" />{t("Ownership")}: {OWNERSHIP_LABEL[c.ownership] ?? c.ownership}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-0.5 text-muted-foreground">
                                  <Wrench className="h-3 w-3" />{t("Maintenance")}: {MAINT_LABEL[c.maintenanceResponsibility] ?? c.maintenanceResponsibility}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-0.5 text-muted-foreground">
                                  <CalendarDays className="h-3 w-3" />{t("Latest installation")}: {c.latestInstall ? fmtDate(c.latestInstall) : "—"}
                                </span>
                              </div>
                              <div className="rounded-md border bg-background">
                                <div className="flex items-center gap-2 border-b px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  <Boxes className="h-3.5 w-3.5" />{t("Contract items — equipment associated to this contract")}
                                </div>
                                {c.items.map((it) => (
                                  <div key={it.dispenserCode} className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-sm last:border-b-0">
                                    <span className="font-medium"><span className="font-mono text-xs text-muted-foreground mr-2">{it.dispenserCode}</span>{it.dispenserName}</span>
                                    <span className="text-xs text-muted-foreground">{it.category} · <strong className="text-foreground tabular-nums">×{it.quantity}</strong></span>
                                  </div>
                                ))}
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
