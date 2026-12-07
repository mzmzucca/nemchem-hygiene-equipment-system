/**
 * Common workspace translations — Portuguese (Mozambique, formal).
 *
 * The workspace i18n uses the ENGLISH SOURCE STRING as the key: t() receives
 * the exact English text used in the components and returns the Portuguese
 * translation, falling back to the key itself. English therefore needs no
 * entries — only pt is authored here.
 *
 * This file covers app-shell navigation, shared actions and the central
 * enum labels from src/lib/labels.ts. Module-specific strings live in
 * sibling files (one per module) and are merged in app-dictionaries.ts.
 */

export const commonDict: Record<string, string> = {
  // ---- app shell: navigation groups
  "Overview": "Visão Geral",
  "Core": "Operação",
  "Analytics": "Análises",
  "Operations": "Operações de Campo",
  "Admin": "Administração",
  "Comms": "Comunicações",

  // ---- app shell: navigation items
  "Dashboard": "Painel",
  "Hygiene Inspections": "Inspecções de Higiene",
  "Equipment & Inventory": "Equipamentos & Inventário",
  "Agenda / Schedule": "Agenda / Planeamento",
  "CAPA Management": "Gestão de CAPA",
  "Defects / Non-compliance": "Defeitos / Não-conformidades",
  "Hygiene Alerts": "Alertas de Higiene",
  "Reports Center": "Centro de Relatórios",
  "Activity Reports": "Relatórios de Actividade",
  "Team Performance": "Desempenho da Equipa",
  "Field Map": "Mapa de Campo",
  "Locations / Facilities": "Clientes / Instalações",
  "Inspection Templates": "Modelos de Inspecção",
  "Hygiene Standards": "Normas de Higiene",
  "Users": "Utilizadores",
  "Audit Logs": "Registos de Auditoria",
  "Settings": "Configurações",
  "Notifications": "Notificações",
  "Messages": "Mensagens",

  // ---- app shell: chrome
  "Hygiene Management": "Gestão de Higiene",
  "Toggle theme": "Alternar tema",
  "Light": "Claro",
  "Dark": "Escuro",
  "System": "Sistema",
  "Language": "Idioma",
  "Português": "Português",
  "English": "Inglês",
  "Sign out": "Terminar sessão",
  "Roles & Permissions": "Papéis & Permissões",

  // ---- generic actions
  "Add": "Adicionar",
  "Add Equipment": "Adicionar Equipamento",
  "Edit": "Editar",
  "Delete": "Eliminar",
  "Save": "Guardar",
  "Save changes": "Guardar alterações",
  "Cancel": "Cancelar",
  "Confirm": "Confirmar",
  "Close": "Fechar",
  "Refresh": "Actualizar",
  "Search": "Pesquisar",
  "Search…": "Pesquisar…",
  "Filter": "Filtrar",
  "All": "Todos",
  "All locations": "Todos os clientes",
  "All categories": "Todas as categorias",
  "Actions": "Acções",
  "View": "Ver",
  "View details": "Ver detalhes",
  "Export": "Exportar",
  "Export CSV": "Exportar CSV",
  "Submit": "Submeter",
  "Create": "Criar",
  "Update": "Actualizar",
  "Remove": "Remover",
  "Retry": "Tentar novamente",
  "Loading…": "A carregar…",
  "Loading data…": "A carregar dados…",
  "No results found.": "Nenhum resultado encontrado.",
  "No data available": "Sem dados disponíveis",
  "No records yet": "Ainda sem registos",
  "Are you sure?": "Tem a certeza?",
  "This action cannot be undone.": "Esta acção não pode ser revertida.",
  "Required": "Obrigatório",
  "Optional": "Opcional",
  "Quantity": "Quantidade",
  "Status": "Estado",
  "Priority": "Prioridade",
  "Severity": "Gravidade",
  "Category": "Categoria",
  "Date": "Data",
  "Notes": "Notas",
  "Description": "Descrição",
  "Name": "Nome",
  "Type": "Tipo",
  "Location": "Cliente / Local",
  "Assigned to": "Atribuído a",
  "Assigned": "Atribuída",
  "Created": "Criado",
  "Updated": "Actualizado",
  "Yes": "Sim",
  "No": "Não",

  // ---- generic toasts
  "Saved successfully": "Guardado com sucesso",
  "Created successfully": "Criado com sucesso",
  "Updated successfully": "Actualizado com sucesso",
  "Deleted successfully": "Eliminado com sucesso",
  "Changes saved": "Alterações guardadas",
  "Something went wrong": "Ocorreu um erro",
  "Operation failed": "A operação falhou",
  "Insufficient permissions": "Permissões insuficientes",

  // ---- central enum labels (src/lib/labels.ts) — inspection status
  "Pending": "Pendente",
  "Accepted": "Aceite",
  "Declined": "Recusada",
  "In Progress": "Em curso",
  "Draft": "Rascunho",
  "Submitted": "Submetida",
  "Under Review": "Em revisão",
  "Returned for Corrections": "Devolvida para correcções",
  "Approved": "Aprovada",
  "Closed": "Encerrada",

  // ---- response labels
  "Compliant": "Conforme",
  "Partially Compliant": "Parcialmente conforme",
  "Non-Compliant": "Não conforme",
  "Not Applicable": "Não aplicável",

  // ---- severity
  "Critical": "Crítica",
  "High": "Alta",
  "Medium": "Média",
  "Low": "Baixa",

  // ---- CAPA status
  "Open": "Aberta",
  "Submitted for Verification": "Submetida para verificação",
  "Cancelled": "Cancelada",
  "Overdue": "Fora do prazo",

  // ---- defect status
  "Resolved": "Resolvido",
  "Escalated": "Escalado",

  // ---- alert types
  "Critical Violation": "Violação crítica",
  "Low Score": "Pontuação baixa",
  "Repeated Non-Compliance": "Não-conformidade repetida",
  "Overdue CAPA": "CAPA fora do prazo",
  "Missed Inspection": "Inspecção em falta",
  "Declining Compliance": "Conformidade em declínio",

  // ---- facility types
  "Hotel": "Hotel",
  "Restaurant": "Restaurante",
  "Hospital": "Hospital",
  "Office": "Escritório",
  "Factory": "Fábrica",
  "Kitchen": "Cozinha",
  "Other": "Outro",

  // ---- user roles
  "ADMIN": "Administrador",
  "CEO": "Direcção",
  "SUPERVISOR": "Supervisor",
  "INSPECTOR": "Inspector",

  // ---- misc
  "Active": "Activo",
  "Inactive": "Inactivo",
  "unid.": "unid.",
  "Today": "Hoje",
  "This week": "Esta semana",
  "This month": "Este mês",
}
