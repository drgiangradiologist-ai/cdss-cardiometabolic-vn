import type { Alert, Citation, Computed, Disposition, PatientInput, RecommendationCard, Severity } from '../types/clinical'
import { getRec } from '../guidelines'
import { evaluateDrugSafety, type SafetyCtx } from './drugSafety'
import { drugName } from './drugs'

const RANK: Record<Disposition, number> = { outpatient: 0, urgent: 1, admit: 2, icu: 3 }

export interface Flags {
  dm: boolean; t1: boolean; t2: boolean; gdm: boolean; pregnant: boolean; hf: boolean; hfref: boolean; hfLvefKnown: boolean
  ckd: boolean; dialysis: boolean; ascvd: boolean; af: boolean; htn: boolean; obesity: boolean; elderly: boolean; frail: boolean
  hyperthyroid: boolean; hypothyroid: boolean
}

export class Ctx {
  p: PatientInput
  c: Computed
  f: Flags
  safety: SafetyCtx
  glucose?: number
  /** set by emergency module: DKA/HHS/AKI/shock – chronic-therapy initiation must be deferred */
  acuteCrisis = false
  cards: RecommendationCard[] = []
  alerts: Alert[] = []
  disposition: { level: Disposition; reasons: string[] } = { level: 'outpatient', reasons: [] }

  constructor(p: PatientInput, c: Computed, f: Flags, safety: SafetyCtx) {
    this.p = p; this.c = c; this.f = f; this.safety = safety
    this.glucose = p.randomGlucose ?? p.fpg
  }

  has(cond: PatientInput['conditions'][number]) { return this.p.conditions.includes(cond) }
  acute(a: PatientInput['acute'][number]) { return this.p.acute.includes(a) }
  onClass(...ids: string[]) { return this.p.medications.some((m) => ids.includes(m)) }

  escalate(level: Disposition, reason: string) {
    if (RANK[level] > RANK[this.disposition.level]) this.disposition.level = level
    if (level !== 'outpatient') this.disposition.reasons.push(`[${level.toUpperCase()}] ${reason}`)
  }

  alert(id: string, severity: Severity, title: string, detail: string, citations: Citation[], actions?: string[]) {
    if (this.alerts.some((a) => a.id === id)) return
    this.alerts.push({ id, severity, title, detail, citations, actions })
  }

  /**
   * Add a card from the guideline registry. Suggested drugs are screened against the patient's safety context:
   * contraindicated / avoid hits are REMOVED from the suggestion and listed as cautions (never silently dropped).
   */
  card(id: string, o: { priority: number; rationale?: string; drugs?: string[]; cautions?: string[]; titleSuffix?: string } ) {
    if (this.cards.some((c) => c.id === id)) return
    const r = getRec(id)
    const cautions = [...(r.cautions ?? []), ...(o.cautions ?? [])]
    let drugs: string[] | undefined
    if (o.drugs?.length) {
      drugs = []
      for (const d of o.drugs) {
        const hits = evaluateDrugSafety([d], this.safety).filter((h) => (h.kind === 'contraindicated' || h.kind === 'avoid' || h.kind === 'allergy') && (h.severity === 'critical' || h.severity === 'high'))
        if (hits.length) cautions.unshift(`⛔ Đã loại ${drugName(d)}: ${hits.map((h) => h.message).join(' ')}`)
        else {
          drugs.push(d)
          const adj = evaluateDrugSafety([d], this.safety).filter((h) => h.kind === 'dose_adjust' || (h.kind === 'monitor' && h.severity !== 'info' && !h.message.startsWith('Metformin + thuốc cản quang')))
          for (const a of adj) cautions.push(`↘ ${a.message}`)
        }
      }
      if (this.safety.egfr === undefined && o.drugs.some((d) => ['metformin', 'empagliflozin', 'dapagliflozin', 'spironolactone', 'finerenone', 'apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban', 'sitagliptin', 'rosuvastatin', 'fenofibrate'].includes(d))) {
        cautions.unshift('⚠ Chưa có eGFR/CrCl hợp lệ – cần xét nghiệm creatinine trước khi kê/chỉnh liều các thuốc thải qua thận trong thẻ này.')
      }
    }
    this.cards.push({
      id, pillar: r.pillar, priority: o.priority,
      title: r.title + (o.titleSuffix ? ` – ${o.titleSuffix}` : ''),
      statement: r.statement, rationale: o.rationale, drugs, cautions: [...new Set(cautions)], citations: r.citations,
    })
  }
}
