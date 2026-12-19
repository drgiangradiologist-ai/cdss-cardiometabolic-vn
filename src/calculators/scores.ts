import { isNum, round } from './units'

/** CHA2DS2-VA (ESC 2024, bỏ tiêu chí giới) */
export function cha2ds2va(p: { hf: boolean; htn: boolean; age?: number; dm: boolean; strokeTia: boolean; vascular: boolean }) {
  const items: string[] = []
  let s = 0
  if (p.hf) { s += 1; items.push('C – Suy tim (+1)') }
  if (p.htn) { s += 1; items.push('H – Tăng huyết áp (+1)') }
  if (isNum(p.age) && p.age >= 75) { s += 2; items.push('A2 – Tuổi ≥75 (+2)') }
  else if (isNum(p.age) && p.age >= 65) { s += 1; items.push('A – Tuổi 65–74 (+1)') }
  if (p.dm) { s += 1; items.push('D – Đái tháo đường (+1)') }
  if (p.strokeTia) { s += 2; items.push('S2 – Đột quỵ/TIA/thuyên tắc (+2)') }
  if (p.vascular) { s += 1; items.push('V – Bệnh mạch máu (+1)') }
  return { score: s, items }
}

/** Burch–Wartofsky Point Scale (1993) */
export function bwps(p: { tempC?: number; cns?: number; giHepatic?: number; hr?: number; chf?: number; af: boolean; precipitant?: boolean }) {
  const items: string[] = []
  let s = 0
  const t = p.tempC
  if (isNum(t)) {
    const pts = t >= 40 ? 30 : t >= 39.4 ? 25 : t >= 38.9 ? 20 : t >= 38.3 ? 15 : t >= 37.8 ? 10 : t >= 37.2 ? 5 : 0
    if (pts) items.push(`Nhiệt độ ${t}°C (+${pts})`)
    s += pts
  }
  if (p.cns) { s += p.cns; items.push(`Thần kinh trung ương (+${p.cns})`) }
  if (p.giHepatic) { s += p.giHepatic; items.push(`Tiêu hóa–gan (+${p.giHepatic})`) }
  if (isNum(p.hr)) {
    const h = p.hr
    const pts = h >= 140 ? 25 : h >= 130 ? 20 : h >= 120 ? 15 : h >= 110 ? 10 : h >= 90 ? 5 : 0
    if (pts) items.push(`Nhịp tim ${h}/ph (+${pts})`)
    s += pts
  }
  if (p.chf) { s += p.chf; items.push(`Suy tim (+${p.chf})`) }
  if (p.af) { s += 10; items.push('Rung nhĩ (+10)') }
  if (p.precipitant) { s += 10; items.push('Yếu tố khởi phát (+10)') }
  const band = s >= 45 ? 'Gợi ý mạnh bão giáp (≥45)' : s >= 25 ? 'Nguy cơ bão giáp (25–44)' : 'Ít nghĩ bão giáp (<25)'
  return { score: s, band, items }
}

/** Áp lực thẩm thấu hiệu dụng = 2×Na + glucose (mmol/L) */
export const effectiveOsmolality = (na?: number, glucose?: number) =>
  isNum(na) && isNum(glucose) ? round(2 * na + glucose, 0) : undefined

/** Na hiệu chỉnh (Katz): Na + 1,6 × (glucose[mg/dL] − 100)/100 */
export const correctedSodium = (na?: number, glucoseMmol?: number) =>
  isNum(na) && isNum(glucoseMmol) ? round(na + 1.6 * ((glucoseMmol * 18.016 - 100) / 100), 1) : undefined

/** Khoảng trống anion = Na − (Cl + HCO3) */
export const anionGap = (na?: number, cl?: number, hco3?: number) =>
  isNum(na) && isNum(cl) && isNum(hco3) ? round(na - (cl + hco3), 0) : undefined
