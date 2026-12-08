import { useMemo, useState } from "react"
import { useApi } from "@/hooks/use-api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/shared"
import { Skeleton } from "@/components/ui/skeleton"
import { Search } from "lucide-react"

interface ConsumableRow {
  id: string
  code: string
  name: string
  category: string
  dispensers?: { id: string; code: string; name: string; category: string }[]
  consumption?: { year: number; jan: number; feb: number; mar: number; apr: number; may: number; jun: number; jul: number; aug: number; sep: number; oct: number; nov: number; dec: number }[]
}

const PAGE_SIZE = 8

/**
 * Consumables Management module (spec §4) — catalogue C01–C19 with search,
 * filter, sorting, pagination, per-consumable details (compatible dispensers
 * from the workbook matrix + monthly consumption history). Compatibility is
 * never invented: it mirrors DispenserConsumable rows imported from the
 * support workbook, and incompatible pairings cannot be created from here.
 */
export function ConsumablesModule() {
  const { data: consumables, isLoading } = useApi<ConsumableRow[]>(["consumables", "catalog"], "/api/consumables")
  const [q, setQ] = useState("")
  const [category, setCategory] = useState("ALL")
  const [sort, setSort] = useState<"code" | "name" | "dispensers">("code")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string | null>(null)

  const categories = useMemo(() => Array.from(new Set((consumables ?? []).map((c) => c.category))).sort(), [consumables])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    let rows = (consumables ?? []).filter(
      (c) =>
        (category === "ALL" || c.category === category) &&
        (!term || `${c.code} ${c.name} ${c.category}`.toLowerCase().includes(term)),
    )
    rows = [...rows].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name)
        : sort === "dispensers" ? (b.dispensers?.length ?? 0) - (a.dispensers?.length ?? 0)
        : a.code.localeCompare(b.code),
    )
    return rows
  }, [consumables, q, category, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const detail = (consumables ?? []).find((c) => c.id === selected)

  const yearTotal = (c: ConsumableRow) => (c.consumption ?? []).reduce((s, m) => s + m.jan + m.feb + m.mar + m.apr + m.may + m.jun + m.jul + m.aug + m.sep + m.oct + m.nov + m.dec, 0)

  if (isLoading) return <Skeleton className="h-96" />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Procurar C01–C19, nome…" className="pl-8" />
        </div>
        <Select value={category} onValueChange={(v) => { setCategory(v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas as categorias</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Ordenar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="code">Referência</SelectItem>
            <SelectItem value="name">Nome</SelectItem>
            <SelectItem value="dispensers">Dispensadores compatíveis</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {current.length === 0 ? (
            <div className="p-6"><EmptyState title="Sem resultados" description="Nenhum consumível corresponde à pesquisa." /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref.</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead className="hidden md:table-cell">Categoria</TableHead>
                  <TableHead>Dispensadores compatíveis</TableHead>
                  <TableHead className="text-right">Consumo (total)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {current.map((c) => (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => setSelected(c.id === selected ? null : c.id)}>
                    <TableCell className="font-mono text-xs font-semibold">{c.code}</TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{c.category}</TableCell>
                    <TableCell>
                      {c.dispensers?.length
                        ? <span className="rounded bg-muted px-1.5 py-0.5 text-xs">{c.dispensers.map((d) => d.code).join(", ")}</span>
                        : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{yearTotal(c)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{filtered.length} consumíveis · página {page}/{pages}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Seguinte</Button>
        </div>
      </div>

      {detail && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{detail.code} — {detail.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dispensadores compatíveis (matriz do catálogo)</p>
              <div className="flex flex-wrap gap-1.5">
                {detail.dispensers?.length
                  ? detail.dispensers.map((d) => <span key={d.id} className="rounded-md border bg-muted px-2 py-0.5 text-xs">{d.code} · {d.name}</span>)
                  : <span className="text-xs text-muted-foreground">Nenhum (sem compatibilidade registada)</span>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Histórico de consumo mensal</p>
              {detail.consumption?.length ? (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b bg-muted/50"><th className="px-2 py-1.5 text-left">Ano</th>{["J","F","M","A","M","J","J","A","S","O","N","D"].map((m, i) => <th key={i} className="px-2 py-1.5">{m}</th>)}<th className="px-2 py-1.5 text-right">Total</th></tr></thead>
                    <tbody>
                      {detail.consumption.map((m) => {
                        const vals = [m.jan, m.feb, m.mar, m.apr, m.may, m.jun, m.jul, m.aug, m.sep, m.oct, m.nov, m.dec]
                        return (
                          <tr key={m.year} className="border-b last:border-b-0">
                            <td className="px-2 py-1.5 font-medium">{m.year}</td>
                            {vals.map((v, i) => <td key={i} className="px-2 py-1.5 text-center tabular-nums">{v}</td>)}
                            <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{vals.reduce((s, v) => s + v, 0)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : <span className="text-xs text-muted-foreground">Sem histórico de consumo registado.</span>}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
