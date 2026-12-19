import type { PatientInput, ValidationIssue } from '../types/clinical'
import { isNum } from '../calculators/units'

type Range = { field: keyof PatientInput | string; label: string; min: number; max: number; unit: string; get: (p: PatientInput) => number | undefined }

/** Giới hạn sinh lý có thể gặp – ngoài khoảng này coi là lỗi nhập liệu và KHÔNG dùng cho tính toán. */
export const PLAUSIBLE: Range[] = [
  { field: 'age', label: 'Tuổi', min: 0, max: 120, unit: 'năm', get: (p) => p.age },
  { field: 'weightKg', label: 'Cân nặng', min: 20, max: 350, unit: 'kg', get: (p) => p.weightKg },
  { field: 'heightCm', label: 'Chiều cao', min: 100, max: 230, unit: 'cm', get: (p) => p.heightCm },
  { field: 'waistCm', label: 'Vòng eo', min: 40, max: 250, unit: 'cm', get: (p) => p.waistCm },
  { field: 'sbp', label: 'HA tâm thu', min: 50, max: 300, unit: 'mmHg', get: (p) => p.sbp },
  { field: 'dbp', label: 'HA tâm trương', min: 20, max: 200, unit: 'mmHg', get: (p) => p.dbp },
  { field: 'hr', label: 'Nhịp tim', min: 20, max: 250, unit: 'l/ph', get: (p) => p.hr },
  { field: 'tempC', label: 'Nhiệt độ', min: 30, max: 43, unit: '°C', get: (p) => p.tempC },
  { field: 'spo2', label: 'SpO2', min: 50, max: 100, unit: '%', get: (p) => p.spo2 },
  { field: 'hba1c', label: 'HbA1c', min: 3, max: 20, unit: '%', get: (p) => p.hba1c },
  { field: 'fpg', label: 'Glucose đói', min: 0.5, max: 60, unit: 'mmol/L', get: (p) => p.fpg },
  { field: 'randomGlucose', label: 'Glucose bất kỳ', min: 0.5, max: 150, unit: 'mmol/L', get: (p) => p.randomGlucose },
  { field: 'ketoneBlood', label: 'Ceton máu (β-OHB)', min: 0, max: 15, unit: 'mmol/L', get: (p) => p.ketoneBlood },
  { field: 'ph', label: 'pH', min: 6.5, max: 7.8, unit: '', get: (p) => p.ph },
  { field: 'hco3', label: 'HCO3−', min: 1, max: 60, unit: 'mmol/L', get: (p) => p.hco3 },
  { field: 'chloride', label: 'Cl−', min: 60, max: 140, unit: 'mmol/L', get: (p) => p.chloride },
  { field: 'creatinineUmol', label: 'Creatinine', min: 10, max: 2500, unit: 'µmol/L', get: (p) => p.creatinineUmol },
  { field: 'egfrManual', label: 'eGFR nhập tay', min: 1, max: 200, unit: 'mL/ph/1,73m²', get: (p) => p.egfrManual },
  { field: 'uacrMgG', label: 'UACR', min: 0, max: 20000, unit: 'mg/g', get: (p) => p.uacrMgG },
  { field: 'ast', label: 'AST', min: 1, max: 20000, unit: 'U/L', get: (p) => p.ast },
  { field: 'alt', label: 'ALT', min: 1, max: 20000, unit: 'U/L', get: (p) => p.alt },
  { field: 'tc', label: 'Cholesterol TP', min: 1, max: 30, unit: 'mmol/L', get: (p) => p.tc },
  { field: 'ldl', label: 'LDL-C', min: 0.1, max: 25, unit: 'mmol/L', get: (p) => p.ldl },
  { field: 'hdl', label: 'HDL-C', min: 0.1, max: 5, unit: 'mmol/L', get: (p) => p.hdl },
  { field: 'tg', label: 'Triglycerid', min: 0.1, max: 150, unit: 'mmol/L', get: (p) => p.tg },
  { field: 'tsh', label: 'TSH', min: 0, max: 500, unit: 'mIU/L', get: (p) => p.tsh },
  { field: 'ft4', label: 'FT4', min: 0.5, max: 200, unit: 'pmol/L', get: (p) => p.ft4 },
  { field: 'na', label: 'Na+', min: 95, max: 200, unit: 'mmol/L', get: (p) => p.na },
  { field: 'k', label: 'K+', min: 1.5, max: 10, unit: 'mmol/L', get: (p) => p.k },
  { field: 'lvef', label: 'LVEF', min: 5, max: 85, unit: '%', get: (p) => p.lvef },
  { field: 'gestationalWeeks', label: 'Tuổi thai', min: 1, max: 43, unit: 'tuần', get: (p) => p.gestationalWeeks },
  { field: 'steroidPredEqMgDay', label: 'Liều corticoid', min: 0, max: 1000, unit: 'mg/ngày', get: (p) => p.steroidPredEqMgDay },
]

/**
 * Trả về (1) danh sách lỗi/cảnh báo, (2) bản sao input đã "làm sạch": giá trị vô lý bị loại bỏ (undefined)
 * để engine không tính sai – nhưng lỗi vẫn hiển thị rõ cho bác sĩ.
 */
export function validateInput(raw: PatientInput): { issues: ValidationIssue[]; clean: PatientInput } {
  const issues: ValidationIssue[] = []
  const clean: PatientInput = structuredClone({ ...raw, conditions: [...(raw.conditions ?? [])], medications: [...(raw.medications ?? [])], acute: [...(raw.acute ?? [])], allergies: raw.allergies ?? '' })
  const drop = (field: string) => {
    if (field.includes('.')) return
    ;(clean as unknown as Record<string, unknown>)[field] = undefined
  }

  for (const r of PLAUSIBLE) {
    const v = r.get(raw)
    if (v === undefined || v === null) continue
    if (!isNum(v)) {
      issues.push({ level: 'error', field: String(r.field), message: `${r.label}: giá trị không phải số – đã bỏ qua.` })
      drop(String(r.field))
      continue
    }
    if (v < r.min || v > r.max) {
      let msg = `${r.label} = ${v} ${r.unit} nằm ngoài giới hạn có thể gặp (${r.min}–${r.max}). Kiểm tra lại nhập liệu/đơn vị – giá trị KHÔNG được dùng để tính toán.`
      if (r.field === 'egfrManual' && v <= 0) msg = `eGFR = ${v} không hợp lệ (≤0). Nếu bệnh nhân đang lọc máu, chọn bệnh đồng mắc "Lọc máu (CKD G5D)". Chỉnh liều theo thận sẽ được coi là CHƯA XÁC ĐỊNH và áp dụng cảnh báo thận trọng.`
      if (r.field === 'k') msg = `K+ = ${v} mmol/L ngoài giới hạn sinh lý có thể sống được – nghi lỗi nhập liệu hoặc mẫu tan máu. Lấy lại mẫu khẩn; KHÔNG dùng giá trị này.`
      if (r.field === 'creatinineUmol' && v > 0 && v < 10) msg = `Creatinine = ${v} – có thể đã nhập theo mg/dL. Ứng dụng dùng µmol/L (1 mg/dL = 88,4 µmol/L).`
      if ((r.field === 'fpg' || r.field === 'randomGlucose') && v > 60) msg += ' Có thể đã nhập theo mg/dL (chia 18 để ra mmol/L).'
      if ((r.field === 'ldl' || r.field === 'tc') && v > 25) msg += ' Có thể đã nhập theo mg/dL (chia 38,67 để ra mmol/L).'
      issues.push({ level: 'error', field: String(r.field), message: msg })
      drop(String(r.field))
    }
  }
  // OGTT nested
  const o = raw.ogtt
  if (o) {
    for (const [k, v] of Object.entries(o)) {
      if (v !== undefined && (!isNum(v) || v < 1 || v > 60)) {
        issues.push({ level: 'error', field: `ogtt.${k}`, message: `NPDNG (${k}) = ${v} mmol/L không hợp lệ – đã bỏ qua.` })
        if (clean.ogtt) (clean.ogtt as Record<string, number | undefined>)[k] = undefined
      }
    }
  }

  // Cross-field logic
  if (isNum(clean.sbp) && isNum(clean.dbp) && clean.dbp >= clean.sbp) {
    issues.push({ level: 'error', field: 'dbp', message: `HA tâm trương (${clean.dbp}) ≥ tâm thu (${clean.sbp}) – kiểm tra lại. Bỏ qua giá trị huyết áp.` })
    clean.sbp = undefined; clean.dbp = undefined
  }
  if (isNum(clean.ldl) && isNum(clean.tc) && clean.ldl >= clean.tc) {
    issues.push({ level: 'error', field: 'ldl', message: `LDL-C (${clean.ldl}) ≥ cholesterol toàn phần (${clean.tc}) – không hợp lý, kiểm tra đơn vị.` })
    clean.ldl = undefined
  }
  if (isNum(clean.hdl) && isNum(clean.tc) && clean.hdl >= clean.tc) {
    issues.push({ level: 'error', field: 'hdl', message: `HDL-C (${clean.hdl}) ≥ cholesterol toàn phần – không hợp lý.` })
    clean.hdl = undefined
  }
  if (clean.pregnant && clean.sex === 'male') {
    issues.push({ level: 'error', field: 'pregnant', message: 'Giới nam nhưng đánh dấu mang thai – đã bỏ qua trạng thái thai kỳ.' })
    clean.pregnant = false
  }
  if (clean.pregnant && isNum(clean.age) && (clean.age < 12 || clean.age > 60)) {
    issues.push({ level: 'warning', field: 'pregnant', message: `Mang thai ở tuổi ${clean.age} – kiểm tra lại.` })
  }
  if (clean.pregnant && clean.gestationalWeeks === undefined) {
    issues.push({ level: 'warning', field: 'gestationalWeeks', message: 'Chưa nhập tuổi thai – không phân biệt được 3 tháng đầu (ảnh hưởng chọn PTU/methimazole). Mặc định xử lý như 3 tháng đầu.' })
  }
  if (isNum(clean.age) && clean.age < 18) {
    issues.push({ level: 'warning', field: 'age', message: 'Bệnh nhân <18 tuổi: công cụ thiết kế cho người lớn – eGFR CKD-EPI, SCORE2, liều thuốc KHÔNG áp dụng cho trẻ em.' })
  }
  if (isNum(clean.egfrManual) && isNum(clean.creatinineUmol)) {
    issues.push({ level: 'info', field: 'egfrManual', message: 'Có cả creatinine và eGFR nhập tay – ưu tiên eGFR tính từ creatinine (CKD-EPI 2021).' })
  }
  if (clean.conditions.includes('dialysis') && !clean.conditions.includes('ckd')) clean.conditions.push('ckd')
  if (isNum(clean.ketoneBlood) && clean.ketoneBlood >= 3 && clean.ph === undefined && clean.hco3 === undefined) {
    issues.push({ level: 'warning', field: 'ph', message: 'Ceton máu ≥3,0 nhưng chưa có pH/HCO3− – cần khí máu/điện giải KHẨN để loại trừ DKA.' })
  }
  if (isNum(clean.k) && (clean.k < 2.5 || clean.k >= 6.5)) {
    issues.push({ level: 'warning', field: 'k', message: `K+ ${clean.k} mmol/L ở mức nguy hiểm tính mạng – xem cảnh báo đỏ.` })
  }
  return { issues, clean }
}

/** Danh sách dữ liệu còn thiếu có ảnh hưởng tới khuyến cáo (không chặn, chỉ cảnh báo) */
export function missingData(p: PatientInput, egfr?: number): string[] {
  const m: string[] = []
  if (!isNum(p.age)) m.push('Tuổi – cần cho eGFR, SCORE2, CHA2DS2-VA, mục tiêu cá thể hóa')
  if (!p.sex) m.push('Giới – cần cho eGFR, SCORE2, vòng eo')
  if (egfr === undefined) m.push('Creatinine/eGFR – CHƯA THỂ chỉnh liều theo thận; mọi thuốc thải qua thận được gắn nhãn "cần eGFR trước khi kê"')
  if (!isNum(p.k)) m.push('Kali máu – cần trước khi khởi trị/tăng liều ACEi/ARB/ARNI/MRA/finerenone')
  if (!isNum(p.sbp)) m.push('Huyết áp – cần cho phân tầng THA và nguy cơ tim mạch')
  if (!isNum(p.weightKg) || !isNum(p.heightCm)) m.push('Cân nặng/chiều cao – cần cho BMI, CrCl (liều DOAC), dinh dưỡng')
  const dm = p.conditions.some((c) => ['t1dm', 't2dm', 'gdm', 'pregestational_dm'].includes(c))
  if (dm && !isNum(p.hba1c)) m.push('HbA1c – cần để đánh giá kiểm soát glucose')
  if ((dm || p.conditions.includes('ckd') || p.conditions.includes('htn')) && !isNum(p.uacrMgG)) m.push('UACR – cần phân giai đoạn A (albumin niệu) và chỉ định RAAi/finerenone')
  if (!isNum(p.ldl) && (dm || p.conditions.some((c) => c.startsWith('ascvd')) || p.conditions.includes('dyslipidemia'))) m.push('Bộ lipid (LDL-C) – cần để đánh giá đích LDL-C')
  if (p.conditions.some((c) => ['hypothyroid', 'hyperthyroid', 'graves', 'thyroid_nodule'].includes(c)) && !isNum(p.tsh)) m.push('TSH/FT4 – cần đánh giá chức năng tuyến giáp')
  if (p.conditions.includes('hf') && !isNum(p.lvef)) m.push('LVEF – cần phân loại HFrEF/HFmrEF/HFpEF')
  return m
}
