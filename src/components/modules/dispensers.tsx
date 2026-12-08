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

interface DispenserRow {
  id: string
  code: string
  name: string
  category: string
  activationType?: string
  description?: string
  status?: string
  installationsCount: number
  consumables: { id: string; code: string; name: string; category: string }[]
  installations?: { id: string; quantity: number; status: string; condition: string; ownership: string; contractModel: string; client: string; clientCode: string }[]
}

const PAGE_SIZE = 8

/**
 * Dispensers Management module (spec §3) — catalogue D01–D27 with search,
 * category filter, sorting, pagination and per-dispenser details
 * (client installations, ownership/contract model, compatible consumables).
 */
export function DispensersModule() {
  const { data: dispensers, isLoading } = useApi<DispenserRow[]>(["dispensers", "catalog"], "/api/dispensers")
  const [q, setQ] = useState("")
  const [category, setCategory] = useState("ALL")
  const [sort, setSort] = useState<"code" | "name" | "installations">("code")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string | null>(null)

  const categories = useMemo(() => Array.from(new Set((dispensers ?? []).map((d) => d.category))).sort(), [dispensers])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    let rows = (dispensers ?? []).filter(
      (d) =>
        (category === "ALL" || d.category === category) &&
        (!term || `${d.code} ${d.name} ${d.category}`.toLowerCase().includes(term)),
    )
    rows = [...rows].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name)
        : sort === "installations" ? b.installationsCount - a.installationsCount
        : a.code.localeCompare(b.code),
    )
    return rows
  }, [dispensers, q, category, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const detail = (dispensers ?? []).find((d) => d.id === selected)

  if (isLoading) return <Skeleton className="h-96" />

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Procurar referência, nome…" className="pl-8" />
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
            <SelectItem value="installations">Instalações</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {current.length === 0 ? (
            <div className="p-6"><EmptyState title="Sem resultados" description="Nenhum dispensador corresponde à pesquisa." /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref.</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead className="hidden md:table-cell">Categoria</TableHead>
                  <TableHead className="hidden lg:table-cell">Activação</TableHead>
                  <TableHead>Compatíveis</TableHead>
                  <TableHead className="text-right">Instalações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {current.map((d) => (
                  <TableRow key={d.id} className="cursor-pointer" onClick={() => setSelected(d.id === selected ? null : d.id)}>
                    <TableCell className="font-mono text-xs font-semibold">{d.code}</TableCell>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{d.category}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{d.activationType ?? "—"}</TableCell>
                    <TableCell><span className="rounded bg-muted px-1.5 py-0.5 text-xs">{d.consumables?.length ?? 0}</span></TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{d.installationsCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{filtered.length} dispensadores · página {page}/{pages}</span>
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
            <p className="text-muted-foreground">{detail.description ?? "Sem descrição."}</p>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Consumíveis compatíveis (matriz do catálogo)</p>
              <div className="flex flex-wrap gap-1.5">
                {detail.consumables.length ? detail.consumables.map((c) => (
                  <span key={c.id} className="rounded-md border bg-muted px-2 py-0.5 text-xs">{c.code} · {c.name}</span>
                )) : <span className="text-xs text-muted-foreground">Nenhum (sem compatibilidade registada)</span>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Instalações por cliente</p>
              {detail.installations?.length ? (
                <div className="rounded-md border">
                  {detail.installations.map((i) => (
                    <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 last:border-b-0">
                      <span className="font-medium">{i.client} <span className="text-xs text-muted-foreground">({i.clientCode})</span></span>
                      <span className="text-xs text-muted-foreground">Qtd {i.quantity} · {i.condition} · {i.ownership === "NENCHEM_OWNED" ? "NemChem" : i.ownership === "CLIENT_OWNED" ? "Cliente" : "Terceiros"} · {i.contractModel}</span>
                    </div>
                  ))}
                </div>
              ) : <span className="text-xs text-muted-foreground">Sem instalações registadas.</span>}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
