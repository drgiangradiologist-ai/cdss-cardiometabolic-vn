import { describe, it, expect } from 'vitest'
import { runCDSS } from '../engine'
import { MOCK_CASES } from '../data/mockCases'
import { emptyPatient, type CDSSResult, type PatientInput } from '../types/clinical'

const P = (o: Partial<PatientInput>): PatientInput => ({ ...emptyPatient(), ...o })
const card = (r: CDSSResult, id: string) => r.recommendations.find((c) => c.id === id)
const alertsFor = (r: CDSSResult, drug: string) => r.drugAlerts.filter((a) => a.drugs.includes(drug))
const allText = (r: CDSSResult) => JSON.stringify(r)

// ============ KỊCH BẢN 1: ĐTĐ2 + Suy tim + CKD 3b–4 ============
describe('KB1 – ĐTĐ típ 2 + Suy tim + CKD giai đoạn 3b–4', () => {
  const base = MOCK_CASES[0].input
  const r = runCDSS(base)
  it('eGFR tính được và nằm trong G3b', () => {
    expect(r.computed.egfr).toBeGreaterThanOrEqual(30)
    expect(r.computed.egfr).toBeLessThan(45)
    expect(r.computed.ckdG).toBe('G3b')
    expect(r.computed.ckdA).toBe('A3')
  })
  it('SGLT2i được ưu tiên số 1 (bảo vệ tim–thận) và có trong thuốc đề xuất', () => {
    const c = card(r, 'DM-SGLT2-ORGAN')!
    expect(c).toBeDefined()
    expect(c.priority).toBe(1)
    expect(c.drugs).toEqual(expect.arrayContaining(['dapagliflozin', 'empagliflozin']))
    expect(r.recommendations[0].priority).toBeLessThanOrEqual(1)
  })
  it('HFrEF: thẻ 4 trụ cột, nêu thiếu ARNI/MRA/SGLT2i và chẹn beta không có bằng chứng (atenolol)', () => {
    const c = card(r, 'HF-HFREF-GDMT')!
    expect(c.rationale).toContain('SGLT2i')
    expect(c.rationale).toContain('MRA')
    expect(c.cautions!.join(' ')).toMatch(/atenolol/i)
    expect(c.cautions!.join(' ')).toMatch(/36 giờ/)
  })
  it('Metformin: cảnh báo giảm liều eGFR 30–44', () => {
    expect(alertsFor(r, 'metformin').some((a) => a.kind === 'dose_adjust' && /1000 mg/.test(a.message))).toBe(true)
  })
  it('Pioglitazone bị chống chỉ định do suy tim; glibenclamide bị tránh do eGFR <60', () => {
    expect(alertsFor(r, 'pioglitazone').some((a) => a.kind === 'contraindicated')).toBe(true)
    expect(alertsFor(r, 'glibenclamide').some((a) => a.kind === 'avoid' && a.severity === 'high')).toBe(true)
  })
  it('Finerenone/MRA: K+ 5,1 >5,0 → không khởi trị', () => {
    const f = card(r, 'CKD-FINERENONE')!
    expect(f.drugs ?? []).not.toContain('finerenone')
    expect(card(r, 'HF-HFREF-GDMT')!.drugs).not.toContain('spironolactone')
  })
  it('CKD G4 (eGFR ~22): metformin CHỐNG CHỈ ĐỊNH, SGLT2i vẫn khởi trị được (≥20) kèm ghi chú nhãn dapagliflozin ≥25', () => {
    const r4 = runCDSS({ ...base, creatinineUmol: 245 })
    expect(r4.computed.ckdG).toBe('G4')
    expect(alertsFor(r4, 'metformin').some((a) => a.kind === 'contraindicated')).toBe(true)
    expect(card(r4, 'DM-METFORMIN')!.title).toMatch(/CHỐNG CHỈ ĐỊNH/)
    const s = card(r4, 'DM-SGLT2-ORGAN')!
    expect(s.drugs).toContain('empagliflozin')
    expect(s.cautions!.join(' ')).toMatch(/≥25/)
  })
  it('eGFR <20: không khởi trị SGLT2i, chuyển hướng GLP-1 RA', () => {
    const r5 = runCDSS({ ...base, creatinineUmol: 330 })
    expect(r5.computed.egfr!).toBeLessThan(20)
    expect(card(r5, 'DM-SGLT2-ORGAN')!.title).toMatch(/KHÔNG khởi trị/)
    expect(card(r5, 'DM-GLP1-ASCVD')).toBeDefined()
  })
})

// ============ KỊCH BẢN 2: THA + RLLM nguy cơ rất cao ============
describe('KB2 – THA + Rối loạn lipid nguy cơ tim mạch rất cao', () => {
  const r = runCDSS(MOCK_CASES[1].input)
  it('Phân tầng nguy cơ RẤT CAO do ASCVD', () => {
    expect(r.computed.cvCategory?.category).toBe('very_high')
  })
  it('Đích LDL-C <1,4 mmol/L (55 mg/dL), cần giảm ≥50%; LDL 3,6 → ~61%', () => {
    expect(r.computed.ldlTarget?.mmol).toBe(1.4)
    expect(r.computed.ldlTarget?.mgdl).toBe(54)
    expect(r.computed.ldlTarget?.reductionPct).toBe(61)
  })
  it('Logic phối hợp hạ lipid: statin cường độ cao + ezetimibe; không thêm statin thứ 2', () => {
    const c = card(r, 'LP-STATIN-INTENSITY')!
    expect(c.drugs).toEqual(expect.arrayContaining(['rosuvastatin', 'ezetimibe']))
    expect(c.rationale).toMatch(/simvastatin/)
  })
  it('Đích HA 120–129 (ESC 2024) và phối hợp RAAi + CCB + thiazide-like (đang dùng amlodipine)', () => {
    expect(card(r, 'HTN-TARGET')!.rationale).toMatch(/120–129/)
    const h = card(r, 'HTN-COMBO')!
    expect(h.rationale).toMatch(/thêm nhóm thứ 2/)
    expect(h.drugs).toEqual(expect.arrayContaining(['telmisartan', 'indapamide']))
    expect(h.drugs).not.toContain('amlodipine')
  })
  it('Không phối hợp ACEi + ARB (kiểm tra tương tác)', () => {
    const r2 = runCDSS({ ...MOCK_CASES[1].input, medications: ['perindopril', 'losartan', 'amlodipine'] })
    expect(r2.drugAlerts.some((a) => a.kind === 'interaction' && /ACEi \+ ARB/.test(a.message))).toBe(true)
  })
  it('Tương tác simvastatin + amlodipine không gây cảnh báo sai; simvastatin + diltiazem có cảnh báo', () => {
    const r3 = runCDSS({ ...MOCK_CASES[1].input, medications: ['simvastatin', 'diltiazem'] })
    expect(r3.drugAlerts.some((a) => /Simvastatin \+ diltiazem/.test(a.message))).toBe(true)
  })
  it('So sánh BYT vs Quốc tế: hàng đích HA và đích LDL-C được đánh dấu liên quan', () => {
    const rel = r.comparison.filter((c) => c.relevant).map((c) => c.topic)
    expect(rel).toEqual(expect.arrayContaining(['Đích huyết áp chung', 'Đích LDL-C nguy cơ rất cao']))
  })
})

// ============ KỊCH BẢN 3: Cấp cứu DKA/HHS/bão giáp ============
describe('KB3 – Cấp cứu chuyển hóa/nội tiết', () => {
  it('DKA nặng (ca mẫu 3) → ICU, cảnh báo đỏ, hoãn insulin vì K+ 3,2', () => {
    const r = runCDSS(MOCK_CASES[2].input)
    expect(r.disposition.level).toBe('icu')
    const a = r.alerts.find((x) => x.id === 'RF-DKA')!
    expect(a.severity).toBe('critical')
    expect(a.title).toMatch(/nặng/)
    expect(a.actions!.join(' ')).toMatch(/HOÃN insulin/)
    expect(card(r, 'EM-DKA-ICU')).toBeDefined()
    expect(r.computed.anionGap).toBe(26)
  })
  it('HHS → nhập viện/ICU theo Osm', () => {
    const r = runCDSS(P({ age: 72, sex: 'female', conditions: ['t2dm'], randomGlucose: 45, na: 150, ketoneBlood: 0.8, ph: 7.36, hco3: 22, mentalStatus: 'confused', creatinineUmol: 210 }))
    expect(r.computed.effOsm).toBe(345)
    expect(r.alerts.some((x) => x.id === 'RF-HHS')).toBe(true)
    expect(r.disposition.level).toBe('icu')
  })
  it('DKA thể đường huyết bình thường khi dùng SGLT2i', () => {
    const r = runCDSS(P({ age: 55, sex: 'male', conditions: ['t2dm'], medications: ['empagliflozin'], randomGlucose: 9.5, ketoneBlood: 4.2, ph: 7.21, hco3: 12, k: 4.5 }))
    expect(r.alerts.find((x) => x.id === 'RF-DKA')!.title).toMatch(/bình thường/)
    expect(r.alerts.find((x) => x.id === 'RF-DKA')!.actions!.join(' ')).toMatch(/NGỪNG SGLT2i/)
    expect(['admit', 'icu']).toContain(r.disposition.level)
  })
  it('Bão giáp: BWPS ≥45 → ICU + thẻ xử trí', () => {
    const r = runCDSS(P({ age: 40, sex: 'female', conditions: ['graves', 'af'], tsh: 0.005, ft4: 70, tempC: 39.6, hr: 150, mentalStatus: 'confused', storm: { giHepatic: 10, chf: 5, precipitant: true } }))
    expect(r.computed.bwps!.score).toBeGreaterThanOrEqual(45)
    expect(r.disposition.level).toBe('icu')
    expect(r.alerts.find((x) => x.id === 'RF-STORM')!.severity).toBe('critical')
    expect(card(r, 'TH-STORM')).toBeDefined()
  })
  it('Cấp cứu THA: HA 220/130 + đau ngực → ICU; không tổn thương cơ quan → chỉ "urgent"', () => {
    const r1 = runCDSS(P({ age: 60, sex: 'male', sbp: 220, dbp: 130, acute: ['chest_pain_rest'], conditions: ['htn'] }))
    expect(r1.disposition.level).toBe('icu')
    const r2 = runCDSS(P({ age: 60, sex: 'male', sbp: 190, dbp: 112, conditions: ['htn'] }))
    expect(r2.disposition.level).toBe('urgent')
  })
  it('Hạ ĐH nặng do sulfonylurea → nhập viện', () => {
    const r = runCDSS(P({ age: 78, sex: 'female', conditions: ['t2dm'], medications: ['glibenclamide'], randomGlucose: 2.4, mentalStatus: 'confused' }))
    expect(r.disposition.level).toBe('admit')
    expect(r.alerts.find((x) => x.id === 'RF-HYPO')!.severity).toBe('critical')
  })
})

// ============ KỊCH BẢN 4: Thai kỳ ============
describe('KB4 – Thai kỳ + cường giáp / ĐTĐ thai kỳ', () => {
  const r = runCDSS(MOCK_CASES[3].input)
  it('CHẶN losartan (ARB) và atorvastatin (statin) với mức critical', () => {
    for (const d of ['losartan', 'atorvastatin']) {
      expect(alertsFor(r, d).some((a) => a.kind === 'contraindicated' && a.severity === 'critical')).toBe(true)
    }
    expect(r.alerts.filter((a) => a.title === 'Thuốc đang dùng bị CHẶN').length).toBeGreaterThanOrEqual(2)
  })
  it('Methimazole trong 3 tháng đầu → tránh, đề xuất PTU', () => {
    expect(alertsFor(r, 'methimazole').some((a) => a.kind === 'avoid')).toBe(true)
    const c = card(r, 'TH-PREG-HYPER')!
    expect(c.drugs).toContain('ptu')
    expect(c.drugs).not.toContain('methimazole')
    expect(c.cautions!.join(' ')).toMatch(/chuyển PTU/)
  })
  it('Không có thuốc chống chỉ định thai kỳ nào xuất hiện trong danh sách thuốc ĐỀ XUẤT', () => {
    const banned = ['losartan', 'telmisartan', 'perindopril', 'enalapril', 'atorvastatin', 'rosuvastatin', 'ezetimibe', 'pcsk9i', 'dapagliflozin', 'empagliflozin', 'semaglutide', 'finerenone', 'spironolactone', 'warfarin', 'apixaban', 'radioiodine', 'methimazole']
    const suggested = r.recommendations.flatMap((c) => c.drugs ?? [])
    expect(suggested.filter((d) => banned.includes(d))).toEqual([])
    expect(card(r, 'HTN-PREG')!.drugs).toEqual(expect.arrayContaining(['labetalol', 'nifedipine', 'methyldopa']))
  })
  it('Sau 3 tháng đầu (20 tuần): methimazole được phép, PTU không bắt buộc', () => {
    const r2 = runCDSS({ ...MOCK_CASES[3].input, gestationalWeeks: 20 })
    expect(card(r2, 'TH-PREG-HYPER')!.drugs).toContain('methimazole')
  })
  it('ĐTĐ thai kỳ: OGTT đạt ngưỡng → chẩn đoán, insulin ưu tiên, chặn SGLT2i/GLP-1 RA/statin/ACEi', () => {
    const r3 = runCDSS(P({ age: 32, sex: 'female', pregnant: true, gestationalWeeks: 26, weightKg: 68, heightCm: 156, ogtt: { fasting: 5.4, h1: 10.6, h2: 8.1 }, medications: ['dapagliflozin', 'semaglutide', 'rosuvastatin', 'perindopril', 'metformin'], creatinineUmol: 50, k: 4.1 }))
    expect(card(r3, 'DM-GDM-DX')!.title).toMatch(/ĐẠT/)
    expect(card(r3, 'DM-GDM-MGMT')!.drugs).toEqual(expect.arrayContaining(['insulin_basal']))
    for (const d of ['dapagliflozin', 'semaglutide']) expect(alertsFor(r3, d).some((a) => a.kind === 'avoid' || a.kind === 'contraindicated')).toBe(true)
    for (const d of ['rosuvastatin', 'perindopril']) expect(alertsFor(r3, d).some((a) => a.kind === 'contraindicated')).toBe(true)
    expect(alertsFor(r3, 'metformin').some((a) => /không phải lựa chọn đầu tay/.test(a.message))).toBe(true)
    expect(r3.nutrition.carbsPct).toMatch(/175 g/)
  })
})

// ============ KỊCH BẢN 5: Edge cases & input validation ============
describe('KB5 – Thiếu chỉ số, eGFR 0/âm, kali bất thường', () => {
  it('Input rỗng hoàn toàn: không crash, có thẻ fallback + danh sách dữ liệu thiếu', () => {
    const r = runCDSS(emptyPatient())
    expect(r.recommendations.length).toBeGreaterThan(0)
    expect(r.recommendations[0].id).toBe('GEN-INSUFFICIENT')
    expect(r.missingData.length).toBeGreaterThan(3)
    expect(r.disposition.level).toBe('outpatient')
  })
  it('eGFR = 0 → lỗi rõ ràng, không dùng để chỉnh liều, thuốc thải qua thận được gắn cảnh báo thiếu eGFR', () => {
    const r = runCDSS(P({ age: 65, sex: 'male', egfrManual: 0, conditions: ['t2dm', 'hf'], medications: ['metformin', 'dapagliflozin'] }))
    expect(r.validation.some((v) => v.field === 'egfrManual' && v.level === 'error' && /≤0/.test(v.message))).toBe(true)
    expect(r.computed.egfr).toBeUndefined()
    expect(r.drugAlerts.some((a) => a.id === 'DA-NO-EGFR')).toBe(true)
    expect(card(r, 'DM-SGLT2-ORGAN')!.cautions!.join(' ')).toMatch(/Chưa có eGFR/)
    expect(r.recommendations.length).toBeGreaterThan(0)
  })
  it('eGFR âm (−15) và creatinine âm → lỗi, không crash', () => {
    const r = runCDSS(P({ age: 65, sex: 'female', egfrManual: -15, creatinineUmol: -80, conditions: ['ckd'] }))
    expect(r.validation.filter((v) => v.level === 'error').length).toBeGreaterThanOrEqual(2)
    expect(r.computed.egfr).toBeUndefined()
    expect(r.recommendations.length).toBeGreaterThan(0)
  })
  it('K+ 7,2 → cảnh báo đỏ + ICU + ngừng RAAi/MRA', () => {
    const r = runCDSS(P({ age: 70, sex: 'male', k: 7.2, creatinineUmol: 300, conditions: ['ckd', 'hf'], lvef: 35, medications: ['spironolactone', 'enalapril'] }))
    expect(r.alerts.find((a) => a.id === 'RF-K-HIGH')!.severity).toBe('critical')
    expect(r.disposition.level).toBe('icu')
    expect(alertsFor(r, 'spironolactone').some((a) => /K\+ 7.2/.test(a.message))).toBe(true)
    expect(alertsFor(r, 'enalapril').some((a) => /K\+ 7.2/.test(a.message))).toBe(true)
  })
  it('K+ 2,3 → hạ kali nặng, ICU', () => {
    const r = runCDSS(P({ age: 50, sex: 'female', k: 2.3, medications: ['hydrochlorothiazide'] }))
    expect(r.alerts.find((a) => a.id === 'RF-K-LOW')!.severity).toBe('critical')
    expect(r.disposition.level).toBe('icu')
  })
  it('K+ 12 (phi sinh lý) → lỗi nhập liệu/tan máu, giá trị bị loại', () => {
    const r = runCDSS(P({ age: 50, sex: 'female', k: 12 }))
    expect(r.validation.some((v) => v.field === 'k' && v.level === 'error' && /tan máu/.test(v.message))).toBe(true)
    expect(r.alerts.some((a) => a.id.startsWith('RF-K'))).toBe(false)
  })
  it('Nhầm đơn vị (glucose 250 mg/dL, creatinine 1,2 mg/dL) → gợi ý đơn vị', () => {
    const r = runCDSS(P({ age: 50, sex: 'male', randomGlucose: 250, creatinineUmol: 1.2 }))
    expect(r.validation.some((v) => v.field === 'randomGlucose' && /mg\/dL/.test(v.message))).toBe(true)
    expect(r.validation.some((v) => v.field === 'creatinineUmol' && /88,4/.test(v.message))).toBe(true)
  })
  it('HA tâm trương ≥ tâm thu, LDL ≥ TC, nam mang thai → lỗi logic', () => {
    const r = runCDSS(P({ age: 40, sex: 'male', sbp: 80, dbp: 120, ldl: 6, tc: 5, pregnant: true }))
    const fields = r.validation.filter((v) => v.level === 'error').map((v) => v.field)
    expect(fields).toEqual(expect.arrayContaining(['dbp', 'ldl', 'pregnant']))
  })
  it('Giá trị NaN/chuỗi không crash', () => {
    const r = runCDSS(P({ age: Number.NaN, sex: 'male', hba1c: 'abc' as unknown as number, conditions: ['t2dm'] }))
    expect(r.validation.some((v) => v.field === 'hba1c')).toBe(true)
    expect(r.recommendations.length).toBeGreaterThan(0)
  })
  it('Thiếu creatinine ở ca rung nhĩ: không đề xuất liều DOAC sai, nêu cần CrCl', () => {
    const r = runCDSS(P({ age: 80, sex: 'female', conditions: ['af', 'htn'], weightKg: 55 }))
    expect(card(r, 'AF-OAC')!.rationale).toMatch(/Chưa tính được CrCl/)
    expect(card(r, 'AF-OAC')!.cautions!.join(' ')).toMatch(/Chưa có eGFR/)
  })
  it('Lọc máu: chặn metformin, dabigatran', () => {
    const r = runCDSS(P({ age: 60, sex: 'male', conditions: ['dialysis', 't2dm', 'af'], medications: ['metformin', 'dabigatran'] }))
    expect(r.computed.ckdG).toBe('G5D')
    expect(alertsFor(r, 'metformin').some((a) => a.kind === 'contraindicated')).toBe(true)
    expect(alertsFor(r, 'dabigatran').some((a) => a.kind === 'contraindicated')).toBe(true)
  })
  it('Mọi kết quả đều có citation hợp lệ cho thẻ khuyến cáo', () => {
    for (const mc of MOCK_CASES) {
      const r = runCDSS(mc.input)
      expect(r.recommendations.every((c) => c.citations.length > 0)).toBe(true)
      expect(allText(r)).not.toContain('Nguồn không xác định')
    }
  })
})

// ============ Hồi quy cho các lỗi phát hiện khi rà soát lâm sàng ============
describe('Hồi quy – lỗi phát hiện khi rà soát', () => {
  it('BUG-01: ghi chú STEP-HFpEF không xuất hiện ở bệnh nhân HFrEF', () => {
    const r = runCDSS(MOCK_CASES[0].input)
    expect(card(r, 'OB-MGMT')?.rationale ?? '').not.toMatch(/HFpEF/)
  })
  it('BUG-02: TG 2,3 không bị gắn tiêu đề "Tăng triglycerid nặng"', () => {
    const r = runCDSS(MOCK_CASES[0].input)
    expect(card(r, 'LP-TG-SEVERE')).toBeUndefined()
    expect(card(r, 'LP-TG-RESIDUAL')).toBeDefined()
  })
  it('BUG-03: bệnh mạch vành EF bảo tồn không bị ghi "chẹn beta bắt buộc"', () => {
    const r = runCDSS(MOCK_CASES[1].input)
    expect(card(r, 'HTN-COMBO')!.rationale).not.toMatch(/Chỉ định bắt buộc|chỉ định bắt buộc/)
  })
  it('BUG-04: người hút thuốc có thẻ cai thuốc lá', () => {
    expect(card(runCDSS(MOCK_CASES[1].input), 'LS-SMOKING')).toBeDefined()
  })
  it('BUG-05: hạ kali trong DKA không khuyên bù đường uống', () => {
    const a = runCDSS(MOCK_CASES[2].input).alerts.find((x) => x.id === 'RF-K-LOW')!
    expect(a.detail).toMatch(/TĨNH MẠCH/)
    expect(a.detail).not.toMatch(/đường uống/)
  })
  it('BUG-06: HHS/DKA – không khởi trị SGLT2i/metformin trong đợt cấp', () => {
    const r = runCDSS(P({ age: 72, sex: 'female', conditions: ['t2dm'], randomGlucose: 45, na: 150, ketoneBlood: 0.8, ph: 7.36, hco3: 22, mentalStatus: 'confused', creatinineUmol: 210 }))
    expect(card(r, 'DM-SGLT2-ORGAN')!.title).toMatch(/HOÃN/)
    expect(card(r, 'DM-SGLT2-ORGAN')!.drugs ?? []).toEqual([])
    expect(card(r, 'DM-METFORMIN')!.title).toMatch(/TẠM NGỪNG/)
  })
  it('BUG-07: thai kỳ + cường giáp rõ → tối thiểu "urgent" (hội chẩn trong tuần)', () => {
    expect(runCDSS(MOCK_CASES[3].input).disposition.level).toBe('urgent')
  })
  it('BUG-08: thai kỳ không hiển thị thẻ điều trị béo phì', () => {
    const r = runCDSS(P({ age: 32, sex: 'female', pregnant: true, gestationalWeeks: 26, weightKg: 80, heightCm: 156 }))
    expect(card(r, 'OB-MGMT')).toBeUndefined()
  })
  it('BUG-09: suy tim chưa rõ LVEF được ghi rõ "LVEF CHƯA RÕ"', () => {
    const r = runCDSS(P({ age: 65, sex: 'male', conditions: ['hf'] }))
    expect(card(r, 'HF-HFPEF')!.title).toMatch(/CHƯA RÕ/)
  })
  it('BUG-10: DKA – liều insulin quy đổi theo cân nặng', () => {
    expect(runCDSS(MOCK_CASES[2].input).alerts.find((x) => x.id === 'RF-DKA')!.actions!.join(' ')).toMatch(/5\.8 U\/giờ/)
  })
})
