/**
 * Standards module translations — key = exact English source string.
 */

export const standardsDict: Record<string, string> = {
  // ---- section
  "Compliance thresholds, hygiene category performance and severity configuration":
    "Limiares de conformidade, desempenho por categoria de higiene e configuração de gravidade",

  // ---- compliance thresholds
  "Compliance Thresholds": "Limiares de Conformidade",
  "System-wide cut-offs used to flag inspections, raise alerts and trigger CAPA workflows":
    "Valores de corte usados a nível do sistema para sinalizar inspecções, gerar alertas e accionar fluxos de CAPA",
  "Compliance Threshold": "Limiar de Conformidade",
  "Inspections scoring below this value are flagged as non-compliant and raise a low-score alert":
    "Inspecções com pontuação abaixo deste valor são sinalizadas como não conformes e geram um alerta de pontuação baixa",
  "Critical Violation Threshold": "Limiar de Violação Crítica",
  "Inspections scoring below this value trigger an immediate critical violation and CAPA escalation":
    "Inspecções com pontuação abaixo deste valor accionam uma violação crítica imediata e escalonamento de CAPA",
  "Compliance scale": "Escala de conformidade",
  "At risk": "Em risco",

  // ---- severity levels
  "Severity Levels": "Níveis de Gravidade",
  "Standardised severity classification for non-compliance findings, CAPAs and defects":
    "Classificação padronizada de gravidade para não-conformidades, CAPAs e defeitos",
  "Immediate risk to health, safety or compliance — escalates directly to CAPA with priority handling":
    "Risco imediato para a saúde, segurança ou conformidade — escala directamente para CAPA com tratamento prioritário",
  "Significant deficiency requiring corrective action within the standard SLA window":
    "Deficiência significativa que requer acção correctiva dentro do prazo SLA padrão",
  "Moderate issue — schedule corrective work during the next routine cycle":
    "Questão moderada — agende o trabalho correctivo durante o próximo ciclo de rotina",
  "Minor observation — log for continuous improvement tracking":
    "Observação menor — registe para acompanhamento de melhoria contínua",

  // ---- hygiene categories
  "Hygiene Categories": "Categorias de Higiene",
  "categories with compliance performance from completed inspections":
    "categorias com desempenho de conformidade das inspecções concluídas",
  "No categories": "Sem categorias",
  "No hygiene categories configured yet.": "Ainda não há categorias de higiene configuradas.",
  "Violations": "Violações",

  // ---- read-only notice (permission identifiers stay untranslated)
  "You have read-only access to standards. Editing thresholds requires":
    "Tem acesso somente de leitura às normas. Editar os limiares requer",
  "and category management requires": "e a gestão de categorias requer",

  // ---- threshold edit dialog
  "Failed to update thresholds": "Falha ao actualizar os limiares",
  "Edit Thresholds": "Editar Limiares",
  "Edit Compliance Thresholds": "Editar Limiares de Conformidade",
  "Changes apply immediately to all new inspections and CAPAs.":
    "As alterações aplicam-se imediatamente a todas as novas inspecções e CAPAs.",
  "Compliance threshold (%)": "Limiar de conformidade (%)",
  "Critical violation threshold (%)": "Limiar de violação crítica (%)",
  "CAPA overdue window (days)": "Janela de atraso de CAPA (dias)",
  "Save Thresholds": "Guardar Limiares",

  // ---- category create dialog
  "Name is required": "O nome é obrigatório",
  "Add Category": "Adicionar Categoria",
  "Add Hygiene Category": "Adicionar Categoria de Higiene",
  "Create a new category for inspection checklists and CAPAs.":
    "Crie uma nova categoria para listas de verificação de inspecção e CAPAs.",
  "e.g. Personal Hygiene": "p.ex. Higiene Pessoal",
  "Description (optional)": "Descrição (opcional)",
  "Create Category": "Criar Categoria",
}
