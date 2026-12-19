import type { Ctx } from '../engine/context'
import { isNum } from '../calculators/units'

export function runDiabetes(x: Ctx) {
  const { p, c, f } = x
  const e = c.egfr

  // ---------- Diagnosis from labs if not yet diagnosed ----------
  if (!f.dm && !p.pregnant) {
    const dmLab = (isNum(p.hba1c) && p.hba1c >= 6.5) || (isNum(p.fpg) && p.fpg >= 7.0) || (isNum(p.ogtt?.h2) && p.ogtt!.h2! >= 11.1)
    const preLab = (isNum(p.hba1c) && p.hba1c >= 5.7 && p.hba1c < 6.5) || (isNum(p.fpg) && p.fpg >= 5.6 && p.fpg < 7.0) || (isNum(p.ogtt?.h2) && p.ogtt!.h2! >= 7.8 && p.ogtt!.h2! < 11.1)
    if (dmLab) x.card('DM-DX-CRITERIA', { priority: 2, titleSuffix: 'ĐẠT ngưỡng ĐTĐ', rationale: `HbA1c ${p.hba1c ?? '–'}%, ĐH đói ${p.fpg ?? '–'} mmol/L: đạt ngưỡng chẩn đoán ĐTĐ – xác nhận bằng xét nghiệm lặp lại nếu không có triệu chứng.` })
    else if (preLab || x.has('prediabetes')) x.card('DM-DX-CRITERIA', { priority: 3, titleSuffix: 'Tiền ĐTĐ', rationale: 'Đạt ngưỡng tiền ĐTĐ: thay đổi lối sống (giảm 5–7% cân nặng, ≥150 phút vận động/tuần); cân nhắc metformin ở nhóm nguy cơ cao (BMI cao, tiền sử ĐTĐ thai kỳ); xét nghiệm lại hằng năm.' })
  }

  // ---------- Pregnancy ----------
  if (p.pregnant) {
    const o = p.ogtt
    if (o && (isNum(o.fasting) || isNum(o.h1) || isNum(o.h2))) {
      const hits = [isNum(o.fasting) && o.fasting >= 5.1 && `đói ${o.fasting} ≥5,1`, isNum(o.h1) && o.h1 >= 10.0 && `1 giờ ${o.h1} ≥10,0`, isNum(o.h2) && o.h2 >= 8.5 && `2 giờ ${o.h2} ≥8,5`].filter(Boolean) as string[]
      x.card('DM-GDM-DX', { priority: 2, titleSuffix: hits.length ? 'ĐẠT tiêu chuẩn' : 'Chưa đạt', rationale: hits.length ? `Đạt: ${hits.join('; ')} → ĐTĐ thai kỳ.` : 'Không có giá trị nào đạt ngưỡng.' })
      if (hits.length && !p.conditions.includes('gdm')) { p.conditions.push('gdm'); x.f.gdm = true; x.f.dm = true }
    }
    if (p.conditions.includes('gdm') || p.conditions.includes('pregestational_dm') || p.conditions.includes('t1dm') || p.conditions.includes('t2dm')) {
      x.card('DM-GDM-MGMT', { priority: 1, drugs: ['insulin_basal', 'insulin_bolus'], rationale: 'Thai kỳ: insulin là thuốc ưu tiên khi không đạt mục tiêu glucose bằng dinh dưỡng – vận động.' })
    }
    return // non-pregnancy algorithms below are not applied in pregnancy
  }

  if (!f.dm) return

  // ---------- Targets ----------
  const relaxed = f.elderly && (f.frail || x.has('hypoglycemia_unawareness')) || (e !== undefined && e < 30) || f.frail
  x.card('DM-A1C-TARGET', {
    priority: 2,
    titleSuffix: relaxed ? 'mục tiêu nới lỏng <8%' : 'mục tiêu <7%',
    rationale: `${isNum(p.hba1c) ? `HbA1c hiện tại ${p.hba1c}% → ${p.hba1c >= (relaxed ? 8 : 7) ? 'CHƯA đạt mục tiêu' : 'đạt mục tiêu'}.` : 'Chưa có HbA1c.'}${relaxed ? ' Lý do nới lỏng: cao tuổi/suy yếu/CKD nặng/nguy cơ hạ ĐH.' : ''}`,
  })

  // ---------- T1DM ----------
  if (f.t1) {
    x.card('DM-T1-INSULIN', { priority: 1, drugs: ['insulin_basal', 'insulin_bolus'] })
    if (isNum(p.age) && p.age >= 40) x.card('DM-STATIN', { priority: 3, drugs: ['atorvastatin', 'rosuvastatin'] })
    return
  }

  // ---------- T2DM organ-protection-first algorithm ----------
  const ckdQualifies = (e !== undefined && e < 60) || (isNum(p.uacrMgG) && p.uacrMgG >= 30) || f.ckd
  if (f.hf || ckdQualifies) {
    const reasons = [f.hf && `suy tim${isNum(p.lvef) ? ` (LVEF ${p.lvef}%)` : ''}`, ckdQualifies && `CKD${e !== undefined ? ` (eGFR ${e}${c.ckdA ? `, ${c.ckdA}` : ''})` : ''}`].filter(Boolean).join(' + ')
    if (x.acuteCrisis) {
      x.card('DM-SGLT2-ORGAN', { priority: 2, titleSuffix: 'HOÃN đến khi hồi phục đợt cấp', rationale: `Có chỉ định dài hạn (${reasons}) nhưng đang trong bệnh cảnh cấp (DKA/HHS/AKI/sốc): KHÔNG khởi trị/tạm ngừng SGLT2i; đánh giá lại khi ăn uống được, hết toan, chức năng thận ổn định.` })
    } else if (e !== undefined && e < 20) {
      x.card('DM-SGLT2-ORGAN', { priority: 1, titleSuffix: 'KHÔNG khởi trị (eGFR <20)', rationale: `eGFR ${e} <20: không khởi trị SGLT2i mới; nếu đang dùng có thể tiếp tục đến khi lọc máu. Ưu tiên GLP-1 RA để kiểm soát glucose/bảo vệ tim mạch.`, cautions: [] })
    } else {
      x.card('DM-SGLT2-ORGAN', { priority: 1, drugs: ['dapagliflozin', 'empagliflozin'], rationale: `Chỉ định bảo vệ cơ quan: ${reasons}. Ưu tiên độc lập với HbA1c và metformin.` })
    }
  }
  const ascvd = f.ascvd
  if (ascvd || f.obesity || (ckdQualifies && (e === undefined || e < 45 || (isNum(p.hba1c) && p.hba1c >= 7)))) {
    const why = [ascvd && 'ASCVD', f.obesity && 'béo phì', ckdQualifies && 'CKD cần hạ glucose thêm/eGFR thấp'].filter(Boolean).join(', ')
    x.card('DM-GLP1-ASCVD', { priority: ascvd ? 1 : 2, drugs: ['semaglutide', 'dulaglutide', 'liraglutide'], rationale: `Lý do: ${why}.` })
  }

  // Metformin
  if (x.acuteCrisis) {
    x.card('DM-METFORMIN', { priority: 2, titleSuffix: 'TẠM NGỪNG trong đợt cấp', rationale: 'Nhiễm toan/mất nước/AKI/sốc: tạm ngừng metformin; dùng lại khi ổn định và eGFR ≥30.' })
  } else if (e === undefined || e >= 30) {
    x.card('DM-METFORMIN', { priority: f.hf || ckdQualifies || ascvd ? 3 : 1, drugs: ['metformin'], rationale: e === undefined ? 'Chưa có eGFR – xét nghiệm trước khi khởi trị.' : e < 45 ? `eGFR ${e} (30–44): chỉ tiếp tục ở liều giảm (≤1000 mg/ngày), không khởi trị mới.` : undefined })
  } else {
    x.card('DM-METFORMIN', { priority: 1, titleSuffix: 'CHỐNG CHỈ ĐỊNH (eGFR <30)', rationale: `eGFR ${e} <30 → NGỪNG metformin. Lựa chọn hạ glucose còn lại: GLP-1 RA, linagliptin (không chỉnh liều), insulin (giảm liều).`, cautions: [] })
  }

  // Insulin indication
  const g = x.glucose
  if ((isNum(p.hba1c) && p.hba1c > 10) || (isNum(g) && g >= 16.7) || (isNum(p.ketoneBlood) && p.ketoneBlood >= 1.5)) {
    x.card('DM-INSULIN-INDICATION', { priority: 2, drugs: ['insulin_basal'], rationale: `HbA1c ${p.hba1c ?? '–'}%, glucose ${g ?? '–'} mmol/L${isNum(p.ketoneBlood) ? `, ceton ${p.ketoneBlood}` : ''}.` })
  }

  if (f.hf) x.card('DM-AVOID-HF', { priority: 2, rationale: x.onClass('pioglitazone', 'saxagliptin') ? 'Bệnh nhân ĐANG dùng thuốc cần tránh – xem cảnh báo thuốc.' : undefined })

  // Statin
  if (isNum(p.age) && p.age >= 40) x.card('DM-STATIN', { priority: 2, drugs: ascvd ? ['atorvastatin', 'rosuvastatin', 'ezetimibe'] : ['atorvastatin', 'rosuvastatin'] })

  // Cost-sensitive alternatives
  if (p.costSensitive) {
    const cardsWithHigh = x.cards.find((k) => k.id === 'DM-GLP1-ASCVD')
    if (cardsWithHigh) cardsWithHigh.cautions = [...(cardsWithHigh.cautions ?? []), '💰 Chi phí cao: nếu không chi trả được, ưu tiên SGLT2i generic (dapagliflozin) + metformin; cân nhắc gliclazide MR liều thấp/insulin người (NPH) khi cần hạ glucose với chi phí thấp, theo dõi hạ ĐH.']
  }
}
