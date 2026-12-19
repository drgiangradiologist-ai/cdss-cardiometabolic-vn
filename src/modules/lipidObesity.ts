import type { Computed, PatientInput } from '../types/clinical'
import type { Ctx, Flags } from '../engine/context'
import { isNum, round, cholToMgDl } from '../calculators/units'
import { score2, score2Category } from '../calculators/score2'

type Cat = NonNullable<Computed['cvCategory']>['category']

/** Phân tầng nguy cơ tim mạch ESC 2021 (prevention) / ESC-EAS 2019 + SCORE2 cho người khỏe mạnh 40–69 tuổi */
export function cvRiskCategory(p: PatientInput, c: Computed, f: Flags): { cat?: Computed['cvCategory']; score2?: Computed['score2'] } {
  const vh: string[] = [], hi: string[] = [], mod: string[] = []
  const e = c.egfr, u = p.uacrMgG
  if (f.ascvd) vh.push('Bệnh tim mạch do xơ vữa đã xác định')
  if (f.dm) {
    const tod = (e !== undefined && e < 45) || (e !== undefined && e < 60 && isNum(u) && u >= 30) || (isNum(u) && u > 300) || (p.conditions.includes('retinopathy') && p.conditions.includes('neuropathy'))
    if (tod) vh.push('ĐTĐ có tổn thương cơ quan đích nặng (eGFR <45, hoặc eGFR 45–59 + UACR ≥30, hoặc UACR >300, hoặc tổn thương vi mạch ≥2 vị trí)')
    else {
      const dur = p.diabetesDurationYears
      const otherRf = p.smoker || f.htn || p.conditions.includes('dyslipidemia') || f.obesity
      if ((isNum(dur) && dur >= 10) || otherRf) hi.push('ĐTĐ không tổn thương cơ quan đích nặng, thời gian ≥10 năm hoặc có yếu tố nguy cơ khác')
      else if (isNum(p.age) && ((f.t1 && p.age < 35) || (f.t2 && p.age < 50))) mod.push(`ĐTĐ người trẻ (T1 <35 / T2 <50 tuổi), ${isNum(dur) ? `mắc ${dur} năm` : 'CHƯA RÕ thời gian mắc – giả định <10 năm'}, không yếu tố nguy cơ khác`)
      else hi.push('ĐTĐ (mặc định nguy cơ cao khi chưa đủ dữ liệu loại trừ)')
    }
  }
  if (e !== undefined && (e < 30 || (e < 45 && isNum(u) && u > 30))) vh.push(`CKD nặng (eGFR ${e}${isNum(u) ? `, UACR ${u}` : ''})`)
  else if (e !== undefined && ((e < 45) || (e < 60 && isNum(u) && u >= 30) || (isNum(u) && u > 300))) hi.push(`CKD trung bình (eGFR ${e}${isNum(u) ? `, UACR ${u}` : ''})`)
  else if (f.dialysis) vh.push('Lọc máu')
  if (p.conditions.includes('fh')) (f.ascvd ? vh : hi).push('Tăng cholesterol máu gia đình')
  if (isNum(p.tc) && p.tc > 8) hi.push(`Cholesterol TP ${p.tc} >8 mmol/L`)
  if (isNum(p.ldl) && p.ldl > 4.9) hi.push(`LDL-C ${p.ldl} >4,9 mmol/L`)
  if ((isNum(p.sbp) && p.sbp >= 180) || (isNum(p.dbp) && p.dbp >= 110)) hi.push('HA ≥180/110 mmHg')

  // SCORE2 for apparently healthy
  let s2: Computed['score2']
  const directly = vh.length || f.dm || f.ckd || p.conditions.includes('fh')
  if (!directly && isNum(p.age) && p.sex && isNum(p.sbp) && isNum(p.tc) && isNum(p.hdl)) {
    const applicable = p.age >= 40 && p.age <= 69
    if (applicable) {
      const region = p.scoreRegion ?? 'high'
      const r = score2({ age: p.age, sex: p.sex, smoker: !!p.smoker, sbp: p.sbp, tc: p.tc, hdl: p.hdl, region })
      s2 = { risk: r, region, applicable: true, note: 'SCORE2 hiệu chỉnh cho châu Âu – chưa hiệu chỉnh cho dân số Việt Nam; vùng nguy cơ do bác sĩ chọn.' }
      const sc = score2Category(r, p.age)
      if (sc === 'very_high') vh.push(`SCORE2 ${r}% (rất cao theo tuổi)`)
      else if (sc === 'high') hi.push(`SCORE2 ${r}% (cao theo tuổi)`)
      else mod.push(`SCORE2 ${r}% (thấp–trung bình)`)
    } else {
      s2 = { risk: NaN, region: p.scoreRegion ?? 'high', applicable: false, note: p.age >= 70 ? 'Tuổi ≥70: dùng SCORE2-OP (chưa tích hợp) – đánh giá lâm sàng.' : 'Tuổi <40: SCORE2 không áp dụng – cân nhắc nguy cơ suốt đời.' }
    }
  }
  let category: Cat | undefined
  let reasons: string[] = []
  if (vh.length) { category = 'very_high'; reasons = vh }
  else if (hi.length) { category = 'high'; reasons = hi }
  else if (mod.length) { category = mod.some((m) => m.startsWith('SCORE2')) ? 'low_moderate' : 'moderate'; reasons = mod }
  return { cat: category ? { category, reasons } : undefined, score2: s2 }
}

export function ldlTargetFor(cat: Cat, ldl?: number): Computed['ldlTarget'] {
  const t = cat === 'very_high' ? 1.4 : cat === 'high' ? 1.8 : 2.6
  const nh = cat === 'very_high' ? 2.2 : cat === 'high' ? 2.6 : 3.4
  const needHalf = cat === 'very_high' || cat === 'high'
  let reductionPct: number | undefined
  if (isNum(ldl) && ldl > t) {
    reductionPct = round((1 - t / ldl) * 100, 0)
    if (needHalf) reductionPct = Math.max(reductionPct, 50)
  }
  return { mmol: t, mgdl: Math.round(cholToMgDl(t)), reductionPct, nonHdlTarget: nh }
}

export function runLipidObesity(x: Ctx) {
  const { p, c, f } = x
  const pregnant = !!p.pregnant || !!p.breastfeeding

  // LDL target & intensity
  if (c.cvCategory && (isNum(p.ldl) || f.ascvd || f.dm)) {
    const t = c.ldlTarget!
    const label = { very_high: 'RẤT CAO', high: 'CAO', moderate: 'TRUNG BÌNH', low_moderate: 'THẤP–TRUNG BÌNH' }[c.cvCategory.category]
    x.card('LP-LDL-TARGET', {
      priority: isNum(p.ldl) ? 1 : 3,
      titleSuffix: `Nguy cơ ${label}: LDL-C <${t.mmol} mmol/L`,
      rationale: `Phân tầng: ${c.cvCategory.reasons.join('; ')}. ${isNum(p.ldl) ? `LDL-C hiện ${p.ldl} mmol/L (${Math.round(cholToMgDl(p.ldl))} mg/dL)${t.reductionPct ? ` → cần giảm ≥${t.reductionPct}%` : ' → đạt đích'}.` : 'Chưa có LDL-C.'}${isNum(c.nonHdl) ? ` Non-HDL-C ${c.nonHdl} (đích <${t.nonHdlTarget}).` : ''}`,
    })
    if (pregnant) {
      x.card('LP-STATIN-INTENSITY', { priority: 2, titleSuffix: 'HOÃN trong thai kỳ/cho con bú', drugs: ['atorvastatin'], rationale: 'Thai kỳ/cho con bú: ngừng/hoãn statin, ezetimibe, PCSK9i – điều chỉnh lối sống; tăng TG rất nặng trong thai kỳ cần chuyên khoa.' })
    } else if (t.reductionPct) {
      const r = t.reductionPct
      const plan = r <= 30 ? ['atorvastatin'] : r <= 50 ? ['atorvastatin', 'rosuvastatin'] : r <= 65 ? ['rosuvastatin', 'atorvastatin', 'ezetimibe'] : ['rosuvastatin', 'ezetimibe', 'pcsk9i']
      const txt = r <= 30 ? 'statin cường độ trung bình có thể đủ' : r <= 50 ? 'statin cường độ cao' : r <= 65 ? 'statin cường độ cao + ezetimibe' : 'statin cường độ cao + ezetimibe ± PCSK9i'
      const onStatin = p.medications.filter((m) => ['atorvastatin', 'rosuvastatin', 'simvastatin', 'pravastatin'].includes(m))
      x.card('LP-STATIN-INTENSITY', {
        priority: 1, drugs: plan,
        rationale: `Cần giảm ~${r}% → ${txt}.${onStatin.length ? ` Đang dùng ${onStatin.join(', ')} – tăng cường độ/phối hợp thay vì thêm statin thứ hai.` : ''}${c.cvCategory.category === 'very_high' ? ' Nguy cơ rất cao: cân nhắc phối hợp sớm statin + ezetimibe (đối chiếu ESC/EAS focused update 2025).' : ''}`,
        cautions: p.costSensitive ? ['💰 PCSK9i chi phí cao: tối ưu statin cường độ cao (atorvastatin/rosuvastatin generic) + ezetimibe trước.'] : [],
      })
    }
  }
  // Triglycerides
  if (isNum(p.tg) && p.tg >= 5.6) x.card('LP-TG-SEVERE', { priority: p.tg >= 10 ? 0 : 1, drugs: pregnant ? [] : ['fenofibrate'], rationale: `TG ${p.tg} mmol/L${p.tg >= 10 ? ' (≥10: nguy cơ viêm tụy rất cao)' : ''}.` })
  else if (isNum(p.tg) && p.tg >= 1.5 && (c.cvCategory?.category === 'high' || c.cvCategory?.category === 'very_high') && p.medications.some((m) => ['atorvastatin', 'rosuvastatin', 'simvastatin'].includes(m)) && !pregnant) {
    x.card('LP-TG-RESIDUAL', { priority: 3, drugs: ['icosapent_ethyl'], rationale: `TG ${p.tg} mmol/L trên nền statin, nguy cơ cao.` })
  }
  // SCORE2
  if (c.score2 && (c.score2.applicable || (isNum(p.age) && p.age >= 70))) x.card('LP-SCORE2', { priority: 3, rationale: c.score2.applicable ? `SCORE2 = ${c.score2.risk}% (vùng "${c.score2.region}"). ${c.score2.note}` : c.score2.note })
  // Metabolic syndrome
  if (c.metSyn && c.metSyn.count >= 3) x.card('LP-METS', { priority: 2, titleSuffix: `CÓ (${c.metSyn.count}/5 tiêu chí)`, rationale: c.metSyn.criteria.join('; ') })
  // Obesity
  if ((isNum(c.bmi) && c.bmi >= 23 || f.obesity) && !p.pregnant) {
    x.card('OB-ASIAN-BMI', { priority: 3, rationale: `BMI ${c.bmi ?? '?'} kg/m² → ${c.bmiClassAsian ?? '?'}${c.waistRisk ? '; vòng eo vượt ngưỡng châu Á' : ''}.` })
    if (!p.pregnant) {
      x.card('OB-MGMT', {
        priority: 2,
        drugs: isNum(c.bmi) && c.bmi >= 25 || f.obesity ? ['semaglutide', 'tirzepatide', 'orlistat'] : [],
        rationale: isNum(p.weightKg) ? `Mục tiêu giảm 5–10%: ${Math.round(p.weightKg * 0.05)}–${Math.round(p.weightKg * 0.1)} kg trong 3–6 tháng.${f.hf && isNum(p.lvef) && p.lvef >= 45 ? ' Suy tim EF bảo tồn + béo phì: GLP-1 RA cải thiện triệu chứng (STEP-HFpEF).' : ''}` : undefined,
        cautions: p.costSensitive ? ['💰 GLP-1 RA/tirzepatide chi phí cao – ưu tiên can thiệp lối sống có cấu trúc; orlistat là lựa chọn chi phí thấp hơn.'] : [],
      })
    }
  }
}
