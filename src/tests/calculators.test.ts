import { describe, it, expect } from 'vitest'
import { egfrCkdEpi2021, crclCockcroftGault, ckdGStage, ckdAStage, kdigoRisk } from '../calculators/renal'
import { score2 } from '../calculators/score2'
import { bmi, bmiClassAsian } from '../calculators/anthropometrics'
import { cha2ds2va, bwps, effectiveOsmolality, correctedSodium, anionGap } from '../calculators/scores'

describe('Calculators', () => {
  it('eGFR CKD-EPI 2021: nam 60t, Scr 1,0 mg/dL (88,4 µmol/L) ≈ 86', () => {
    expect(egfrCkdEpi2021(88.4, 60, 'male')).toBeCloseTo(86, 0)
  })
  it('eGFR CKD-EPI 2021: nữ 50t, Scr 0,7 mg/dL (61,9 µmol/L) ≈ 105 (κ=0,7 → chỉ hệ số tuổi & giới)', () => {
    expect(egfrCkdEpi2021(61.88, 50, 'female')).toBeCloseTo(105, 0)
  })
  it('eGFR trả undefined khi creatinine ≤0 hoặc thiếu tuổi/giới (không crash)', () => {
    expect(egfrCkdEpi2021(0, 60, 'male')).toBeUndefined()
    expect(egfrCkdEpi2021(-5, 60, 'male')).toBeUndefined()
    expect(egfrCkdEpi2021(100, undefined, 'male')).toBeUndefined()
  })
  it('Cockcroft–Gault: nam 70t, 70 kg, Scr 1,0 mg/dL → 68', () => {
    expect(crclCockcroftGault(88.4, 70, 70, 'male')).toBe(68)
  })
  it('CKD staging & KDIGO heat-map', () => {
    expect(ckdGStage(35)).toBe('G3b'); expect(ckdGStage(22)).toBe('G4'); expect(ckdGStage(10)).toBe('G5')
    expect(ckdAStage(25)).toBe('A1'); expect(ckdAStage(300)).toBe('A2'); expect(ckdAStage(301)).toBe('A3')
    expect(kdigoRisk('G3b', 'A3').risk).toBe('very_high')
    expect(kdigoRisk('G2', 'A1').risk).toBe('low')
  })
  it('SCORE2: nam 60t, không hút thuốc, HATT 120, TC 6, HDL 1,3, vùng thấp → 5,0% (tính tay: lp=0)', () => {
    expect(score2({ age: 60, sex: 'male', smoker: false, sbp: 120, tc: 6, hdl: 1.3, region: 'low' })).toBeCloseTo(5.0, 1)
  })
  it('SCORE2 tăng theo hút thuốc, HATT và vùng nguy cơ', () => {
    const base = { age: 55, sex: 'female' as const, smoker: false, sbp: 130, tc: 5.5, hdl: 1.3, region: 'moderate' as const }
    expect(score2({ ...base, smoker: true })).toBeGreaterThan(score2(base))
    expect(score2({ ...base, sbp: 160 })).toBeGreaterThan(score2(base))
    expect(score2({ ...base, region: 'very_high' })).toBeGreaterThan(score2(base))
  })
  it('BMI & phân loại châu Á', () => {
    expect(bmi(70, 170)).toBe(24.2)
    expect(bmiClassAsian(24.2)).toContain('Thừa cân')
    expect(bmiClassAsian(25)).toContain('Béo phì độ I')
    expect(bmi(70, 0)).toBeUndefined()
  })
  it('CHA2DS2-VA', () => {
    expect(cha2ds2va({ hf: true, htn: true, age: 76, dm: true, strokeTia: false, vascular: false }).score).toBe(5)
    expect(cha2ds2va({ hf: false, htn: false, age: 50, dm: false, strokeTia: false, vascular: false }).score).toBe(0)
  })
  it('Burch–Wartofsky', () => {
    const r = bwps({ tempC: 39.5, cns: 20, giHepatic: 10, hr: 145, chf: 5, af: true, precipitant: true })
    expect(r.score).toBe(25 + 20 + 10 + 25 + 5 + 10 + 10)
    expect(r.band).toContain('≥45')
  })
  it('Osm hiệu dụng, Na hiệu chỉnh, khoảng trống anion', () => {
    expect(effectiveOsmolality(140, 40)).toBe(320)
    expect(correctedSodium(130, 33.3)).toBeCloseTo(130 + 1.6 * ((33.3 * 18.016 - 100) / 100), 1)
    expect(anionGap(135, 98, 10)).toBe(27)
    expect(effectiveOsmolality(undefined, 40)).toBeUndefined()
  })
})
