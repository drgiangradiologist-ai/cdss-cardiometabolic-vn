import type { PatientInput } from '../types/clinical'

/** Ca bệnh mẫu – dữ liệu GIẢ LẬP, ẩn danh hoàn toàn (không có PII). */
export interface MockCase { id: string; label: string; summary: string; input: PatientInput }

export const MOCK_CASES: MockCase[] = [
  {
    id: 'case1', label: 'Ca 1 – Nam 68t: ĐTĐ2 + Suy tim EF giảm + CKD 3b',
    summary: 'ĐTĐ típ 2 15 năm, HFrEF (LVEF 30%), CKD G3b–A3, đang dùng metformin liều cao, glibenclamide, pioglitazone, enalapril, atenolol.',
    input: {
      age: 68, sex: 'male', weightKg: 72, heightCm: 165, waistCm: 98, smoker: false,
      sbp: 138, dbp: 82, hr: 84, spo2: 95,
      hba1c: 8.4, fpg: 9.2, creatinineUmol: 165, uacrMgG: 420,
      ldl: 2.9, hdl: 0.9, tc: 4.8, tg: 2.3, na: 136, k: 5.1, alt: 28, ast: 30,
      lvef: 30, diabetesDurationYears: 15,
      conditions: ['t2dm', 'hf', 'ckd', 'htn', 'ascvd_cad', 'dyslipidemia'],
      medications: ['metformin', 'glibenclamide', 'pioglitazone', 'enalapril', 'atenolol', 'furosemide', 'simvastatin'],
      allergies: '', acute: [], scoreRegion: 'high',
    },
  },
  {
    id: 'case2', label: 'Ca 2 – Nữ 58t: THA + RLLM + bệnh mạch vành (nguy cơ rất cao)',
    summary: 'THA độ 2, đặt stent mạch vành 2 năm, LDL-C 3,6 mmol/L dù simvastatin 20 mg; hút thuốc.',
    input: {
      age: 58, sex: 'female', weightKg: 64, heightCm: 154, waistCm: 88, smoker: true,
      sbp: 164, dbp: 96, hr: 78,
      fpg: 6.1, hba1c: 6.0, creatinineUmol: 78, uacrMgG: 18,
      tc: 5.9, ldl: 3.6, hdl: 1.1, tg: 2.4, k: 4.3, na: 139, alt: 25,
      conditions: ['htn', 'dyslipidemia', 'ascvd_cad'],
      medications: ['amlodipine', 'simvastatin', 'aspirin'],
      allergies: '', acute: [], scoreRegion: 'high',
    },
  },
  {
    id: 'case3', label: 'Ca 3 – Nam 24t: ĐTĐ típ 1 – Nhiễm toan ceton (DKA) nặng',
    summary: 'Bỏ insulin 3 ngày, nôn, lơ mơ. Glucose 28 mmol/L, ceton 5,8, pH 6,98, HCO3 7, K+ 3,2.',
    input: {
      age: 24, sex: 'male', weightKg: 58, heightCm: 170,
      sbp: 96, dbp: 58, hr: 124, tempC: 37.6, spo2: 97, mentalStatus: 'confused',
      randomGlucose: 28, ketoneBlood: 5.8, ph: 6.98, hco3: 7, chloride: 98, na: 131, k: 3.2, creatinineUmol: 140,
      conditions: ['t1dm'], medications: ['insulin_basal', 'insulin_bolus'], allergies: '', acute: ['vomiting_unable_oral'], scoreRegion: 'high',
    },
  },
  {
    id: 'case4', label: 'Ca 4 – Nữ 29t: Thai 9 tuần + Cường giáp Graves (đang dùng thuốc chống chỉ định)',
    summary: 'Graves đang dùng methimazole; THA mạn dùng losartan; RLLM dùng atorvastatin; mới phát hiện có thai 9 tuần.',
    input: {
      age: 29, sex: 'female', weightKg: 52, heightCm: 158, pregnant: true, gestationalWeeks: 9,
      sbp: 136, dbp: 86, hr: 112, tempC: 37.4,
      tsh: 0.01, ft4: 38, creatinineUmol: 55, k: 4.0, na: 138, alt: 30, ldl: 3.4, tc: 5.6, hdl: 1.4, tg: 1.6,
      conditions: ['graves', 'hyperthyroid', 'htn', 'dyslipidemia'],
      medications: ['methimazole', 'losartan', 'atorvastatin', 'propranolol'],
      allergies: '', acute: [], scoreRegion: 'high',
    },
  },
]
