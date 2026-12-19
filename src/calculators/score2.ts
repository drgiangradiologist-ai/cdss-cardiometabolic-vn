import type { ScoreRegion, Sex } from '../types/clinical'
import { round } from './units'

/**
 * SCORE2 (ESC 2021) – Supplementary Methods Table 2–4, Eur Heart J 2021;42:2439–54.
 * Áp dụng 40–69 tuổi, chưa có ASCVD/ĐTĐ/CKD/FH. Nguy cơ biến cố tim mạch tử vong + không tử vong 10 năm.
 * cage=(tuổi−60)/5; csbp=(HATT−120)/20; ctc=TC−6; chdl=(HDL−1,3)/0,5 (mmol/L)
 */
const COEF = {
  male: { age: 0.3742, smk: 0.6012, sbp: 0.2777, tc: 0.1458, hdl: -0.2698, aSmk: -0.0755, aSbp: -0.0255, aTc: -0.0281, aHdl: 0.0426, s0: 0.9605 },
  female: { age: 0.4648, smk: 0.7744, sbp: 0.3131, tc: 0.1002, hdl: -0.2606, aSmk: -0.1088, aSbp: -0.0277, aTc: -0.0226, aHdl: 0.0613, s0: 0.9776 },
} as const

const SCALE: Record<ScoreRegion, { male: [number, number]; female: [number, number] }> = {
  low: { male: [-0.5699, 0.7476], female: [-0.738, 0.7019] },
  moderate: { male: [-0.1565, 0.8009], female: [-0.3143, 0.7701] },
  high: { male: [0.3207, 0.936], female: [0.571, 0.9369] },
  very_high: { male: [0.5836, 0.8294], female: [0.9412, 0.8329] },
}

export interface Score2Input { age: number; sex: Sex; smoker: boolean; sbp: number; tc: number; hdl: number; region: ScoreRegion }

export function score2(i: Score2Input): number {
  const c = COEF[i.sex]
  const cage = (i.age - 60) / 5
  const csbp = (i.sbp - 120) / 20
  const ctc = i.tc - 6
  const chdl = (i.hdl - 1.3) / 0.5
  const smk = i.smoker ? 1 : 0
  const lp = c.age * cage + c.smk * smk + c.sbp * csbp + c.tc * ctc + c.hdl * chdl +
    c.aSmk * cage * smk + c.aSbp * cage * csbp + c.aTc * cage * ctc + c.aHdl * cage * chdl
  const uncal = 1 - c.s0 ** Math.exp(lp)
  const [s1, s2] = SCALE[i.region][i.sex]
  const cal = 1 - Math.exp(-Math.exp(s1 + s2 * Math.log(-Math.log(1 - uncal))))
  return round(cal * 100, 1)
}

/** ESC 2021 ngưỡng theo tuổi (người khỏe mạnh) */
export function score2Category(risk: number, age: number): 'low_moderate' | 'high' | 'very_high' {
  if (age < 50) return risk >= 7.5 ? 'very_high' : risk >= 2.5 ? 'high' : 'low_moderate'
  return risk >= 10 ? 'very_high' : risk >= 5 ? 'high' : 'low_moderate'
}
