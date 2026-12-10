"use client"

import { Component, Suspense, type ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useNav } from "@/lib/nav-store"
import { DashboardModule } from "@/components/modules/dashboard"
import { ClientsModule } from "@/components/modules/clients"
import { ContractsModule } from "@/components/modules/contracts"
import { InspectionsModule } from "@/components/modules/inspections"
import { MyInspectionsModule } from "@/components/modules/my-inspections"
import { ProfileModule } from "@/components/modules/profile"
import { EquipmentModule } from "@/components/modules/equipment"
import { DispensersModule } from "@/components/modules/dispensers"
import { ConsumablesModule } from "@/components/modules/consumables"
import { CapaModule } from "@/components/modules/capa"
import { DefectsModule } from "@/components/modules/defects"
import { AlertsModule } from "@/components/modules/alerts"
import { LocationsModule } from "@/components/modules/locations"
import { TemplatesModule } from "@/components/modules/templates"
import { UsersModule } from "@/components/modules/users"
import { AuditModule } from "@/components/modules/audit"
import { ReportsModule } from "@/components/modules/reports"
import { NotificationsModule } from "@/components/modules/notifications"
import { MessagesModule } from "@/components/modules/messages"
import { SettingsModule } from "@/components/modules/settings"
import { AgendaModule } from "@/components/modules/agenda"
import { MapModule } from "@/components/modules/map"
import { TeamModule } from "@/components/modules/team"
import { ActivityModule } from "@/components/modules/activity"
import { StandardsModule } from "@/components/modules/standards"
import { Footer } from "@/components/footer"
import { EmptyState } from "@/components/shared"
import type { ViewKey } from "@/lib/types"

/**
 * One descriptor per view. Creating the JSX elements up front does NOT render
 * them — only the selected view is mounted — and the `?? fallback` guarantees
 * the content area can never come back empty (the "blank page" symptom).
 */
const MODULE_VIEWS: Partial<Record<ViewKey, ReactNode>> = {
  dashboard: <DashboardModule />,
  clients: <ClientsModule />,
  contracts: <ContractsModule />,
  inspections: <InspectionsModule />,
  "my-inspections": <MyInspectionsModule mode="active" />,
  history: <MyInspectionsModule mode="history" />,
  profile: <ProfileModule />,
  equipment: <EquipmentModule />,
  dispensers: <DispensersModule />,
  consumables: <ConsumablesModule />,
  agenda: <AgendaModule />,
  capa: <CapaModule />,
  defects: <DefectsModule />,
  alerts: <AlertsModule />,
  reports: <ReportsModule />,
  activity: <ActivityModule />,
  team: <TeamModule />,
  map: <MapModule />,
  locations: <LocationsModule />,
  templates: <TemplatesModule />,
  standards: <StandardsModule />,
  users: <UsersModule />,
  audit: <AuditModule />,
  settings: <SettingsModule />,
  notifications: <NotificationsModule />,
  messages: <MessagesModule />,
}

function ViewFallback() {
  return (
    <div className="space-y-4">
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

/**
 * Guard against the "blank page" symptom: if any module throws during
 * render, show a recoverable error card instead of an empty content area.
 */
class ViewErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <EmptyState
          title="Não foi possível mostrar esta secção"
          description="Ocorreu um erro inesperado. Volte ao Painel e tente novamente — o seu trabalho guardado está seguro."
          icon={AlertTriangle}
        />
      )
    }
    return this.props.children
  }
}

export default function Home() {
  const view = useNav((s) => s.view)

  return (
    <AppShell>
      <div className="flex-1 flex flex-col">
        <div className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Suspense fallback={<ViewFallback />}>
            <ViewErrorBoundary>
              {MODULE_VIEWS[view] ?? (
                <EmptyState
                  title="Secção indisponível"
                  description="Esta vista não existe nesta versão. Recarregue a página (F5) para voltar ao painel."
                />
              )}
            </ViewErrorBoundary>
          </Suspense>
        </div>
        <Footer />
      </div>
    </AppShell>
  )
}
