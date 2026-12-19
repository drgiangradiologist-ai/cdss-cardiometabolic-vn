import type { CDSSResult, Computed, FormulaNote, PatientInput, RecommendationCard } from '../types/clinical'
import { validateInput, missingData } from './validate'
import { Ctx, type Flags } from './context'
import { evaluateDrugSafety, type SafetyCtx } from './drugSafety'
import { bmi, bmiClassAsian, waistAtRisk, idealBodyWeight, adjustedBodyWeight } from '../calculators/anthropometrics'
import { egfrCkdEpi2021, crclCockcroftGault, ckdGStage, ckdAStage, kdigoRisk } from '../calculators/renal'
import { cha2ds2va, bwps, effectiveOsmolality, correctedSodium, anionGap } from '../calculators/scores'
import { isNum, round, glucoseToMgDl } from '../calculators/units'
import { runEmergency } from '../modules/emergency'
import { runDiabetes } from '../modules/diabetes'
import { runThyroid, thyroidPattern } from '../modules/thyroid'
import { runLipidObesity, cvRiskCategory, ldlTargetFor } from '../modules/lipidObesity'
import { runCardioRenal } from '../modules/cardioRenal'
import { buildNutrition } from '../modules/nutrition'
import { buildComparison } from '../guidelines/comparison'

const ASCVD = ['ascvd_cad', 'ascvd_stroke', 'ascvd_pad', 'acs_recent'] as const

/** Điểm vào duy nhất của engine: thuần hàm, không I/O, không lưu trữ – an toàn để kiểm thử. */
export function runCDSS(raw: PatientInput): CDSSResult {
  const { issues, clean: p } = validateInput(raw)
  const has = (c: string) => p.conditions.includes(c as never)

  // ---------- Computations ----------
  const c: Computed = {}
  c.bmi = bmi(p.weightKg, p.heightCm)
  if (c.bmi !== undefined) c.bmiClassAsian = bmiClassAsian(c.bmi)
  c.waistRisk = waistAtRisk(p.waistCm, p.sex)
  c.ibwKg = idealBodyWeight(p.heightCm)
  c.adjBwKg = adjustedBodyWeight(p.weightKg, p.heightCm)
  const eCalc = egfrCkdEpi2021(p.creatinineUmol, p.age, p.sex)
  if (eCalc !== undefined) { c.egfr = eCalc; c.egfrSource = 'CKD-EPI 2021 (creatinine)' }
  else if (isNum(p.egfrManual)) { c.egfr = p.egfrManual; c.egfrSource = 'nhập tay' }
  c.crcl = crclCockcroftGault(p.creatinineUmol, p.age, p.weightKg, p.sex)
  if (has('dialysis')) {
    c.ckdG = 'G5D'
    if (c.egfr === undefined) c.egfr = 10 // treat conservatively as G5 for dose rules
    if (c.crcl === undefined) c.crcl = 10
  } else if (c.egfr !== undefined) c.ckdG = ckdGStage(c.egfr)
  if (isNum(p.uacrMgG)) c.ckdA = ckdAStage(p.uacrMgG)
  if (c.ckdG) {
    const kr = kdigoRisk(c.ckdG === 'G5D' ? 'G5' : c.ckdG, c.ckdA)
    c.kdigoRisk = kr.risk; c.kdigoMonitorPerYear = kr.monitor
  }
  if (isNum(p.tc) && isNum(p.hdl)) c.nonHdl = round(p.tc - p.hdl, 1)
  const g = p.randomGlucose ?? p.fpg
  if (isNum(g)) c.glucoseMgDl = Math.round(glucoseToMgDl(g))
  c.effOsm = effectiveOsmolality(p.na, g)
  c.correctedNa = correctedSodium(p.na, g)
  c.anionGap = anionGap(p.na, p.chloride, p.hco3)
  c.thyroidPattern = thyroidPattern(p.tsh, p.ft4)

  const dm = has('t1dm') || has('t2dm') || has('gdm') || has('pregestational_dm')
  const f: Flags = {
    dm, t1: has('t1dm'), t2: has('t2dm') || (dm && !has('t1dm') && !has('gdm')), gdm: has('gdm'), pregnant: !!p.pregnant,
    hf: has('hf'), hfref: has('hf') && isNum(p.lvef) && p.lvef <= 40, hfLvefKnown: isNum(p.lvef),
    ckd: has('ckd') || has('dialysis') || (c.egfr !== undefined && c.egfr < 60) || (isNum(p.uacrMgG) && p.uacrMgG >= 30),
    dialysis: has('dialysis'), ascvd: ASCVD.some((a) => has(a)), af: has('af'),
    htn: has('htn'), obesity: has('obesity') || (c.bmi !== undefined && c.bmi >= 25),
    elderly: isNum(p.age) && p.age >= 65, frail: has('frailty'),
    hyperthyroid: has('hyperthyroid') || has('graves'), hypothyroid: has('hypothyroid'),
  }
  if (f.af) {
    const s = cha2ds2va({ hf: f.hf, htn: f.htn || (isNum(p.sbp) && p.sbp >= 140), age: p.age, dm: f.dm, strokeTia: has('ascvd_stroke'), vascular: has('ascvd_cad') || has('ascvd_pad') || has('acs_recent') })
    c.cha2ds2va = s
    c.cha2ds2vasc = s.score + (p.sex === 'female' ? 1 : 0)
  }
  const thyro = f.hyperthyroid || (c.thyroidPattern?.startsWith('Cường giáp') ?? false)
  if (thyro) c.bwps = bwps({ tempC: p.tempC, cns: p.storm?.cns ?? (p.mentalStatus === 'stupor_coma' ? 30 : p.mentalStatus === 'confused' ? 20 : 0), giHepatic: p.storm?.giHepatic, hr: p.hr, chf: p.storm?.chf ?? (p.acute.includes('pulmonary_edema') ? 15 : 0), af: f.af, precipitant: p.storm?.precipitant })

  // Metabolic syndrome
  const crit: string[] = []
  let evaluable = 0
  if (c.waistRisk !== undefined) { evaluable++; if (c.waistRisk) crit.push(`Vòng eo ${p.waistCm} cm`) }
  if (isNum(p.tg)) { evaluable++; if (p.tg >= 1.7) crit.push(`TG ${p.tg} ≥1,7`) }
  if (isNum(p.hdl) && p.sex) { evaluable++; if (p.hdl < (p.sex === 'male' ? 1.0 : 1.3)) crit.push(`HDL-C ${p.hdl} thấp`) }
  if (isNum(p.sbp) || f.htn) { evaluable++; if (f.htn || (isNum(p.sbp) && p.sbp >= 130) || (isNum(p.dbp) && p.dbp >= 85)) crit.push(f.htn ? 'Đang điều trị THA' : `HA ${p.sbp}/${p.dbp}`) }
  if (isNum(p.fpg) || f.dm) { evaluable++; if (f.dm || (isNum(p.fpg) && p.fpg >= 5.6)) crit.push(f.dm ? 'ĐTĐ/đang điều trị' : `ĐH đói ${p.fpg} ≥5,6`) }
  if (evaluable >= 3) c.metSyn = { present: crit.length >= 3, count: crit.length, criteria: crit }

  const risk = cvRiskCategory(p, c, f)
  c.cvCategory = risk.cat
  c.score2 = risk.score2
  if (c.cvCategory) c.ldlTarget = ldlTargetFor(c.cvCategory.category, p.ldl)

  const safety: SafetyCtx = {
    egfr: c.egfr, crcl: c.crcl, age: p.age, weightKg: p.weightKg, creatinineUmol: p.creatinineUmol,
    pregnant: !!p.pregnant, breastfeeding: !!p.breastfeeding, gestationalWeeks: p.gestationalWeeks,
    hf: f.hf, hfref: f.hfref || (f.hf && !f.hfLvefKnown), k: p.k, sbp: p.sbp, hr: p.hr, alt: p.alt,
    cirrhosis: has('cirrhosis'), allergies: p.allergies ?? '', mtcMen2: has('mtc_men2'), pancreatitis: has('pancreatitis_history'),
    angioedema: has('angioedema_history'), bilateralRas: has('bilateral_ras'), avBlock: has('av_block_high_grade'), t1dm: f.t1,
    mechanicalValve: has('mechanical_valve'),
  }

  // ---------- Modules ----------
  const x = new Ctx(p, c, f, safety)
  const moduleErrors: string[] = []
  for (const [name, fn] of [['emergency', runEmergency], ['diabetes', runDiabetes], ['thyroid', runThyroid], ['lipid', runLipidObesity], ['cardio', runCardioRenal]] as const) {
    try { fn(x) } catch (err) { moduleErrors.push(`${name}: ${(err as Error).message}`) }
  }
  for (const m of moduleErrors) issues.push({ level: 'error', field: 'engine', message: `Lỗi nội bộ module ${m} – các module khác vẫn chạy. Vui lòng báo lỗi.` })

  // ---------- Drug safety (current medications) ----------
  const drugAlerts = evaluateDrugSafety(p.medications, safety)
  if (c.egfr === undefined) {
    const renalDrugs = p.medications.filter((m) => ['metformin', 'empagliflozin', 'dapagliflozin', 'spironolactone', 'eplerenone', 'finerenone', 'apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban', 'sitagliptin', 'glibenclamide', 'digoxin', 'enoxaparin', 'fenofibrate', 'rosuvastatin'].includes(m))
    if (renalDrugs.length) drugAlerts.unshift({ id: 'DA-NO-EGFR', drugs: renalDrugs, kind: 'monitor', severity: 'high', message: 'CHƯA CÓ eGFR/CrCl hợp lệ: không thể kiểm tra chỉnh liều theo thận cho các thuốc này – cần creatinine.', citations: [{ sourceId: 'KDIGO-CKD-2024' }] })
  }
  const sevRank = { critical: 0, high: 1, moderate: 2, info: 3 }
  drugAlerts.sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
  x.alerts.sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
  for (const d of drugAlerts) {
    if (d.severity === 'critical') x.alert(`RF-DRUG-${d.id}`, 'critical', 'Thuốc đang dùng bị CHẶN', d.message, d.citations)
    else if (d.severity === 'high' && (d.kind === 'contraindicated' || d.kind === 'avoid')) x.alert(`RF-DRUG-${d.id}`, 'high', d.kind === 'contraindicated' ? 'Thuốc đang dùng chống chỉ định' : 'Thuốc đang dùng cần tránh/ngừng', d.message, d.citations)
  }
  x.alerts.sort((a, b) => sevRank[a.severity] - sevRank[b.severity])

  // ---------- Fallback: never return an empty plan ----------
  const missing = missingData(p, c.egfr)
  let cards: RecommendationCard[] = x.cards.sort((a, b) => a.priority - b.priority)
  if (cards.length === 0) {
    cards = [{
      id: 'GEN-INSUFFICIENT', pillar: 'cardio_renal', priority: 9,
      title: 'Chưa đủ dữ liệu để đưa khuyến cáo chuyên biệt',
      statement: 'Chưa có bệnh lý/chỉ số nào kích hoạt khuyến cáo. Bổ sung dữ liệu tối thiểu: tuổi, giới, huyết áp, cân nặng/chiều cao, glucose/HbA1c, creatinine, bộ lipid, K+, và bệnh đồng mắc. Thực hiện tầm soát tim mạch–chuyển hóa cơ bản theo tuổi.',
      rationale: missing.length ? `Còn thiếu: ${missing.join('; ')}` : undefined,
      citations: [{ sourceId: 'ESC-PREV-2021' }, { sourceId: 'ADA-SOC-2026', section: '2' }],
    }]
  }

  // ---------- Formulas used ----------
  const formulas: FormulaNote[] = []
  if (c.bmi !== undefined) formulas.push({ name: 'BMI', formula: 'Cân nặng (kg) / chiều cao (m)²; phân loại ngưỡng châu Á', value: `${c.bmi} kg/m² – ${c.bmiClassAsian}`, source: { sourceId: 'WHO-ASIA-BMI-2004' } })
  if (eCalc !== undefined) formulas.push({ name: 'eGFR CKD-EPI 2021', formula: '142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1,200 × 0,9938^tuổi × 1,012[nữ]; κ 0,7/0,9; α −0,241/−0,302; Scr mg/dL = µmol/L ÷ 88,4', value: `${c.egfr} mL/ph/1,73m² (${c.ckdG}${c.ckdA ?? ''})`, source: { sourceId: 'KDIGO-CKD-2024' } })
  if (c.crcl !== undefined && !has('dialysis')) formulas.push({ name: 'CrCl Cockcroft–Gault', formula: '(140 − tuổi) × cân nặng / (72 × Scr mg/dL) × 0,85[nữ]', value: `${c.crcl} mL/ph`, source: { sourceId: 'LABEL' } })
  if (c.score2?.applicable) formulas.push({ name: 'SCORE2', formula: '1 − S0^exp(Σβx) rồi hiệu chỉnh vùng: 1 − exp(−exp(s1 + s2·ln(−ln(1 − p))))', value: `${c.score2.risk}% (vùng ${c.score2.region})`, source: { sourceId: 'SCORE2-2021' } })
  if (c.effOsm !== undefined) formulas.push({ name: 'Áp lực thẩm thấu hiệu dụng', formula: '2 × Na+ + glucose (mmol/L)', value: `${c.effOsm} mOsm/kg`, source: { sourceId: 'ADA-HGC-2024' } })
  if (c.correctedNa !== undefined) formulas.push({ name: 'Na+ hiệu chỉnh (Katz)', formula: 'Na + 1,6 × (glucose mg/dL − 100)/100', value: `${c.correctedNa} mmol/L`, source: { sourceId: 'JBDS-HHS-2022' } })
  if (c.anionGap !== undefined) formulas.push({ name: 'Khoảng trống anion', formula: 'Na − (Cl + HCO3)', value: `${c.anionGap} mmol/L`, source: { sourceId: 'JBDS-DKA-2023' } })
  if (c.cha2ds2va) formulas.push({ name: 'CHA2DS2-VA', formula: 'C1 H1 A2(≥75) D1 S2 V1 A1(65–74)', value: `${c.cha2ds2va.score}`, source: { sourceId: 'ESC-AF-2024' } })
  if (c.bwps) formulas.push({ name: 'Burch–Wartofsky', formula: 'Nhiệt độ + TKTW + tiêu hóa–gan + nhịp tim + suy tim + rung nhĩ + yếu tố khởi phát', value: `${c.bwps.score} – ${c.bwps.band}`, source: { sourceId: 'ATA-HYPER-2016' } })
  if (c.nonHdl !== undefined) formulas.push({ name: 'Non-HDL-C', formula: 'Cholesterol TP − HDL-C', value: `${c.nonHdl} mmol/L`, source: { sourceId: 'ESC-EAS-DYS-2019' } })

  return {
    validation: issues,
    computed: c,
    alerts: x.alerts,
    disposition: x.disposition.reasons.length ? x.disposition : { level: 'outpatient', reasons: ['Không có tiêu chuẩn nhập viện/ICU dựa trên dữ liệu đã nhập – quản lý ngoại trú, tái khám theo kế hoạch.'] },
    recommendations: cards,
    drugAlerts,
    nutrition: buildNutrition(x),
    comparison: buildComparison(p.conditions),
    formulas,
    missingData: missing,
  }
}
