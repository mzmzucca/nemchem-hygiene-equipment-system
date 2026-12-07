/**
 * Reports module translations — key = exact English source string.
 */

export const reportsDict: Record<string, string> = {
  // ---- section / filters
  "Generate on-demand hygiene, compliance, CAPA and performance reports":
    "Gere relatórios de higiene, conformidade, CAPA e desempenho a pedido",
  "Export Inspections": "Exportar Inspecções",
  "Export Locations": "Exportar Clientes",
  "Export Users": "Exportar Utilizadores",
  "From date": "Data de início",
  "To date": "Data de fim",
  "Clear": "Limpar",
  "Date filters apply to scheduled inspections and CAPA creation dates within the generated report.":
    "Os filtros de datas aplicam-se às inspecções agendadas e às datas de criação de CAPA abrangidas pelo relatório gerado.",

  // ---- report cards
  "Generate Report": "Gerar Relatório",
  "Export gated by reports:export": "Exportação requer a permissão reports:export",
  "Daily Inspection": "Inspecção Diária",
  "Weekly Performance": "Desempenho Semanal",
  "Monthly Compliance": "Conformidade Mensal",
  "Location Performance": "Desempenho por Cliente",
  "Inspector Performance": "Desempenho dos Inspectores",
  "Category Analysis": "Análise por Categoria",
  "Non-compliance": "Não-conformidades",
  "Critical Violations": "Violações Críticas",
  "CAPA Tracking": "Acompanhamento de CAPA",
  "Overdue CAPAs": "CAPAs Fora do Prazo",
  "Executive Summary": "Resumo Executivo",
  "Inspections completed today with scores and status breakdown":
    "Inspecções concluídas hoje com pontuações e detalhe por estado",
  "Rolling 7-day inspection throughput and average compliance":
    "Produtividade de inspecções dos últimos 7 dias e conformidade média",
  "Compliance trend across the selected date range":
    "Tendência de conformidade no intervalo de datas selecionado",
  "Compliance score per facility with inspection counts":
    "Pontuação de conformidade por instalação com número de inspecções",
  "Completed inspections and average scores per inspector":
    "Inspecções concluídas e pontuações médias por inspector",
  "Average score by hygiene category and violation counts":
    "Pontuação média por categoria de higiene e número de violações",
  "Items flagged non-compliant grouped by category":
    "Itens marcados como não conformes agrupados por categoria",
  "All critical-severity defects and unresolved findings":
    "Todos os defeitos de gravidade crítica e constatações por resolver",
  "Corrective and preventive actions with current status":
    "Acções correctivas e preventivas com o estado actual",
  "CAPAs past their target date — risk of escalation":
    "CAPAs fora da data-alvo — risco de escalonamento",
  "Boardroom-level KPI snapshot and trend overview":
    "Panorama de KPIs para a direcção e visão geral das tendências",

  // ---- dialog titles (composed: `${report.title} Report`)
  "Daily Inspection Report": "Relatório de Inspecção Diária",
  "Weekly Performance Report": "Relatório de Desempenho Semanal",
  "Monthly Compliance Report": "Relatório de Conformidade Mensal",
  "Location Performance Report": "Relatório de Desempenho por Cliente",
  "Inspector Performance Report": "Relatório de Desempenho dos Inspectores",
  "Category Analysis Report": "Relatório de Análise por Categoria",
  "Non-compliance Report": "Relatório de Não-conformidades",
  "Critical Violations Report": "Relatório de Violações Críticas",
  "CAPA Tracking Report": "Relatório de Acompanhamento de CAPA",
  "Overdue CAPAs Report": "Relatório de CAPAs Fora do Prazo",
  "Executive Summary Report": "Relatório Resumo Executivo",
  "Period": "Período",
  "today": "hoje",

  // ---- daily report
  "Scheduled Today": "Agendadas para Hoje",
  "Avg Compliance": "Conformidade Média",
  "Today's Inspections": "Inspecções de Hoje",

  // ---- weekly report
  "Last 7 Days": "Últimos 7 Dias",
  "Best Day": "Melhor Dia",
  "7-Day Throughput": "Produtividade de 7 Dias",
  "Inspections": "Inspecções",

  // ---- monthly report
  "6-Month Avg": "Média de 6 Meses",
  "Inspected": "Inspecionadas",
  "Best Month": "Melhor Mês",
  "Compliance Trend (6 months)": "Tendência de Conformidade (6 meses)",
  "Compliance": "Conformidade",
  "Compliance %": "Conformidade %",

  // ---- location report
  "Compliance by Location": "Conformidade por Cliente",
  "Detail Table": "Tabela de Detalhe",

  // ---- inspector report
  "Performance per Inspector": "Desempenho por Inspector",
  "Avg Score %": "Pontuação Média (%)",
  "Avg Score": "Pontuação Média",

  // ---- category report
  "Uncategorised": "Sem categoria",
  "No category data": "Sem dados por categoria",
  "No inspection items with responses in this period.": "Sem itens de inspecção com respostas neste período.",
  "Category Performance": "Desempenho por Categoria",

  // ---- non-compliance report
  "No non-compliance items": "Sem itens não conformes",
  "All inspected items were compliant in this period.": "Todos os itens inspecionados estavam conformes neste período.",
  "Non-compliant Items": "Itens Não Conformes",
  "Findings": "Constatações",
  "Inspection": "Inspecção",
  "Question": "Pergunta",

  // ---- critical report
  "Critical CAPAs": "CAPAs Críticas",
  "Critical Findings": "Constatações Críticas",
  "No critical CAPAs": "Sem CAPAs críticas",

  // ---- CAPA report
  "Title": "Título",
  "Count": "Contagem",
  "Total CAPAs": "Total de CAPAs",
  "CAPAs by Status": "CAPAs por Estado",
  "No CAPAs in range": "Sem CAPAs no intervalo",
  "CAPA Detail": "Detalhe de CAPA",
  "Target": "Prazo",

  // ---- overdue CAPA report
  "Past target date, not closed": "Fora da data-alvo, não encerrada",
  "No overdue CAPAs": "Sem CAPAs fora do prazo",
  "All CAPAs are on track.": "Todas as CAPAs estão dentro do prazo.",
  "Overdue Details": "Detalhes dos Atrasos",
  "Days Overdue": "Dias em Atraso",

  // ---- executive report
  "Total Inspections": "Total de Inspecções",
  "Open CAPAs": "CAPAs Abertas",
  "Locations": "Clientes",
  "Inspectors": "Inspectores",
  "Start": "Iniciar",
  "All time": "Todo o período",
  "Status Breakdown": "Distribuição por Estado",

  // ---- inspection mini table
  "Scheduled": "Agendada",
  "Score": "Pontuação",
  "Nothing scheduled in this period.": "Nada agendado neste período.",
}
