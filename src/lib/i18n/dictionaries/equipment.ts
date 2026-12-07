/**
 * Equipment & Inventory module translations — key = exact English source string.
 */

export const equipmentDict: Record<string, string> = {
  // ---- module header & tabs
  "Hygiene dispenser catalog, consumable compatibility and field-installed equipment at customer locations.":
    "Catálogo de dispensadores de higiene, compatibilidade de consumíveis e equipamento instalado nos clientes.",
  "Installed Equipment": "Equipamento Instalado",
  "Dispenser Catalog": "Catálogo de Dispensadores",
  "Consumable Catalog": "Catálogo de Consumíveis",

  // ---- installed equipment tab: KPIs
  "Total Equipment Units": "Total de Unidades de Equipamento",
  "Sum of quantities across all records": "Soma das quantidades de todos os registos",
  "Total Locations": "Total de Clientes",
  "With installed equipment": "Com equipamento instalado",
  "Dispenser Types in Use": "Tipos de Dispensadores em Utilização",
  "Distinct catalog types": "Tipos distintos do catálogo",
  "Avg Units / Location": "Média de Unidades / Cliente",
  "Mean deployment density": "Densidade média de implantação",

  // ---- filters
  "Dispenser or location...": "Dispensador ou cliente...",
  "Dispenser category": "Categoria do dispensador",

  // ---- installed equipment table
  "records — click a row to view dispenser details and consumption history":
    "registos — clique numa linha para ver os detalhes do dispensador e o histórico de consumo",
  "Dispenser": "Dispensador",
  "Code": "Código",
  "Activation": "Acionamento",
  "No equipment installed": "Sem equipamento instalado",
  "Adjust filters or add new equipment at a location.": "Ajuste os filtros ou adicione novo equipamento num cliente.",

  // ---- delete confirmation
  "Remove equipment?": "Remover equipamento?",
  "This will permanently delete": "Esta acção eliminará permanentemente",
  "units": "unidades",
  "from": "de",
  "Its monthly consumption history will also be removed.": "O seu histórico de consumo mensal também será eliminado.",

  // ---- add / edit dialog
  "Edit Equipment": "Editar Equipamento",
  "Add Installed Equipment": "Adicionar Equipamento Instalado",
  "Update the dispenser, location, quantity or notes.": "Actualize o dispensador, o cliente, a quantidade ou as notas.",
  "Register a dispenser installation at a customer location.": "Registe a instalação de um dispensador num cliente.",
  "Select dispenser type": "Selecione o tipo de dispensador",
  "Select a dispenser": "Selecione um dispensador",
  "Select a location": "Selecione um cliente",
  "Must be ≥ 1": "Deve ser ≥ 1",
  "compatible": "compatíveis",
  "Select customer location": "Selecione o cliente",
  "Type preview": "Pré-visualização do tipo",
  "Optional installation notes (location within facility, mounting, etc.)":
    "Notas opcionais da instalação (localização dentro da instalação, montagem, etc.)",
  "Saving...": "A guardar...",
  "Add equipment": "Adicionar equipamento",

  // ---- detail dialog
  "Installed at": "Instalado em",
  "unit(s)": "unidade(s)",
  "Equipment not found": "Equipamento não encontrado",
  "Facility": "Instalação",
  "Installed": "Instalado",
  "Compatible Consumables": "Consumíveis Compatíveis",
  "This dispenser has no registered consumables (e.g. electric hand dryers).":
    "Este dispensador não tem consumíveis registados (p. ex. secadores de mãos eléctricos).",
  "Monthly Consumption History": "Histórico de Consumo Mensal",
  "record(s) — per consumable per year": "registo(s) — por consumível por ano",
  "No consumption recorded": "Sem consumo registado",
  "Monthly consumption tracking will appear here once visits start reporting usage.":
    "O acompanhamento mensal do consumo aparecerá aqui assim que as visitas começarem a reportar a utilização.",
  "Year": "Ano",
  "Consumable": "Consumível",
  "Total": "Total",

  // ---- dispenser catalog tab
  "Total Dispenser Types": "Total de Tipos de Dispensadores",
  "D01 - D27 catalog": "Catálogo D01 - D27",
  "Categories": "Categorias",
  "Functional groups": "Grupos funcionais",
  "Compatibility links": "Ligações de compatibilidade",
  "Category:": "Categoria:",
  "No dispensers": "Sem dispensadores",
  "No dispensers match the selected category.": "Nenhum dispensador corresponde à categoria selecionada.",
  "installation(s)": "instalação(ões)",
  "No consumables (e.g. electric hand dryers)": "Sem consumíveis (p. ex. secadores de mãos eléctricos)",

  // ---- consumable catalog tab
  "Total Consumable Types": "Total de Tipos de Consumíveis",
  "C01 - C19 catalog": "Catálogo C01 - C19",
  "Compatibility Links": "Ligações de Compatibilidade",
  "Consumable → Dispenser pairs": "Pares Consumível → Dispensador",
  "Search by code or name...": "Pesquisar por código ou nome...",
  "Consumables": "Consumíveis",
  "of": "de",
  "types — click a row for compatibility details": "tipos — clique numa linha para ver os detalhes de compatibilidade",
  "No consumables": "Sem consumíveis",
  "No consumables match the current filters.": "Nenhum consumível corresponde aos filtros actuais.",
  "Compatible Dispensers": "Dispensadores Compatíveis",
  "Consumption Records": "Registos de Consumo",

  // ---- month abbreviations (consumption table headers)
  "Jan": "Jan",
  "Feb": "Fev",
  "Mar": "Mar",
  "Apr": "Abr",
  "May": "Mai",
  "Jun": "Jun",
  "Jul": "Jul",
  "Aug": "Ago",
  "Sep": "Set",
  "Oct": "Out",
  "Nov": "Nov",
  "Dec": "Dez",
}
