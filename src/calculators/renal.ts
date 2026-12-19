import { creatUmolToMgDl, isNum, round } from './units'

/**
 * CKD-EPI 2021 (không dùng hệ số chủng tộc) – Inker et al., NEJM 2021.
 * eGFR = 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^tuổi × 1.012 [nữ]
 * κ = 0.7 (nữ) / 0.9 (nam); α = −0.241 (nữ) / −0.302 (nam); Scr tính bằng mg/dL.
 */
export function egfrCkdEpi2021(creatUmol?: number, age?: number, sex?: 'male' | 'female'): number | undefined {
  if (!isNum(creatUmol) || !isNum(age) || !sex || creatUmol <= 0 || age < 18) return undefined
  const scr = creatUmolToMgDl(creatUmol)
  const female = sex === 'female'
  const k = female ? 0.7 : 0.9
  const a = female ? -0.241 : -0.302
  const v = 142 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -1.2 * 0.9938 ** age * (female ? 1.012 : 1)
  return round(v, 0)
}

/** Cockcroft–Gault (mL/phút): (140 − tuổi) × cân nặng / (72 × Scr mg/dL) × 0.85 [nữ] – dùng chỉnh liều DOAC */
export function crclCockcroftGault(creatUmol?: number, age?: number, weightKg?: number, sex?: 'male' | 'female'): number | undefined {
  if (!isNum(creatUmol) || !isNum(age) || !isNum(weightKg) || !sex || creatUmol <= 0) return undefined
  const scr = creatUmolToMgDl(creatUmol)
  const v = ((140 - age) * weightKg) / (72 * scr) * (sex === 'female' ? 0.85 : 1)
  return round(v, 0)
}

export function ckdGStage(egfr: number): string {
  if (egfr >= 90) return 'G1'
  if (egfr >= 60) return 'G2'
  if (egfr >= 45) return 'G3a'
  if (egfr >= 30) return 'G3b'
  if (egfr >= 15) return 'G4'
  return 'G5'
}

/** UACR mg/g: A1 <30, A2 30–300, A3 >300 */
export function ckdAStage(uacr: number): string {
  if (uacr < 30) return 'A1'
  if (uacr <= 300) return 'A2'
  return 'A3'
}

type Risk = 'low' | 'moderate' | 'high' | 'very_high'
const HEAT: Record<string, [Risk, Risk, Risk]> = {
  G1: ['low', 'moderate', 'high'],
  G2: ['low', 'moderate', 'high'],
  G3a: ['moderate', 'high', 'very_high'],
  G3b: ['high', 'very_high', 'very_high'],
  G4: ['very_high', 'very_high', 'very_high'],
  G5: ['very_high', 'very_high', 'very_high'],
}
/** Số lần theo dõi/năm theo bản đồ nhiệt KDIGO */
const MONITOR: Record<string, [string, string, string]> = {
  G1: ['1 (nếu có CKD)', '1', '2'],
  G2: ['1 (nếu có CKD)', '1', '2'],
  G3a: ['1', '2', '3'],
  G3b: ['2', '3', '3'],
  G4: ['3', '3', '≥4'],
  G5: ['≥4', '≥4', '≥4'],
}

export function kdigoRisk(g: string, a?: string): { risk: Risk; monitor: string } {
  const idx = a === 'A3' ? 2 : a === 'A2' ? 1 : 0
  return { risk: HEAT[g][idx], monitor: MONITOR[g][idx] }
}
