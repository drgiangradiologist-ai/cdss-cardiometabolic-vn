import type { Citation, Severity } from '../types/clinical'

export type DrugClass =
  | 'biguanide' | 'su' | 'dpp4i' | 'tzd' | 'sglt2i' | 'glp1ra' | 'gip_glp1' | 'insulin' | 'agi'
  | 'acei' | 'arb' | 'arni' | 'ccb_dhp' | 'ccb_ndhp' | 'thiazide' | 'loop' | 'mra' | 'ns_mra'
  | 'beta_blocker' | 'central_alpha' | 'digoxin' | 'statin' | 'ezetimibe' | 'pcsk9i' | 'fibrate' | 'omega3'
  | 'doac' | 'vka' | 'lmwh' | 'antiplatelet' | 'levothyroxine' | 'thionamide' | 'iodine' | 'rai'
  | 'amiodarone' | 'glucocorticoid' | 'nsaid' | 'k_supplement' | 'macrolide' | 'ppi' | 'mineral' | 'orlistat'

export type PregnancyStatus = 'contraindicated' | 'avoid' | 'caution' | 'preferred'
export type CostTier = 'low' | 'mid' | 'high'

export interface RenalCtx { egfr?: number; crcl?: number; age?: number; weightKg?: number; creatinineUmol?: number }
export interface RuleHit { kind: 'contraindicated' | 'avoid' | 'dose_adjust' | 'monitor'; severity: Severity; message: string }

export interface Drug {
  id: string
  name: string
  cls: DrugClass
  pregnancy?: PregnancyStatus
  pregnancyNote?: string
  renal?: (r: RenalCtx) => RuleHit | null
  hf?: 'contraindicated' | 'avoid'
  hfNote?: string
  cost: CostTier
}

const L = (sourceId: string, extra?: Partial<Citation>): Citation => ({ sourceId, ...extra })
export const LABEL_CIT = [L('LABEL'), L('KDIGO-DM-2022')]

// ---------- Renal rule helpers ----------
const needEgfr = (fn: (e: number, r: RenalCtx) => RuleHit | null) => (r: RenalCtx) => (r.egfr === undefined ? null : fn(r.egfr, r))
const needCrcl = (fn: (c: number, r: RenalCtx) => RuleHit | null) => (r: RenalCtx) => (r.crcl === undefined ? null : fn(r.crcl, r))

const metforminRule = needEgfr((e) => {
  if (e < 30) return { kind: 'contraindicated', severity: 'high', message: `Metformin CHỐNG CHỈ ĐỊNH khi eGFR <30 (hiện ${e}) – ngừng thuốc.` }
  if (e < 45) return { kind: 'dose_adjust', severity: 'moderate', message: `eGFR 30–44 (hiện ${e}): không khởi trị mới; nếu đang dùng giảm tối đa 1000 mg/ngày, theo dõi eGFR 3 tháng/lần.` }
  if (e < 60) return { kind: 'monitor', severity: 'info', message: `eGFR 45–59: theo dõi eGFR mỗi 3–6 tháng.` }
  return null
})
const sglt2Rule = (name: string, minInit: number) => needEgfr((e) => {
  if (e < 20) return { kind: 'avoid', severity: 'moderate', message: `${name}: không khởi trị khi eGFR <20 (hiện ${e}); nếu đã dùng có thể tiếp tục đến khi lọc máu nếu dung nạp.` }
  if (e < minInit) return { kind: 'monitor', severity: 'moderate', message: `${name}: eGFR ${e} – KDIGO cho phép khởi trị từ ≥20; nhãn thuốc yêu cầu ≥${minInit} để khởi trị – đối chiếu tờ HDSD. Hiệu quả hạ glucose giảm khi eGFR <45; lợi ích tim–thận vẫn còn.` }
  if (e < 45) return { kind: 'monitor', severity: 'info', message: `${name}: eGFR ${e} – hiệu quả hạ glucose giảm (<45), lợi ích tim–thận duy trì. Cần thuốc khác nếu cần hạ glucose thêm.` }
  return null
})

// ---------- Catalogue ----------
export const DRUGS: Drug[] = [
  // Diabetes
  { id: 'metformin', name: 'Metformin', cls: 'biguanide', pregnancy: 'caution', pregnancyNote: 'Qua nhau thai; không phải lựa chọn đầu tay trong ĐTĐ thai kỳ (insulin ưu tiên).', renal: metforminRule, cost: 'low' },
  { id: 'gliclazide', name: 'Gliclazide', cls: 'su', pregnancy: 'avoid', pregnancyNote: 'Sulfonylurea: không khuyến cáo trong thai kỳ, chuyển insulin.', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: `Gliclazide: eGFR <30 – nguy cơ hạ ĐH, khởi đầu liều thấp, theo dõi sát hoặc chuyển thuốc khác.` } : null), cost: 'low' },
  { id: 'glimepiride', name: 'Glimepiride', cls: 'su', pregnancy: 'avoid', renal: needEgfr((e) => e < 30 ? { kind: 'avoid', severity: 'moderate', message: `Glimepiride: tránh khi eGFR <30 (nguy cơ hạ ĐH kéo dài).` } : e < 60 ? { kind: 'dose_adjust', severity: 'info', message: 'Glimepiride: khởi đầu 1 mg/ngày khi CKD.' } : null), cost: 'low' },
  { id: 'glibenclamide', name: 'Glibenclamide', cls: 'su', pregnancy: 'avoid', pregnancyNote: 'Qua nhau thai; không phải lựa chọn đầu tay.', renal: needEgfr((e) => e < 60 ? { kind: 'avoid', severity: 'high', message: `Glibenclamide: tránh dùng khi eGFR <60 (chất chuyển hóa có hoạt tính tích lũy → hạ ĐH kéo dài).` } : null), cost: 'low' },
  { id: 'sitagliptin', name: 'Sitagliptin', cls: 'dpp4i', pregnancy: 'avoid', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Sitagliptin: eGFR <30 → 25 mg/ngày.' } : e < 45 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Sitagliptin: eGFR 30–44 → 50 mg/ngày.' } : null), cost: 'mid' },
  { id: 'linagliptin', name: 'Linagliptin', cls: 'dpp4i', pregnancy: 'avoid', cost: 'mid' },
  { id: 'vildagliptin', name: 'Vildagliptin', cls: 'dpp4i', pregnancy: 'avoid', renal: needEgfr((e) => e < 50 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Vildagliptin: eGFR <50 → 50 mg × 1 lần/ngày.' } : null), cost: 'mid' },
  { id: 'saxagliptin', name: 'Saxagliptin', cls: 'dpp4i', pregnancy: 'avoid', hf: 'avoid', hfNote: 'Tăng nhập viện suy tim (SAVOR-TIMI 53).', renal: needEgfr((e) => e <= 45 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Saxagliptin: eGFR ≤45 → 2,5 mg/ngày.' } : null), cost: 'mid' },
  { id: 'pioglitazone', name: 'Pioglitazone', cls: 'tzd', pregnancy: 'avoid', hf: 'contraindicated', hfNote: 'Giữ dịch, tăng nhập viện suy tim.', cost: 'low' },
  { id: 'empagliflozin', name: 'Empagliflozin', cls: 'sglt2i', pregnancy: 'avoid', pregnancyNote: 'Không khuyến cáo khi mang thai (dữ liệu động vật: ảnh hưởng thận thai nhi).', renal: sglt2Rule('Empagliflozin', 20), cost: 'mid' },
  { id: 'dapagliflozin', name: 'Dapagliflozin', cls: 'sglt2i', pregnancy: 'avoid', pregnancyNote: 'Không khuyến cáo khi mang thai.', renal: sglt2Rule('Dapagliflozin', 25), cost: 'mid' },
  { id: 'liraglutide', name: 'Liraglutide', cls: 'glp1ra', pregnancy: 'avoid', pregnancyNote: 'Ngừng khi mang thai.', cost: 'high' },
  { id: 'semaglutide', name: 'Semaglutide', cls: 'glp1ra', pregnancy: 'avoid', pregnancyNote: 'Ngừng ≥2 tháng trước dự định có thai.', cost: 'high' },
  { id: 'dulaglutide', name: 'Dulaglutide', cls: 'glp1ra', pregnancy: 'avoid', cost: 'high' },
  { id: 'tirzepatide', name: 'Tirzepatide', cls: 'gip_glp1', pregnancy: 'avoid', cost: 'high' },
  { id: 'insulin_basal', name: 'Insulin nền (glargine/detemir/degludec/NPH)', cls: 'insulin', pregnancy: 'preferred', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Insulin: eGFR <30 – giảm thanh thải insulin, cân nhắc giảm liều và tăng theo dõi glucose.' } : null), cost: 'mid' },
  { id: 'insulin_bolus', name: 'Insulin bữa (nhanh/analog)', cls: 'insulin', pregnancy: 'preferred', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Insulin bữa: eGFR <30 – nguy cơ hạ ĐH, giảm liều.' } : null), cost: 'mid' },
  { id: 'acarbose', name: 'Acarbose', cls: 'agi', pregnancy: 'avoid', renal: needEgfr((e) => e < 25 ? { kind: 'avoid', severity: 'moderate', message: 'Acarbose: tránh khi eGFR <25.' } : null), cost: 'low' },
  // RAAS & antihypertensives
  { id: 'enalapril', name: 'Enalapril', cls: 'acei', pregnancy: 'contraindicated', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Enalapril: eGFR <30 – khởi đầu 2,5 mg, theo dõi K+/creatinine sau 1–2 tuần.' } : null), cost: 'low' },
  { id: 'perindopril', name: 'Perindopril', cls: 'acei', pregnancy: 'contraindicated', renal: needEgfr((e) => e < 60 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Perindopril: CrCl/eGFR 30–59 → 2,5 mg/ngày (perindopril arginine) ; <30 thận trọng, cách ngày.' } : null), cost: 'low' },
  { id: 'lisinopril', name: 'Lisinopril', cls: 'acei', pregnancy: 'contraindicated', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Lisinopril: eGFR <30 – khởi đầu 2,5–5 mg.' } : null), cost: 'low' },
  { id: 'losartan', name: 'Losartan', cls: 'arb', pregnancy: 'contraindicated', cost: 'low' },
  { id: 'telmisartan', name: 'Telmisartan', cls: 'arb', pregnancy: 'contraindicated', cost: 'low' },
  { id: 'valsartan', name: 'Valsartan', cls: 'arb', pregnancy: 'contraindicated', cost: 'low' },
  { id: 'irbesartan', name: 'Irbesartan', cls: 'arb', pregnancy: 'contraindicated', cost: 'low' },
  { id: 'sacubitril_valsartan', name: 'Sacubitril/valsartan (ARNI)', cls: 'arni', pregnancy: 'contraindicated', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'ARNI: eGFR <30 → khởi đầu 24/26 mg × 2 lần/ngày.' } : null), cost: 'high' },
  { id: 'amlodipine', name: 'Amlodipine', cls: 'ccb_dhp', pregnancy: 'caution', cost: 'low' },
  { id: 'nifedipine', name: 'Nifedipine LA/GITS', cls: 'ccb_dhp', pregnancy: 'preferred', cost: 'low' },
  { id: 'diltiazem', name: 'Diltiazem', cls: 'ccb_ndhp', pregnancy: 'caution', hf: 'contraindicated', hfNote: 'Inotrop âm – chống chỉ định HFrEF.', cost: 'low' },
  { id: 'verapamil', name: 'Verapamil', cls: 'ccb_ndhp', pregnancy: 'caution', hf: 'contraindicated', hfNote: 'Inotrop âm – chống chỉ định HFrEF.', cost: 'low' },
  { id: 'hydrochlorothiazide', name: 'Hydrochlorothiazide', cls: 'thiazide', pregnancy: 'avoid', renal: needEgfr((e) => e < 30 ? { kind: 'monitor', severity: 'moderate', message: 'Hydrochlorothiazide: kém hiệu quả khi eGFR <30 – cân nhắc lợi tiểu quai hoặc chlorthalidone.' } : null), cost: 'low' },
  { id: 'indapamide', name: 'Indapamide', cls: 'thiazide', pregnancy: 'avoid', renal: needEgfr((e) => e < 30 ? { kind: 'monitor', severity: 'moderate', message: 'Indapamide: hiệu quả giảm khi eGFR <30, theo dõi Na+/K+.' } : null), cost: 'low' },
  { id: 'chlorthalidone', name: 'Chlorthalidone', cls: 'thiazide', pregnancy: 'avoid', cost: 'low' },
  { id: 'furosemide', name: 'Furosemide', cls: 'loop', pregnancy: 'caution', cost: 'low' },
  { id: 'spironolactone', name: 'Spironolactone', cls: 'mra', pregnancy: 'avoid', pregnancyNote: 'Tác dụng kháng androgen trên thai nam.', renal: needEgfr((e) => e < 30 ? { kind: 'avoid', severity: 'high', message: `Spironolactone: tránh khi eGFR <30 (hiện ${e}) – nguy cơ tăng kali nặng.` } : e < 45 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Spironolactone: eGFR 30–44 → 12,5–25 mg/ngày hoặc cách ngày, kiểm tra K+ sau 1 tuần.' } : null), cost: 'low' },
  { id: 'eplerenone', name: 'Eplerenone', cls: 'mra', pregnancy: 'avoid', renal: needCrcl((c) => c < 30 ? { kind: 'contraindicated', severity: 'high', message: 'Eplerenone: chống chỉ định khi CrCl <30.' } : null), cost: 'mid' },
  { id: 'finerenone', name: 'Finerenone', cls: 'ns_mra', pregnancy: 'avoid', renal: needEgfr((e) => e < 25 ? { kind: 'avoid', severity: 'high', message: `Finerenone: không khởi trị khi eGFR <25 (hiện ${e}).` } : e < 60 ? { kind: 'dose_adjust', severity: 'info', message: 'Finerenone: eGFR 25–<60 → khởi đầu 10 mg/ngày.' } : null), cost: 'high' },
  { id: 'bisoprolol', name: 'Bisoprolol', cls: 'beta_blocker', pregnancy: 'caution', renal: needEgfr((e) => e < 20 ? { kind: 'dose_adjust', severity: 'info', message: 'Bisoprolol: eGFR <20 → tối đa 10 mg/ngày.' } : null), cost: 'low' },
  { id: 'carvedilol', name: 'Carvedilol', cls: 'beta_blocker', pregnancy: 'caution', cost: 'low' },
  { id: 'metoprolol_succinate', name: 'Metoprolol succinate', cls: 'beta_blocker', pregnancy: 'caution', cost: 'low' },
  { id: 'nebivolol', name: 'Nebivolol', cls: 'beta_blocker', pregnancy: 'caution', cost: 'mid' },
  { id: 'atenolol', name: 'Atenolol', cls: 'beta_blocker', pregnancy: 'avoid', pregnancyNote: 'Liên quan chậm phát triển thai.', renal: needCrcl((c) => c < 35 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Atenolol: CrCl <35 → giảm liều (tối đa 50 mg/ngày; <15: 25 mg).' } : null), cost: 'low' },
  { id: 'propranolol', name: 'Propranolol', cls: 'beta_blocker', pregnancy: 'caution', pregnancyNote: 'Dùng ngắn hạn để kiểm soát triệu chứng cường giáp.', cost: 'low' },
  { id: 'labetalol', name: 'Labetalol', cls: 'beta_blocker', pregnancy: 'preferred', cost: 'mid' },
  { id: 'methyldopa', name: 'Methyldopa', cls: 'central_alpha', pregnancy: 'preferred', cost: 'low' },
  { id: 'digoxin', name: 'Digoxin', cls: 'digoxin', pregnancy: 'caution', renal: needEgfr((e) => e < 60 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Digoxin: giảm liều khi CKD, theo dõi nồng độ, K+.' } : null), cost: 'low' },
  // Lipid
  { id: 'atorvastatin', name: 'Atorvastatin', cls: 'statin', pregnancy: 'contraindicated', pregnancyNote: 'Ngừng statin khi mang thai/cho con bú.', cost: 'low' },
  { id: 'rosuvastatin', name: 'Rosuvastatin', cls: 'statin', pregnancy: 'contraindicated', renal: needCrcl((c) => c < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Rosuvastatin: CrCl <30 → khởi đầu 5 mg, tối đa 10 mg/ngày.' } : null), cost: 'low' },
  { id: 'simvastatin', name: 'Simvastatin', cls: 'statin', pregnancy: 'contraindicated', renal: needEgfr((e) => e < 30 ? { kind: 'dose_adjust', severity: 'info', message: 'Simvastatin: eGFR <30 → khởi đầu 5–10 mg, thận trọng.' } : null), cost: 'low' },
  { id: 'pravastatin', name: 'Pravastatin', cls: 'statin', pregnancy: 'contraindicated', cost: 'low' },
  { id: 'ezetimibe', name: 'Ezetimibe', cls: 'ezetimibe', pregnancy: 'avoid', cost: 'low' },
  { id: 'pcsk9i', name: 'PCSK9i (evolocumab/alirocumab)', cls: 'pcsk9i', pregnancy: 'avoid', cost: 'high' },
  { id: 'fenofibrate', name: 'Fenofibrate', cls: 'fibrate', pregnancy: 'avoid', renal: needEgfr((e) => e < 30 ? { kind: 'avoid', severity: 'high', message: 'Fenofibrate: tránh khi eGFR <30.' } : e < 60 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Fenofibrate: eGFR 30–59 → giảm liều (≤54 mg/ngày dạng micronized-equivalent), theo dõi creatinine.' } : null), cost: 'low' },
  { id: 'icosapent_ethyl', name: 'Icosapent ethyl', cls: 'omega3', pregnancy: 'caution', cost: 'high' },
  // Antithrombotics
  { id: 'warfarin', name: 'Warfarin (VKA)', cls: 'vka', pregnancy: 'contraindicated', pregnancyNote: 'Gây quái thai (đặc biệt tuần 6–12); chuyển heparin TLPT thấp theo chuyên khoa.', cost: 'low' },
  {
    id: 'apixaban', name: 'Apixaban', cls: 'doac', pregnancy: 'contraindicated', pregnancyNote: 'DOAC: tránh khi mang thai.', cost: 'high',
    renal: (r) => {
      if (r.crcl !== undefined && r.crcl < 15) return { kind: 'avoid', severity: 'high', message: 'Apixaban: CrCl <15 – không khuyến cáo (EU).' }
      const n = [r.age !== undefined && r.age >= 80, r.weightKg !== undefined && r.weightKg <= 60, r.creatinineUmol !== undefined && r.creatinineUmol >= 133].filter(Boolean).length
      if (n >= 2) return { kind: 'dose_adjust', severity: 'moderate', message: 'Apixaban: ≥2 tiêu chí (tuổi ≥80, cân nặng ≤60 kg, creatinine ≥133 µmol/L) → 2,5 mg × 2 lần/ngày.' }
      return null
    },
  },
  { id: 'rivaroxaban', name: 'Rivaroxaban', cls: 'doac', pregnancy: 'contraindicated', cost: 'high', renal: needCrcl((c) => c < 15 ? { kind: 'avoid', severity: 'high', message: 'Rivaroxaban: CrCl <15 – không khuyến cáo.' } : c < 50 ? { kind: 'dose_adjust', severity: 'moderate', message: `Rivaroxaban (rung nhĩ): CrCl ${c} (15–49) → 15 mg/ngày, uống cùng bữa ăn.` } : null) },
  { id: 'dabigatran', name: 'Dabigatran', cls: 'doac', pregnancy: 'contraindicated', cost: 'high', renal: needCrcl((c) => c < 30 ? { kind: 'contraindicated', severity: 'high', message: `Dabigatran: CHỐNG CHỈ ĐỊNH khi CrCl <30 (hiện ${c}).` } : c < 50 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Dabigatran: CrCl 30–49 → cân nhắc 110 mg × 2 lần/ngày khi nguy cơ chảy máu cao.' } : null) },
  { id: 'edoxaban', name: 'Edoxaban', cls: 'doac', pregnancy: 'contraindicated', cost: 'high', renal: needCrcl((c) => c < 15 ? { kind: 'avoid', severity: 'high', message: 'Edoxaban: CrCl <15 – không khuyến cáo.' } : c <= 50 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Edoxaban: CrCl 15–50 → 30 mg/ngày.' } : null) },
  { id: 'enoxaparin', name: 'Enoxaparin (LMWH)', cls: 'lmwh', pregnancy: 'preferred', cost: 'mid', renal: needCrcl((c) => c < 30 ? { kind: 'dose_adjust', severity: 'moderate', message: 'Enoxaparin: CrCl <30 → 1 mg/kg × 1 lần/ngày (liều điều trị).' } : null) },
  { id: 'aspirin', name: 'Aspirin liều thấp', cls: 'antiplatelet', pregnancy: 'caution', pregnancyNote: 'Liều thấp dùng được theo chỉ định dự phòng tiền sản giật.', cost: 'low' },
  { id: 'clopidogrel', name: 'Clopidogrel', cls: 'antiplatelet', pregnancy: 'caution', cost: 'low' },
  { id: 'ticagrelor', name: 'Ticagrelor', cls: 'antiplatelet', pregnancy: 'avoid', cost: 'mid' },
  // Thyroid / adrenal
  { id: 'levothyroxine', name: 'Levothyroxine', cls: 'levothyroxine', pregnancy: 'preferred', pregnancyNote: 'Tăng liều ~20–30% khi có thai.', cost: 'low' },
  { id: 'methimazole', name: 'Methimazole/Thiamazole', cls: 'thionamide', pregnancy: 'avoid', pregnancyNote: 'Tránh trong 3 tháng đầu (bệnh lý phôi do methimazole) – dùng PTU; có thể chuyển lại sau 3 tháng đầu.', cost: 'low' },
  { id: 'ptu', name: 'Propylthiouracil (PTU)', cls: 'thionamide', pregnancy: 'preferred', pregnancyNote: 'Ưu tiên trong 3 tháng đầu; theo dõi độc gan.', cost: 'low' },
  { id: 'radioiodine', name: 'Iod phóng xạ (I-131)', cls: 'rai', pregnancy: 'contraindicated', pregnancyNote: 'Chống chỉ định tuyệt đối khi mang thai/cho con bú.', cost: 'mid' },
  { id: 'amiodarone', name: 'Amiodarone', cls: 'amiodarone', pregnancy: 'avoid', pregnancyNote: 'Nguy cơ rối loạn tuyến giáp thai nhi.', cost: 'low' },
  { id: 'prednisolone', name: 'Prednisolone', cls: 'glucocorticoid', pregnancy: 'caution', cost: 'low' },
  { id: 'hydrocortisone', name: 'Hydrocortisone', cls: 'glucocorticoid', pregnancy: 'caution', cost: 'low' },
  { id: 'dexamethasone', name: 'Dexamethasone', cls: 'glucocorticoid', pregnancy: 'caution', cost: 'low' },
  // Others
  { id: 'nsaid', name: 'NSAID (ibuprofen, diclofenac, meloxicam…)', cls: 'nsaid', pregnancy: 'avoid', pregnancyNote: 'Tránh từ tuần 20 (thiểu ối, đóng sớm ống động mạch).', hf: 'avoid', hfNote: 'Giữ muối nước, làm nặng suy tim.', renal: needEgfr((e) => e < 30 ? { kind: 'avoid', severity: 'high', message: 'NSAID: tránh khi eGFR <30.' } : e < 60 ? { kind: 'monitor', severity: 'moderate', message: 'NSAID: CKD – tránh dùng kéo dài, nguy cơ AKI và tăng K+.' } : null), cost: 'low' },
  { id: 'kcl', name: 'Kali clorid (bổ sung K+)', cls: 'k_supplement', pregnancy: 'caution', cost: 'low' },
  { id: 'clarithromycin', name: 'Clarithromycin', cls: 'macrolide', pregnancy: 'avoid', cost: 'low' },
  { id: 'omeprazole', name: 'Omeprazole/esomeprazole', cls: 'ppi', pregnancy: 'caution', cost: 'low' },
  { id: 'calcium_iron', name: 'Calci / sắt uống', cls: 'mineral', pregnancy: 'preferred', cost: 'low' },
  { id: 'orlistat', name: 'Orlistat', cls: 'orlistat', pregnancy: 'avoid', cost: 'mid' },
]

export const DRUG_INDEX = new Map(DRUGS.map((d) => [d.id, d]))
export const drugName = (id: string) => DRUG_INDEX.get(id)?.name ?? id
export const clsOf = (id: string) => DRUG_INDEX.get(id)?.cls

export const CLASS_LABEL: Record<DrugClass, string> = {
  biguanide: 'Biguanide', su: 'Sulfonylurea', dpp4i: 'Ức chế DPP-4', tzd: 'Thiazolidinedione', sglt2i: 'Ức chế SGLT2', glp1ra: 'GLP-1 RA', gip_glp1: 'GIP/GLP-1 RA', insulin: 'Insulin', agi: 'Ức chế α-glucosidase',
  acei: 'ACEi', arb: 'ARB', arni: 'ARNI', ccb_dhp: 'CCB DHP', ccb_ndhp: 'CCB non-DHP', thiazide: 'Lợi tiểu thiazide/thiazide-like', loop: 'Lợi tiểu quai', mra: 'MRA steroid', ns_mra: 'MRA không steroid',
  beta_blocker: 'Chẹn beta', central_alpha: 'Liệt giao cảm trung ương', digoxin: 'Digoxin', statin: 'Statin', ezetimibe: 'Ezetimibe', pcsk9i: 'PCSK9i', fibrate: 'Fibrate', omega3: 'Omega-3 (IPE)',
  doac: 'DOAC', vka: 'Kháng vitamin K', lmwh: 'Heparin TLPT thấp', antiplatelet: 'Kháng tiểu cầu', levothyroxine: 'Levothyroxine', thionamide: 'Kháng giáp tổng hợp', iodine: 'Iod', rai: 'Iod phóng xạ',
  amiodarone: 'Amiodarone', glucocorticoid: 'Glucocorticoid', nsaid: 'NSAID', k_supplement: 'Bổ sung kali', macrolide: 'Macrolide', ppi: 'PPI', mineral: 'Calci/sắt', orlistat: 'Orlistat',
}

export const COST_LABEL: Record<CostTier, string> = { low: 'Chi phí thấp (generic phổ biến)', mid: 'Chi phí trung bình', high: 'Chi phí cao – kiểm tra BHYT/khả năng chi trả' }
