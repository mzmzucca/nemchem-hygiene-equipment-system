/**
 * Settings module translations — key = exact English source string.
 */

export const settingsDict: Record<string, string> = {
  // ---- section / actions
  "Nothing to save": "Nada para guardar",
  "Failed to save settings": "Falha ao guardar as configurações",
  "System Settings": "Configurações do Sistema",
  "Configure compliance thresholds and operational rules":
    "Configure os limiares de conformidade e as regras operacionais",
  "Configure company-wide compliance thresholds, CAPA rules and approval policies":
    "Configure os limiares de conformidade, regras de CAPA e políticas de aprovação para toda a empresa",
  "Read-only view — you do not have permission to modify system settings (requires":
    "Vista somente de leitura — não tem permissão para modificar as configurações do sistema (requer",

  // ---- setting definitions (SETTING_DEFS)
  "Minimum compliance % required for an inspection to be considered passing. Locations / inspections below this value raise alerts.":
    "Percentagem mínima de conformidade para uma inspecção ser considerada aprovada. Clientes / inspecções abaixo deste valor geram alertas.",
  "Compliance % below which an inspection is flagged as a critical violation requiring immediate CAPA.":
    "Percentagem de conformidade abaixo da qual uma inspecção é sinalizada como violação crítica que requer CAPA imediata.",
  "CAPA Overdue Window": "Janela de Atraso de CAPA",
  "Number of days after the target date before an open CAPA is flagged as overdue.":
    "Número de dias após a data-alvo antes de uma CAPA aberta ser sinalizada como fora do prazo.",
  "Prevent Self-Approval": "Impedir Auto-Aprovação",
  "When enabled, the inspector who submitted an inspection cannot approve it themselves — enforces segregation of duties.":
    "Quando activo, o inspector que submeteu uma inspecção não a pode aprovar ele próprio — garante a segregação de funções.",
  "days": "dias",

  // ---- setting card
  "Current value": "Valor actual",
  "Current state": "Estado actual",
  "Enabled": "Activado",
  "Disabled": "Desactivado",

  // ---- system information
  "System Information": "Informação do Sistema",
  "Read-only environment details.": "Detalhes do ambiente, somente de leitura.",
  "Application": "Aplicação",
  "Hygiene Management System": "Sistema de Gestão de Higiene",
  "Version": "Versão",
  "Database": "Base de Dados",
  "Total Users": "Total de Utilizadores",
  "Admins": "Administradores",
  "Executives": "Executivos",
  "Supervisors": "Supervisores",
}
