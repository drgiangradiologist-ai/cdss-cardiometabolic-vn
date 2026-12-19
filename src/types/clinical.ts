// ===== Core clinical data types (session-only, no PII fields by design) =====

export type Sex = 'male' | 'female'
export type Pillar = 'diabetes' | 'thyroid_endocrine' | 'lipid_obesity' | 'cardio_renal' | 'emergency' | 'nutrition'
export type Severity = 'critical' | 'high' | 'moderate' | 'info'
export type ScoreRegion = 'low' | 'moderate' | 'high' | 'very_high'

/** Comorbidity / diagnosis codes used by the engine. */
export type Condition =
  | 't1dm' | 't2dm' | 'prediabetes' | 'gdm' | 'pregestational_dm'
  | 'hypothyroid' | 'hyperthyroid' | 'graves' | 'thyroid_nodule' | 'thyroid_cancer'
  | 'adrenal_insufficiency' | 'cushing'
  | 'dyslipidemia' | 'fh' | 'obesity'
  | 'htn' | 'ascvd_cad' | 'ascvd_stroke' | 'ascvd_pad' | 'acs_recent'
  | 'hf' | 'af' | 'ckd' | 'dialysis' | 'kidney_transplant'
  | 'cirrhosis' | 'masld' | 'prior_major_bleeding' | 'mechanical_valve' | 'mitral_stenosis_mod_severe'
  | 'pancreatitis_history' | 'mtc_men2' | 'angioedema_history' | 'bilateral_ras'
  | 'av_block_high_grade' | 'asthma' | 'frailty' | 'retinopathy' | 'neuropathy' | 'hypoglycemia_unawareness'

export type AcuteFinding =
  | 'chest_pain_rest' | 'dyspnea_rest' | 'pulmonary_edema' | 'neuro_deficit' | 'acute_vision_loss'
  | 'aki' | 'aortic_dissection_suspected' | 'hypotension_shock' | 'vomiting_unable_oral'
  | 'severe_hypoglycemia_needs_assistance' | 'syncope' | 'palpitations_unstable' | 'hypothermia'
  | 'eclampsia_signs' | 'rapid_nodule_growth_hoarseness'

export interface StormFindings {
  /** Burch–Wartofsky components (other than temp/HR/AF which come from vitals/conditions) */
  cns?: 0 | 10 | 20 | 30
  giHepatic?: 0 | 10 | 20
  chf?: 0 | 5 | 10 | 15
  precipitant?: boolean
}

export interface PatientInput {
  // Demographics / anthropometrics
  age?: number
  sex?: Sex
  weightKg?: number
  heightCm?: number
  waistCm?: number
  pregnant?: boolean
  gestationalWeeks?: number
  breastfeeding?: boolean
  smoker?: boolean
  // Vitals
  sbp?: number
  dbp?: number
  hr?: number
  tempC?: number
  spo2?: number
  mentalStatus?: 'alert' | 'confused' | 'stupor_coma'
  // Glycaemia (mmol/L, %)
  hba1c?: number
  fpg?: number
  randomGlucose?: number
  ogtt?: { fasting?: number; h1?: number; h2?: number }
  ketoneBlood?: number
  ph?: number
  hco3?: number
  chloride?: number
  // Kidney
  creatinineUmol?: number
  egfrManual?: number
  uacrMgG?: number
  // Liver
  ast?: number
  alt?: number
  // Lipids (mmol/L)
  tc?: number
  ldl?: number
  hdl?: number
  tg?: number
  // Thyroid
  tsh?: number
  ft4?: number // pmol/L
  // Electrolytes
  na?: number
  k?: number
  // Context
  lvef?: number
  diabetesDurationYears?: number
  conditions: Condition[]
  medications: string[] // drug ids from catalogue
  allergies: string // free text, kept in memory only
  acute: AcuteFinding[]
  storm?: StormFindings
  steroidPredEqMgDay?: number
  steroidWeeks?: number
  // Settings
  scoreRegion?: ScoreRegion
  costSensitive?: boolean
}

export const emptyPatient = (): PatientInput => ({
  conditions: [],
  medications: [],
  allergies: '',
  acute: [],
  scoreRegion: 'high',
})

// ===== Guideline grounding =====
export interface Citation {
  sourceId: string
  section?: string
  cor?: string // class of recommendation (ESC I/IIa/IIb/III) or ADA grade A/B/C/E
  loe?: string // level of evidence
}

export interface GuidelineSource {
  id: string
  org: string
  title: string
  year: number
  docNumber?: string
  priority: 1 | 2
  region: 'VN' | 'INT'
  url?: string
  /** 'verified' = document number/title/year confirmed against an official listing on lastChecked; 'to_verify' = must be checked before clinical use */
  verification: 'verified' | 'to_verify'
  lastChecked: string
  note?: string
}

/** A static recommendation as stored in src/guidelines/data/*.json (see src/guidelines/recommendation.schema.json) */
export interface GuidelineRecommendation {
  id: string
  pillar: Pillar
  conditions: string[]
  category: 'diagnosis' | 'target' | 'drug_class' | 'monitoring' | 'admission' | 'lifestyle' | 'safety'
  title: string
  statement: string
  drugClasses?: string[]
  citations: Citation[]
  cautions?: string[]
  triggerSummary: string
  lastReviewed: string
}

// ===== Engine output =====
export interface ValidationIssue {
  level: 'error' | 'warning' | 'info'
  field: string
  message: string
}

export interface Alert {
  id: string
  severity: Severity
  title: string
  detail: string
  actions?: string[]
  citations: Citation[]
}

export interface RecommendationCard {
  id: string
  pillar: Pillar
  priority: number // 1 = highest
  title: string
  statement: string
  rationale?: string
  drugs?: string[]
  cautions?: string[]
  citations: Citation[]
}

export type DrugAlertKind = 'contraindicated' | 'avoid' | 'dose_adjust' | 'monitor' | 'interaction' | 'allergy'
export interface DrugAlert {
  id: string
  drugs: string[]
  kind: DrugAlertKind
  severity: Severity
  message: string
  citations: Citation[]
}

export type Disposition = 'icu' | 'admit' | 'urgent' | 'outpatient'

export interface Computed {
  bmi?: number
  bmiClassAsian?: string
  waistRisk?: boolean
  egfr?: number
  egfrSource?: 'CKD-EPI 2021 (creatinine)' | 'nhập tay'
  crcl?: number
  ckdG?: string
  ckdA?: string
  kdigoRisk?: 'low' | 'moderate' | 'high' | 'very_high'
  kdigoMonitorPerYear?: string
  nonHdl?: number
  score2?: { risk: number; region: ScoreRegion; applicable: boolean; note: string }
  cvCategory?: { category: 'low_moderate' | 'moderate' | 'high' | 'very_high'; reasons: string[] }
  ldlTarget?: { mmol: number; mgdl: number; reductionPct?: number; nonHdlTarget?: number }
  metSyn?: { present: boolean; count: number; criteria: string[] }
  effOsm?: number
  correctedNa?: number
  anionGap?: number
  cha2ds2va?: { score: number; items: string[] }
  cha2ds2vasc?: number
  bwps?: { score: number; band: string; items: string[] }
  glucoseMgDl?: number
  thyroidPattern?: string
  ibwKg?: number
  adjBwKg?: number
}

export interface NutritionPlan {
  kcalPerDay?: [number, number]
  basisWeightKg?: number
  carbsPct: string
  proteinGPerKg: string
  fatPct: string
  saltG: string
  potassium: string
  fluids?: string
  notes: string[]
  citations: Citation[]
}

export interface ComparisonRow {
  topic: string
  vn: string
  intl: string
  verdict: 'same' | 'differs' | 'partial'
  relevant: boolean
  citationsVN: Citation[]
  citationsINT: Citation[]
}

export interface FormulaNote {
  name: string
  formula: string
  value?: string
  source: Citation
}

export interface CDSSResult {
  validation: ValidationIssue[]
  computed: Computed
  alerts: Alert[]
  disposition: { level: Disposition; reasons: string[] }
  recommendations: RecommendationCard[]
  drugAlerts: DrugAlert[]
  nutrition: NutritionPlan
  comparison: ComparisonRow[]
  formulas: FormulaNote[]
  missingData: string[]
}
