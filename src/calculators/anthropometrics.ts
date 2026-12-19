import { isNum, round } from './units'

/** BMI = cân nặng (kg) / chiều cao (m)^2 */
export function bmi(weightKg?: number, heightCm?: number): number | undefined {
  if (!isNum(weightKg) || !isNum(heightCm) || weightKg <= 0 || heightCm <= 0) return undefined
  return round(weightKg / (heightCm / 100) ** 2, 1)
}

/** WHO Asia-Pacific (WPRO 2000) / BYT QĐ 2892/QĐ-BYT */
export function bmiClassAsian(b: number): string {
  if (b < 18.5) return 'Gầy (<18,5)'
  if (b < 23) return 'Bình thường (18,5–22,9)'
  if (b < 25) return 'Thừa cân (23–24,9)'
  if (b < 30) return 'Béo phì độ I (25–29,9)'
  return 'Béo phì độ II (≥30)'
}

/** Vòng eo nguy cơ (IDF người châu Á): nam ≥90 cm, nữ ≥80 cm */
export function waistAtRisk(waistCm?: number, sex?: 'male' | 'female'): boolean | undefined {
  if (!isNum(waistCm) || !sex) return undefined
  return sex === 'male' ? waistCm >= 90 : waistCm >= 80
}

/** Cân nặng lý tưởng theo BMI 22 (thực hành dinh dưỡng VN); cân nặng hiệu chỉnh = IBW + 0,25 × (thực − IBW) */
export function idealBodyWeight(heightCm?: number): number | undefined {
  if (!isNum(heightCm) || heightCm <= 0) return undefined
  return round(22 * (heightCm / 100) ** 2, 1)
}
export function adjustedBodyWeight(weightKg?: number, heightCm?: number): number | undefined {
  const ibw = idealBodyWeight(heightCm)
  if (!isNum(weightKg) || ibw === undefined) return undefined
  return weightKg > ibw ? round(ibw + 0.25 * (weightKg - ibw), 1) : weightKg
}
