import type { AcuteFinding, Condition, Disposition, Pillar, Severity } from '../types/clinical'

export const CONDITION_GROUPS: { title: string; items: [Condition, string][] }[] = [
  { title: 'Đái tháo đường', items: [['t2dm', 'ĐTĐ típ 2'], ['t1dm', 'ĐTĐ típ 1'], ['prediabetes', 'Tiền ĐTĐ'], ['gdm', 'ĐTĐ thai kỳ'], ['pregestational_dm', 'ĐTĐ có trước thai kỳ'], ['retinopathy', 'Bệnh võng mạc ĐTĐ'], ['neuropathy', 'Bệnh thần kinh ĐTĐ'], ['hypoglycemia_unawareness', 'Mất nhận biết hạ ĐH']] },
  { title: 'Tuyến giáp & nội tiết', items: [['hypothyroid', 'Suy giáp'], ['hyperthyroid', 'Cường giáp'], ['graves', 'Basedow/Graves'], ['thyroid_nodule', 'Nhân giáp'], ['thyroid_cancer', 'Ung thư giáp'], ['adrenal_insufficiency', 'Suy thượng thận'], ['mtc_men2', 'Tiền sử MTC/MEN2']] },
  { title: 'Lipid – béo phì', items: [['dyslipidemia', 'Rối loạn lipid'], ['fh', 'Tăng cholesterol gia đình'], ['obesity', 'Béo phì'], ['masld', 'Gan nhiễm mỡ (MASLD)'], ['pancreatitis_history', 'Tiền sử viêm tụy']] },
  { title: 'Tim mạch – thận', items: [['htn', 'Tăng huyết áp'], ['ascvd_cad', 'Bệnh mạch vành'], ['acs_recent', 'HCVC <12 tháng'], ['ascvd_stroke', 'Đột quỵ/TIA'], ['ascvd_pad', 'Bệnh ĐM ngoại biên'], ['hf', 'Suy tim'], ['af', 'Rung nhĩ'], ['ckd', 'Bệnh thận mạn'], ['dialysis', 'Lọc máu (G5D)'], ['kidney_transplant', 'Ghép thận'], ['mechanical_valve', 'Van tim cơ học'], ['mitral_stenosis_mod_severe', 'Hẹp hai lá vừa–nặng'], ['av_block_high_grade', 'Block nhĩ thất độ cao'], ['bilateral_ras', 'Hẹp ĐM thận 2 bên']] },
  { title: 'Khác', items: [['cirrhosis', 'Xơ gan'], ['prior_major_bleeding', 'Tiền sử chảy máu nặng'], ['angioedema_history', 'Tiền sử phù mạch'], ['asthma', 'Hen phế quản'], ['frailty', 'Suy yếu (frailty)']] },
]

export const ACUTE_ITEMS: [AcuteFinding, string][] = [
  ['chest_pain_rest', 'Đau ngực khi nghỉ'], ['dyspnea_rest', 'Khó thở khi nghỉ'], ['pulmonary_edema', 'Phù phổi'], ['neuro_deficit', 'Dấu thần kinh khu trú'],
  ['acute_vision_loss', 'Giảm thị lực cấp'], ['aki', 'Tổn thương thận cấp'], ['aortic_dissection_suspected', 'Nghi bóc tách ĐMC'], ['hypotension_shock', 'Tụt HA/sốc'],
  ['vomiting_unable_oral', 'Nôn, không uống được'], ['severe_hypoglycemia_needs_assistance', 'Hạ ĐH cần người hỗ trợ'], ['syncope', 'Ngất'], ['palpitations_unstable', 'Hồi hộp/nhịp nhanh có triệu chứng'],
  ['hypothermia', 'Hạ thân nhiệt'], ['eclampsia_signs', 'Dấu hiệu tiền sản giật nặng'], ['rapid_nodule_growth_hoarseness', 'Nhân giáp lớn nhanh/khàn tiếng'],
]

export const PILLAR_LABEL: Record<Pillar, string> = {
  diabetes: 'Đái tháo đường', thyroid_endocrine: 'Tuyến giáp & nội tiết', lipid_obesity: 'Lipid – béo phì', cardio_renal: 'Tim mạch – thận', emergency: 'Cấp cứu', nutrition: 'Dinh dưỡng',
}

export const SEV_STYLE: Record<Severity, string> = {
  critical: 'border-red-600 bg-red-50 text-red-900',
  high: 'border-orange-500 bg-orange-50 text-orange-900',
  moderate: 'border-amber-400 bg-amber-50 text-amber-900',
  info: 'border-sky-300 bg-sky-50 text-sky-900',
}
export const SEV_LABEL: Record<Severity, string> = { critical: 'NGUY HIỂM', high: 'CAO', moderate: 'TRUNG BÌNH', info: 'THÔNG TIN' }

export const DISPO_STYLE: Record<Disposition, { label: string; cls: string }> = {
  icu: { label: 'ICU / HỒI SỨC', cls: 'bg-red-700 text-white' },
  admit: { label: 'NHẬP VIỆN', cls: 'bg-orange-600 text-white' },
  urgent: { label: 'KHẨN – xử trí/đánh giá trong ngày', cls: 'bg-amber-400 text-amber-950' },
  outpatient: { label: 'NGOẠI TRÚ', cls: 'bg-emerald-600 text-white' },
}
