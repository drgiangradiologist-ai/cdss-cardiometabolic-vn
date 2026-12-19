import type { Ctx } from '../engine/context'
import { isNum } from '../calculators/units'

/** Red flags & tiêu chuẩn nhập viện/ICU – chạy đầu tiên. */
export function runEmergency(x: Ctx) {
  const { p, c, f } = x
  const g = x.glucose
  const C = (sourceId: string) => ({ sourceId })

  // ---------- DKA / euglycaemic DKA / HHS ----------
  const ketoHigh = isNum(p.ketoneBlood) && p.ketoneBlood >= 3.0
  const acidosis = (isNum(p.ph) && p.ph < 7.3) || (isNum(p.hco3) && p.hco3 < 18)
  const hyperG = (isNum(g) && g >= 11.1) || f.dm
  const onSglt2 = x.onClass('empagliflozin', 'dapagliflozin')
  let dka = false
  if (ketoHigh && acidosis && hyperG) {
    dka = true
    const severe = (isNum(p.ph) && p.ph < 7.0) || (isNum(p.hco3) && p.hco3 < 10)
    const eu = isNum(g) && g < 11.1
    const icuReasons: string[] = []
    if (isNum(p.ketoneBlood) && p.ketoneBlood > 6) icuReasons.push(`ceton ${p.ketoneBlood} >6`)
    if (isNum(p.hco3) && p.hco3 < 5) icuReasons.push(`HCO3− ${p.hco3} <5`)
    if (isNum(p.ph) && p.ph < 7.0) icuReasons.push(`pH ${p.ph} <7,0`)
    if (isNum(p.k) && p.k < 3.5) icuReasons.push(`K+ ${p.k} <3,5`)
    if (p.mentalStatus && p.mentalStatus !== 'alert') icuReasons.push('rối loạn ý thức (GCS có thể <12)')
    if (isNum(p.spo2) && p.spo2 < 92) icuReasons.push(`SpO2 ${p.spo2}% <92`)
    if (isNum(p.sbp) && p.sbp < 90) icuReasons.push(`HATT ${p.sbp} <90`)
    if (isNum(p.hr) && (p.hr > 100 || p.hr < 60)) icuReasons.push(`mạch ${p.hr}`)
    if (isNum(c.anionGap) && c.anionGap > 16) icuReasons.push(`AG ${c.anionGap} >16`)
    const lvl = severe ? 'nặng' : (isNum(p.ph) && p.ph < 7.25) || (isNum(p.hco3) && p.hco3 < 15) ? 'trung bình' : 'nhẹ'
    x.alert('RF-DKA', 'critical', `${eu ? 'DKA thể đường huyết bình thường' : 'Nhiễm toan ceton (DKA)'} – mức ${lvl}`,
      `Ceton ${p.ketoneBlood} mmol/L, pH ${p.ph ?? '?'}, HCO3− ${p.hco3 ?? '?'} mmol/L, glucose ${g ?? '?'} mmol/L${eu && onSglt2 ? ' – đang dùng SGLT2i' : ''}.`,
      [C('ADA-HGC-2024'), C('JBDS-DKA-2023')],
      [
        'NHẬP VIỆN – không xử trí ngoại trú',
        isNum(p.k) && p.k < 3.5 ? `K+ ${p.k} <3,5: BÙ KALI TRƯỚC, HOÃN insulin TM cho tới khi K+ ≥3,5 (sau đó 0,1 U/kg/giờ${isNum(p.weightKg) ? ` ≈ ${Math.round(p.weightKg * 0.1 * 10) / 10} U/giờ` : ''})` : `Insulin TM liều cố định 0,1 U/kg/giờ (khi K+ ≥3,5)${isNum(p.weightKg) ? ` ≈ ${Math.round(p.weightKg * 0.1 * 10) / 10} U/giờ` : ''}`,
        'NaCl 0,9% bù dịch; theo dõi glucose mỗi giờ, ceton/khí máu/điện giải mỗi 2–4 giờ',
        onSglt2 ? 'NGỪNG SGLT2i' : 'Tìm yếu tố khởi phát (nhiễm trùng, bỏ insulin, NMCT…)',
      ])
    x.card(eu ? 'EM-EUDKA' : 'EM-DKA', { priority: 0 })
    if (icuReasons.length) {
      x.escalate('icu', `DKA kèm tiêu chí nặng: ${icuReasons.join('; ')}`)
      x.card('EM-DKA-ICU', { priority: 0, rationale: `Đạt: ${icuReasons.join('; ')}` })
    } else x.escalate('admit', 'DKA – điều trị nội trú')
  } else if (ketoHigh && !isNum(p.ph) && !isNum(p.hco3)) {
    x.alert('RF-KETONE', 'high', 'Ceton máu ≥3,0 mmol/L – chưa có khí máu', 'Cần pH/HCO3− khẩn để loại trừ DKA.', [C('ADA-HGC-2024')], ['Làm khí máu/điện giải ngay'])
    x.escalate('urgent', 'Ceton ≥3,0 chưa loại trừ DKA')
  }

  const hhsGlucose = isNum(g) && g >= 33.3
  if (hhsGlucose) {
    const osm = c.effOsm
    const notKetotic = !isNum(p.ketoneBlood) || p.ketoneBlood < 3.0
    const noAcid = (!isNum(p.ph) || p.ph >= 7.3) && (!isNum(p.hco3) || p.hco3 >= 15)
    if (isNum(osm) && osm > 300 && (notKetotic && noAcid || dka)) {
      const icuR: string[] = []
      if (osm > 350) icuR.push(`Osm ${osm} >350`)
      if (isNum(p.na) && p.na > 160) icuR.push(`Na+ ${p.na} >160`)
      if (isNum(p.ph) && p.ph < 7.1) icuR.push(`pH ${p.ph} <7,1`)
      if (isNum(p.k) && (p.k < 3.5 || p.k > 6)) icuR.push(`K+ ${p.k}`)
      if (p.mentalStatus && p.mentalStatus !== 'alert') icuR.push('rối loạn ý thức')
      if (isNum(p.sbp) && p.sbp < 90) icuR.push(`HATT ${p.sbp} <90`)
      if (isNum(p.creatinineUmol) && p.creatinineUmol > 200) icuR.push(`creatinine ${p.creatinineUmol} >200`)
      if (isNum(p.spo2) && p.spo2 < 92) icuR.push(`SpO2 ${p.spo2}`)
      if (x.acute('hypothermia')) icuR.push('hạ thân nhiệt')
      x.alert('RF-HHS', 'critical', dka ? 'Thể phối hợp DKA–HHS' : 'Tăng áp lực thẩm thấu do tăng glucose (HHS)',
        `Glucose ${g} mmol/L, Osm hiệu dụng ${osm} mOsm/kg, Na hiệu chỉnh ${c.correctedNa ?? '?'} mmol/L.`,
        [C('ADA-HGC-2024'), C('JBDS-HHS-2022')],
        ['NHẬP VIỆN', 'Bù dịch NaCl 0,9% từ từ; mục tiêu giảm Osm 3–8 mOsm/kg/giờ', 'Insulin liều thấp khi glucose không giảm thêm với bù dịch', 'Dự phòng huyết khối'])
      x.card('EM-HHS', { priority: 0 })
      if (icuR.length) { x.escalate('icu', `HHS kèm tiêu chí nặng: ${icuR.join('; ')}`); x.card('EM-HHS-ICU', { priority: 0, rationale: `Đạt: ${icuR.join('; ')}` }) }
      else x.escalate('admit', 'HHS – điều trị nội trú')
    } else if (!dka) {
      x.alert('RF-HYPERG', 'high', 'Tăng glucose rất nặng (≥33,3 mmol/L)', `Cần Na+ và ceton để tính áp lực thẩm thấu và loại trừ HHS/DKA${isNum(osm) ? ` (Osm hiệu dụng hiện ${osm})` : ''}.`, [C('ADA-HGC-2024')], ['Điện giải, ceton máu, khí máu khẩn'])
      x.escalate('urgent', 'Glucose ≥33,3 mmol/L cần loại trừ HHS')
    }
  } else if (isNum(g) && g >= 16.7 && !dka) {
    x.alert('RF-HYPERG-MOD', 'moderate', 'Tăng glucose đáng kể (≥16,7 mmol/L)', 'Kiểm tra ceton; đánh giá triệu chứng dị hóa – cân nhắc insulin.', [C('ADA-SOC-2026')])
  }

  // ---------- Hypoglycaemia ----------
  const severeHypo = x.acute('severe_hypoglycemia_needs_assistance')
  if (severeHypo || (isNum(g) && g < 3.9)) {
    const level = severeHypo ? 3 : g! < 3.0 ? 2 : 1
    x.alert('RF-HYPO', level >= 2 ? 'critical' : 'high', `Hạ đường huyết mức ${level}`,
      `${isNum(g) ? `Glucose ${g} mmol/L. ` : ''}${x.onClass('gliclazide', 'glimepiride', 'glibenclamide') ? 'Đang dùng sulfonylurea – nguy cơ tái phát kéo dài. ' : ''}`,
      [C('ADA-SOC-2026')],
      ['Tỉnh: 15–20 g glucose uống, kiểm tra lại sau 15 phút', 'Lơ mơ/không uống được: glucose ưu trương TM hoặc glucagon', 'Rà soát liều insulin/SU'])
    x.card('DM-HYPO-MGMT', { priority: 1 })
    if (level >= 2 && (severeHypo || p.mentalStatus !== 'alert' || x.onClass('gliclazide', 'glimepiride', 'glibenclamide') || (c.egfr !== undefined && c.egfr < 30))) {
      x.escalate('admit', 'Hạ ĐH mức 2–3 có yếu tố nguy cơ tái phát (SU/insulin, CKD, rối loạn ý thức)')
      x.card('EM-HYPO-SEVERE', { priority: 0 })
    } else if (level >= 2) x.escalate('urgent', 'Hạ ĐH mức 2')
  }

  // ---------- Hypertensive emergency ----------
  const veryHighBP = (isNum(p.sbp) && p.sbp >= 180) || (isNum(p.dbp) && p.dbp >= 110)
  const hmod = (['chest_pain_rest', 'pulmonary_edema', 'neuro_deficit', 'acute_vision_loss', 'aki', 'aortic_dissection_suspected', 'eclampsia_signs'] as const).filter((a) => x.acute(a))
  if (veryHighBP) {
    if (hmod.length) {
      x.alert('RF-HTN-EMERG', 'critical', 'CẤP CỨU TĂNG HUYẾT ÁP', `HA ${p.sbp}/${p.dbp} mmHg kèm tổn thương cơ quan đích cấp: ${hmod.join(', ')}.`, [C('ESC-HTN-2024'), C('BYT-3192-2010')],
        ['ICU – thuốc hạ áp truyền tĩnh mạch', 'Mục tiêu và tốc độ hạ HA theo bệnh cảnh (bóc tách ĐMC: HATT <120 trong 1 giờ đầu; đa số: giảm ≤25% trong giờ đầu)'])
      x.escalate('icu', 'Cấp cứu tăng huyết áp (HA rất cao + tổn thương cơ quan đích cấp)')
    } else {
      x.alert('RF-HTN-SEVERE', 'high', 'THA nặng chưa ghi nhận tổn thương cơ quan cấp', `HA ${p.sbp}/${p.dbp} mmHg. Khám đánh giá tổn thương cơ quan (ECG, creatinine, soi đáy mắt, triệu chứng thần kinh/ngực). Không hạ HA nhanh nếu không có tổn thương cấp.`, [C('ESC-HTN-2024')],
        ['Tối ưu thuốc uống, tái khám trong vài ngày'])
      x.escalate('urgent', 'HA ≥180/110 – đánh giá tổn thương cơ quan trong ngày')
    }
    x.card('HTN-EMERGENCY', { priority: hmod.length ? 0 : 1 })
  }

  // ---------- ACS screen ----------
  if (x.acute('chest_pain_rest') || (x.acute('syncope') && f.ascvd)) {
    x.alert('RF-ACS', 'critical', 'Nghi hội chứng vành cấp', 'Đau ngực khi nghỉ/ngất ở bệnh nhân nguy cơ tim mạch.', [C('ESC-ACS-2023')], ['ECG 12 chuyển đạo trong 10 phút', 'Troponin hs 0/1h hoặc 0/2h', 'Chuyển cơ sở có can thiệp mạch vành nếu STEMI'])
    x.escalate('admit', 'Nghi hội chứng vành cấp')
    x.card('ACS-REDFLAG', { priority: 0 })
  }

  // ---------- Acute HF ----------
  const adhf = x.acute('pulmonary_edema') || x.acute('dyspnea_rest') || (f.hf && isNum(p.spo2) && p.spo2 < 90)
  if (adhf) {
    const shock = x.acute('hypotension_shock') || (isNum(p.sbp) && p.sbp < 90)
    x.alert('RF-ADHF', 'critical', shock ? 'Suy tim cấp kèm giảm tưới máu/sốc tim' : 'Suy tim cấp/mất bù', `Khó thở khi nghỉ/phù phổi${isNum(p.spo2) ? `, SpO2 ${p.spo2}%` : ''}${isNum(p.sbp) ? `, HATT ${p.sbp}` : ''}.`, [C('ESC-HF-2021')],
      ['Lợi tiểu quai TM', 'Oxy nếu SpO2 <90%', 'Tìm yếu tố khởi phát (CHAMPIT)'])
    x.escalate(shock || (isNum(p.spo2) && p.spo2 < 90) ? 'icu' : 'admit', shock ? 'Sốc tim/giảm tưới máu' : 'Suy tim mất bù')
    x.card('HF-ADHF', { priority: 0 })
  }

  // ---------- Thyroid storm ----------
  if (c.bwps && (f.hyperthyroid || c.thyroidPattern?.startsWith('Cường giáp'))) {
    if (c.bwps.score >= 45) {
      x.alert('RF-STORM', 'critical', `BÃO GIÁP – BWPS ${c.bwps.score}`, c.bwps.items.join('; '), [C('ATA-HYPER-2016')],
        ['ICU', 'Propranolol', 'PTU (ưu tiên) → dung dịch iod ≥1 giờ sau', 'Hydrocortisone', 'Hạ sốt (tránh aspirin), điều trị yếu tố khởi phát'])
      x.escalate('icu', `Bão giáp (BWPS ${c.bwps.score} ≥45)`)
      x.card('TH-STORM', { priority: 0, rationale: `BWPS ${c.bwps.score}: ${c.bwps.items.join('; ')}` })
    } else if (c.bwps.score >= 25) {
      x.alert('RF-STORM-IMPENDING', 'high', `Nguy cơ bão giáp – BWPS ${c.bwps.score}`, c.bwps.items.join('; '), [C('ATA-HYPER-2016')], ['Nhập viện, điều trị tích cực và theo dõi sát'])
      x.escalate('admit', `Nguy cơ bão giáp (BWPS ${c.bwps.score})`)
      x.card('TH-STORM', { priority: 1, rationale: `BWPS ${c.bwps.score}` })
    }
  }

  if (p.pregnant && (f.hyperthyroid || c.thyroidPattern?.startsWith('Cường giáp rõ')) && (!c.bwps || c.bwps.score < 25)) {
    x.alert('RF-PREG-THYRO', 'high', 'Cường giáp trong thai kỳ', 'Cần phối hợp nội tiết – sản khoa sớm (trong tuần); rà soát ngay các thuốc chống chỉ định.', [C('ATA-PREG-2017')])
    x.escalate('urgent', 'Thai kỳ + cường giáp: hội chẩn nội tiết–sản khoa trong tuần')
  }

  // ---------- Myxoedema coma ----------
  if ((f.hypothyroid || c.thyroidPattern?.startsWith('Suy giáp')) && p.mentalStatus && p.mentalStatus !== 'alert' && (x.acute('hypothermia') || (isNum(p.tempC) && p.tempC < 35.5))) {
    x.alert('RF-MYXEDEMA', 'critical', 'Nghi hôn mê phù niêm', 'Suy giáp + rối loạn ý thức + hạ thân nhiệt.', [C('ATA-HYPO-2014')], ['ICU', 'Hydrocortisone trước/kèm levothyroxine TM'])
    x.escalate('icu', 'Nghi hôn mê phù niêm')
    x.card('EM-MYXEDEMA', { priority: 0 })
  }

  // ---------- Adrenal crisis ----------
  const steroidRisk = x.has('adrenal_insufficiency') || (isNum(p.steroidPredEqMgDay) && p.steroidPredEqMgDay >= 5 && isNum(p.steroidWeeks) && p.steroidWeeks >= 4)
  if (steroidRisk && (x.acute('hypotension_shock') || (isNum(p.sbp) && p.sbp < 90) || x.acute('vomiting_unable_oral'))) {
    x.alert('RF-ADRENAL', 'critical', 'Nghi cơn suy thượng thận cấp', 'Suy thượng thận/corticoid kéo dài kèm tụt HA hoặc nôn không uống được.', [C('ES-PAI-2016'), C('ES-ESE-GIAI-2024')], ['Hydrocortisone 100 mg TM NGAY, sau đó 200 mg/24 giờ', 'NaCl 0,9%', 'Không chờ kết quả cortisol'])
    x.escalate(x.acute('hypotension_shock') || (isNum(p.sbp) && p.sbp < 90) ? 'icu' : 'admit', 'Nghi cơn suy thượng thận cấp')
    x.card('AD-CRISIS', { priority: 0 })
  }

  // ---------- Electrolytes ----------
  if (isNum(p.k)) {
    if (p.k >= 6.5) { x.alert('RF-K-HIGH', 'critical', `Tăng kali máu nặng (K+ ${p.k})`, 'Nguy cơ rối loạn nhịp đe dọa tính mạng. Loại trừ tan máu mẫu, ECG ngay.', [C('KDIGO-CKD-2024')], ['Calci gluconat TM nếu thay đổi ECG', 'Insulin nhanh + glucose', 'Monitor tim', 'Ngừng RAAi/MRA/bổ sung K+/NSAID']); x.escalate('icu', `K+ ${p.k} ≥6,5`); x.card('EL-HYPERK', { priority: 0 }) }
    else if (p.k >= 6.0) { x.alert('RF-K-HIGH', 'high', `Tăng kali máu (K+ ${p.k})`, 'ECG, xử trí trong ngày.', [C('KDIGO-CKD-2024')], ['Ngừng RAAi/MRA/finerenone tạm thời', 'Cân nhắc chất gắn kali']); x.escalate('admit', `K+ ${p.k} 6,0–6,4`); x.card('EL-HYPERK', { priority: 1 }) }
    else if (p.k >= 5.5) { x.alert('RF-K-HIGH', 'moderate', `Tăng kali máu nhẹ–vừa (K+ ${p.k})`, 'Rà soát thuốc gây tăng K+; kiểm tra lại trong 24–72 giờ.', [C('KDIGO-CKD-2024')]); x.escalate('urgent', `K+ ${p.k} 5,5–5,9`); x.card('EL-HYPERK', { priority: 2 }) }
    if (p.k < 2.5) { x.alert('RF-K-LOW', 'critical', `Hạ kali máu nặng (K+ ${p.k})`, 'Nguy cơ loạn nhịp, liệt cơ.', [C('KDIGO-CKD-2024')], ['Bù kali TM có monitor', 'Kiểm tra Mg2+']); x.escalate('icu', `K+ ${p.k} <2,5`); x.card('EM-ELECTROLYTE', { priority: 0 }) }
    else if (p.k < 3.0) { x.alert('RF-K-LOW', 'high', `Hạ kali máu (K+ ${p.k})`, 'Bù kali, ECG.', [C('KDIGO-CKD-2024')]); x.escalate('admit', `K+ ${p.k} 2,5–2,9`); x.card('EM-ELECTROLYTE', { priority: 1 }) }
    else if (p.k < 3.5) {
      if (dka || x.alerts.some((a) => a.id === 'RF-HHS')) x.alert('RF-K-LOW', 'high', `Hạ kali máu trong cấp cứu tăng glucose (K+ ${p.k})`, 'Bù kali TĨNH MẠCH có monitor; HOÃN insulin TM cho tới khi K+ ≥3,5 mmol/L (insulin đẩy K+ vào tế bào → loạn nhịp).', [C('ADA-HGC-2024'), C('JBDS-DKA-2023')])
      else x.alert('RF-K-LOW', 'moderate', `Hạ kali máu nhẹ (K+ ${p.k})`, 'Bù kali đường uống, rà soát lợi tiểu.', [C('KDIGO-CKD-2024')])
    }
  }
  if (isNum(p.na)) {
    if (p.na < 120) { x.alert('RF-NA', 'critical', `Hạ natri máu nặng (Na+ ${p.na})`, 'Đánh giá triệu chứng thần kinh; không điều chỉnh quá 8–10 mmol/L/24 giờ.', [C('KDIGO-CKD-2024')]); x.escalate('icu', `Na+ ${p.na} <120`); x.card('EM-ELECTROLYTE', { priority: 0 }) }
    else if (p.na < 125) { x.alert('RF-NA', 'high', `Hạ natri máu (Na+ ${p.na})`, 'Tìm nguyên nhân (thuốc lợi tiểu thiazide, suy tim, suy giáp, suy thượng thận, glucose cao – xem Na hiệu chỉnh).', [C('KDIGO-CKD-2024')]); x.escalate('admit', `Na+ ${p.na} 120–124`) }
    else if (p.na < 130) x.alert('RF-NA', 'moderate', `Hạ natri máu nhẹ (Na+ ${p.na})`, 'Rà soát thiazide, tình trạng dịch.', [C('KDIGO-CKD-2024')])
    if (p.na > 160) { x.alert('RF-NA-HIGH', 'critical', `Tăng natri máu nặng (Na+ ${p.na})`, 'Mất nước nặng – bù dịch có kiểm soát.', [C('JBDS-HHS-2022')]); x.escalate('icu', `Na+ ${p.na} >160`) }
    else if (p.na > 150) x.alert('RF-NA-HIGH', 'high', `Tăng natri máu (Na+ ${p.na})`, 'Đánh giá tình trạng mất nước.', [C('JBDS-HHS-2022')])
  }

  if ((dka || x.alerts.some((a) => a.id === 'RF-HHS') || x.acute('aki')) && c.egfr !== undefined) {
    x.alert('RF-EGFR-UNSTABLE', 'info', 'eGFR không tin cậy trong bệnh cảnh cấp', `eGFR ${c.egfr} tính từ creatinine chưa ở trạng thái ổn định (mất nước/AKI) – không dùng để chỉnh liều lâu dài; đánh giá lại sau hồi phục.`, [C('KDIGO-CKD-2024')])
  }

  if (dka || x.alerts.some((a) => a.id === 'RF-HHS') || x.acute('aki') || x.acute('hypotension_shock')) x.acuteCrisis = true

  // ---------- Kidney ----------
  if (c.egfr !== undefined && c.egfr < 15 && !f.dialysis) {
    x.alert('RF-ESKD', 'high', `eGFR ${c.egfr} <15 – suy thận giai đoạn cuối chưa lọc máu`, 'Chuyển chuyên khoa thận khẩn; đánh giá chỉ định lọc máu (toan, tăng K+, quá tải dịch, hội chứng urê huyết).', [C('KDIGO-CKD-2024')])
    x.escalate('urgent', 'eGFR <15 chưa lọc máu')
  }
  if (x.acute('aki')) x.alert('RF-AKI', 'high', 'Tổn thương thận cấp', 'Tạm ngừng metformin, SGLT2i, RAAi, MRA, NSAID, lợi tiểu (nếu giảm thể tích) – "sick day rules"; tìm nguyên nhân.', [C('KDIGO-CKD-2024')])

  // ---------- Hypotension/shock, hypoxia ----------
  if (x.acute('hypotension_shock')) { x.alert('RF-SHOCK', 'critical', 'Tụt huyết áp/sốc', 'Hồi sức theo nguyên nhân.', [C('ESC-HF-2021')]); x.escalate('icu', 'Sốc') }
  if (isNum(p.spo2) && p.spo2 < 90 && !adhf) { x.alert('RF-HYPOX', 'high', `Giảm oxy máu (SpO2 ${p.spo2}%)`, 'Đánh giá suy hô hấp.', [C('ESC-HF-2021')]); x.escalate('admit', `SpO2 ${p.spo2}% <90`) }
  if (x.acute('palpitations_unstable') || (f.af && isNum(p.hr) && p.hr > 130)) {
    x.alert('RF-AF-RVR', 'high', 'Rối loạn nhịp nhanh/rung nhĩ đáp ứng thất nhanh', `Nhịp ${p.hr ?? '?'}/ph. Huyết động không ổn định → sốc điện đồng bộ.`, [C('ESC-AF-2024')])
    x.escalate(x.acute('hypotension_shock') ? 'icu' : 'admit', 'Nhịp nhanh có triệu chứng')
  }
  if (x.acute('rapid_nodule_growth_hoarseness')) {
    x.alert('RF-NODULE', 'high', 'Nhân giáp lớn nhanh/khàn tiếng', 'Nghi ác tính (ung thư giáp thể không biệt hóa?) hoặc chèn ép – siêu âm, FNA, chuyển chuyên khoa khẩn; đánh giá đường thở.', [C('ATA-NODULE-2015')])
    x.escalate('urgent', 'Nhân giáp lớn nhanh/khàn tiếng')
  }
  if (p.pregnant && (x.acute('eclampsia_signs') || (isNum(p.sbp) && p.sbp >= 160) || (isNum(p.dbp) && p.dbp >= 110))) {
    x.alert('RF-PREG-HTN', 'critical', 'THA nặng trong thai kỳ / dấu hiệu tiền sản giật nặng', `HA ${p.sbp ?? '?'}/${p.dbp ?? '?'}. Cấp cứu sản khoa.`, [C('ESC-HTN-2024')], ['Nhập viện sản khoa', 'Labetalol/nifedipine; magnesi sulfat nếu sản giật'])
    x.escalate('admit', 'THA nặng trong thai kỳ')
  }
}
