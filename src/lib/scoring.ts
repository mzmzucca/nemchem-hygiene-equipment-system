/**
 * Inspection scoring engine (spec §5 / §9)
 * 1–5 configurable scale, per-criterion weights, critical-failure override.
 * Thresholds live here (not hardcoded across the codebase) so they can move
 * to SystemSetting rows later without touching call sites.
 */

export const SCORE_THRESHOLDS = {
  EXCELLENT: 90, // 5
  GOOD: 75, // 4
  FAIR: 60, // 3
  POOR: 40, // 2
  // below POOR => CRITICAL (1)
  CRITICAL_OVERRIDE_CAP: 39, // any critical failure caps the final score
  LOW_SCORE_ALERT: 70,
}

export const SCALE_LABELS_PT: Record<number, string> = {
  5: "Excelente",
  4: "Bom",
  3: "Suficiente",
  2: "Insuficiente",
  1: "Crítico",
}

/** Maps a criterion response to the 1–5 scale (null = not scored / N.A.). */
export function itemScore(response: string | null, scoringMethod = "COMPLIANCE"): number | null {
  if (!response) return null
  const r = response.toUpperCase()
  if (scoringMethod === "SCORE" || scoringMethod === "YES_NO") {
    if (/^[1-5]$/.test(r)) return Number(r)
    if (r === "YES" || r === "SIM") return 5
    if (r === "NO" || r === "NAO") return 1
  }
  const complianceMap: Record<string, number | null> = {
    COMPLIANT: 5,
    PARTIALLY_COMPLIANT: 3,
    NON_COMPLIANT: 1,
    NOT_APPLICABLE: null,
    NOT_APPLICABLE_ALT: null,
  }
  return complianceMap[r] ?? null
}

export interface ScoreInput {
  response: string | null
  severity?: string | null
  scoringMethod?: string | null
  weight?: number | null
  mandatory?: boolean | null
}

export interface ScoreResult {
  avgScore: number | null // 1–5 weighted average
  compliancePercent: number | null // 0–100, critical-capped
  classification: string // EXCELLENT | GOOD | FAIR | POOR | CRITICAL
  classificationLabel: string
  criticalCount: number
  scoredCount: number
  mandatoryMissing: string[] // unanswered mandatory questions (blocks submit)
}

/** Weighted 1–5 scoring with critical-failure override (spec §5). */
export function computeResult(items: ScoreInput[]): ScoreResult {
  const scored = items
    .map((it) => ({ score: itemScore(it.response, it.scoringMethod ?? "COMPLIANCE"), weight: it.weight ?? 1, it }))
    .filter((x) => x.score !== null)

  let avgScore: number | null = null
  let compliancePercent: number | null = null
  if (scored.length) {
    const wsum = scored.reduce((s, x) => s + (x.weight || 1), 0)
    avgScore = scored.reduce((s, x) => s + (x.score as number) * (x.weight || 1), 0) / wsum
    compliancePercent = Math.round(((avgScore - 1) / 4) * 100)
  }

  const criticalCount = items.filter((it) => it.severity === "CRITICAL" && it.response === "NON_COMPLIANT").length
  if (criticalCount > 0 && compliancePercent !== null) {
    compliancePercent = Math.min(compliancePercent, SCORE_THRESHOLDS.CRITICAL_OVERRIDE_CAP)
  }

  let classification = "CRITICAL"
  let classificationLabel = SCALE_LABELS_PT[1]
  if (compliancePercent !== null) {
    if (compliancePercent >= SCORE_THRESHOLDS.EXCELLENT) [classification, classificationLabel] = ["EXCELLENT", SCALE_LABELS_PT[5]]
    else if (compliancePercent >= SCORE_THRESHOLDS.GOOD) [classification, classificationLabel] = ["GOOD", SCALE_LABELS_PT[4]]
    else if (compliancePercent >= SCORE_THRESHOLDS.FAIR) [classification, classificationLabel] = ["FAIR", SCALE_LABELS_PT[3]]
    else if (compliancePercent >= SCORE_THRESHOLDS.POOR) [classification, classificationLabel] = ["POOR", SCALE_LABELS_PT[2]]
  }

  const mandatoryMissing = items
    .filter((it) => it.mandatory && !it.response)
    .map(() => "mandatory") // caller maps to question text if needed

  return { avgScore, compliancePercent, classification, classificationLabel, criticalCount, scoredCount: scored.length, mandatoryMissing }
}

export interface RecDraft {
  kind: string
  reason: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
}

/** Recommendation engine (spec §9) — deterministic mapping from findings. */
export function recommendationForFinding(severity: string | null, response: string | null, question: string): RecDraft | null {
  if (response === "NON_COMPLIANT") {
    if (severity === "CRITICAL") {
      return { kind: "IMMEDIATE_REPLACEMENT", reason: `Falha crítica: ${question}`, priority: "CRITICAL" }
    }
    if (severity === "HIGH") {
      return { kind: "MAINTENANCE", reason: `Não conformidade grave: ${question}`, priority: "HIGH" }
    }
    return { kind: "MONITOR", reason: `Não conformidade: ${question}`, priority: "MEDIUM" }
  }
  if (response === "PARTIALLY_COMPLIANT") {
    return { kind: severity === "HIGH" ? "MAINTENANCE" : "MONITOR", reason: `Conformidade parcial: ${question}`, priority: severity === "HIGH" ? "HIGH" : "LOW" }
  }
  return null
}

export function globalRecommendation(compliancePercent: number | null, criticalCount: number): RecDraft | null {
  if (compliancePercent === null) return null
  if (criticalCount > 0) return { kind: "IMMEDIATE_REPLACEMENT", reason: `Inspecção com ${criticalCount} falha(s) crítica(s) — intervenção urgente`, priority: "CRITICAL" }
  if (compliancePercent < SCORE_THRESHOLDS.POOR) return { kind: "MAINTENANCE", reason: `Pontuação global muito baixa (${compliancePercent}%)`, priority: "HIGH" }
  if (compliancePercent < SCORE_THRESHOLDS.GOOD) return { kind: "MONITOR", reason: `Pontuação global ${compliancePercent}% — monitorizar`, priority: "MEDIUM" }
  return { kind: "NO_ACTION", reason: `Conformidade ${compliancePercent}% — sem acção necessária`, priority: "LOW" }
}
