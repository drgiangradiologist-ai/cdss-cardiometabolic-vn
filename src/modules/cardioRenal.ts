import type { Ctx } from '../engine/context'
import { isNum } from '../calculators/units'

export function runCardioRenal(x: Ctx) {
  const { p, c, f } = x
  const e = c.egfr
  const k = p.k

  // ---------- Hypertension ----------
  const bpHigh = (isNum(p.sbp) && p.sbp >= 140) || (isNum(p.dbp) && p.dbp >= 90)
  if (f.htn || bpHigh) {
    const veryOld = isNum(p.age) && p.age >= 85
    const tgt = f.pregnant ? 'thai kỳ: theo sản khoa (thường HATT 110–140, HATTr 85)' : veryOld || f.frail ? 'thấp nhất hợp lý có thể đạt (≥85 tuổi/suy yếu)' : 'HATT 120–129 mmHg nếu dung nạp (ESC 2024); <130/80 (ADA/VN)'
    x.card('HTN-TARGET', {
      priority: 2,
      titleSuffix: tgt.split(' (')[0],
      rationale: `HA hiện tại ${p.sbp ?? '?'}/${p.dbp ?? '?'} mmHg. Đích: ${tgt}.${f.ckd ? ' CKD: KDIGO gợi ý HATT <120 khi đo chuẩn hóa và dung nạp.' : ''}`,
    })
    if (f.pregnant) {
      x.card('HTN-PREG', { priority: 1, drugs: ['labetalol', 'nifedipine', 'methyldopa'] })
    } else {
      const albuminuria = isNum(p.uacrMgG) && p.uacrMgG >= 30
      const onRaas = x.onClass('enalapril', 'perindopril', 'lisinopril', 'losartan', 'telmisartan', 'valsartan', 'irbesartan', 'sacubitril_valsartan')
      const onCcb = x.onClass('amlodipine', 'nifedipine')
      const onThz = x.onClass('hydrochlorothiazide', 'indapamide', 'chlorthalidone')
      const nOn = [onRaas, onCcb, onThz].filter(Boolean).length
      const drugs: string[] = []
      if (!onRaas) drugs.push('perindopril', 'telmisartan') // lựa chọn ACEi HOẶC ARB – không phối hợp
      if (!onCcb) drugs.push('amlodipine')
      if (!onThz && nOn >= 1) drugs.push(e !== undefined && e < 30 ? 'chlorthalidone' : 'indapamide')
      let step = nOn === 0 ? 'Khởi trị phối hợp 2 thuốc (viên phối hợp cố định): RAAi + CCB DHP (hoặc thiazide-like).' : nOn === 1 ? 'Đang 1 nhóm → thêm nhóm thứ 2 (RAAi/CCB/thiazide-like).' : nOn === 2 ? 'Đang 2 nhóm → phối hợp 3 thuốc RAAi + CCB + thiazide-like.' : 'Đã 3 nhóm liều tối ưu mà chưa đạt → THA kháng trị: xác nhận tuân thủ, đo HA ngoài phòng khám, tìm nguyên nhân thứ phát; thêm spironolactone nếu eGFR ≥45 và K+ ≤4,5.'
      if (nOn >= 3) drugs.push('spironolactone')
      const compelling: string[] = []
      if (f.hfref) compelling.push('Suy tim EF giảm → chẹn beta có bằng chứng')
      if (f.af) compelling.push('Rung nhĩ → chẹn beta để kiểm soát tần số')
      if (f.ascvd && !f.hfref) compelling.push('Bệnh mạch vành có đau thắt ngực hoặc sau NMCT gần đây → cân nhắc chẹn beta (không bắt buộc lâu dài nếu EF bảo tồn, không triệu chứng)')
      if (albuminuria) compelling.push('Albumin niệu → ACEi/ARB liều tối đa dung nạp')
      if (e !== undefined && e < 30) compelling.push('eGFR <30 → lợi tiểu quai hoặc chlorthalidone thay cho HCTZ')
      if (!bpHigh && f.htn) step = 'HA đang trong giới hạn – duy trì phác đồ, theo dõi HA tại nhà.'
      x.card('HTN-COMBO', { priority: bpHigh ? 1 : 3, drugs: bpHigh ? drugs : [], rationale: `${step}${compelling.length ? ' Chỉ định theo bệnh đồng mắc: ' + compelling.join('; ') + '.' : ''}` })
    }
  }

  // ---------- Heart failure ----------
  if (f.hf) {
    if (isNum(p.lvef) && p.lvef <= 40) {
      const missing: string[] = []
      const has = (...ids: string[]) => x.onClass(...ids)
      if (!has('sacubitril_valsartan', 'enalapril', 'perindopril', 'lisinopril', 'losartan', 'valsartan', 'telmisartan', 'irbesartan')) missing.push('ARNI/ACEi/ARB')
      if (!has('bisoprolol', 'carvedilol', 'metoprolol_succinate', 'nebivolol')) missing.push('chẹn beta có bằng chứng')
      if (!has('spironolactone', 'eplerenone')) missing.push('MRA')
      if (!has('dapagliflozin', 'empagliflozin')) missing.push('SGLT2i')
      const onAcei = has('enalapril', 'perindopril', 'lisinopril')
      const drugs = ['sacubitril_valsartan', 'bisoprolol', 'spironolactone', 'dapagliflozin']
      const cautions: string[] = []
      if (onAcei) cautions.push('Đang dùng ACEi: nếu chuyển ARNI phải ngừng ACEi ≥36 giờ.')
      if (has('atenolol', 'propranolol')) cautions.push('Chẹn beta hiện tại (atenolol/propranolol) không có bằng chứng trong HFrEF → chuyển bisoprolol/carvedilol/metoprolol succinate/nebivolol.')
      if (isNum(k) && k > 5.0) cautions.push(`K+ ${k} >5,0: chưa khởi trị MRA; ưu tiên kiểm soát K+ (chất gắn kali) để duy trì RAAi.`)
      x.card('HF-HFREF-GDMT', { priority: 1, drugs, cautions, rationale: `LVEF ${p.lvef}% (HFrEF). ${missing.length ? `CÒN THIẾU: ${missing.join(', ')}.` : 'Đã đủ 4 trụ cột – tối ưu liều đích.'}` })
    } else {
      x.card('HF-HFPEF', { priority: 1, titleSuffix: isNum(p.lvef) ? undefined : 'LVEF CHƯA RÕ', drugs: ['dapagliflozin', 'empagliflozin'], rationale: isNum(p.lvef) ? `LVEF ${p.lvef}% (${p.lvef < 50 ? 'HFmrEF' : 'HFpEF'}).` : 'Chưa có LVEF – cần siêu âm tim để phân loại; tạm áp dụng khuyến cáo chung.' })
    }
    x.card('HF-AVOID', { priority: 2, rationale: x.onClass('diltiazem', 'verapamil', 'pioglitazone', 'saxagliptin', 'nsaid') ? 'ĐANG dùng thuốc cần tránh – xem cảnh báo thuốc.' : undefined })
  }

  // ---------- Atrial fibrillation ----------
  if (f.af && c.cha2ds2va) {
    const s = c.cha2ds2va.score
    const valve = x.has('mechanical_valve') || x.has('mitral_stenosis_mod_severe')
    const drugs = s >= 1 ? (valve ? ['warfarin'] : ['apixaban', 'rivaroxaban', 'edoxaban', 'dabigatran']) : []
    const bleed: string[] = []
    if (isNum(p.sbp) && p.sbp >= 160) bleed.push('THA không kiểm soát')
    if (x.has('prior_major_bleeding')) bleed.push('tiền sử chảy máu nặng')
    if (x.onClass('nsaid')) bleed.push('NSAID')
    if (x.onClass('aspirin', 'clopidogrel', 'ticagrelor')) bleed.push('kháng tiểu cầu đi kèm')
    if (e !== undefined && e < 30) bleed.push('CKD nặng')
    x.card('AF-OAC', {
      priority: 1, drugs,
      titleSuffix: `CHA2DS2-VA = ${s}`,
      rationale: `${s >= 2 ? 'Khuyến cáo kháng đông (Class I).' : s === 1 ? 'Nên cân nhắc kháng đông (Class IIa).' : 'Không cần kháng đông dự phòng đột quỵ.'} ${c.cha2ds2va.items.join('; ')}. CHA2DS2-VASc (ACC/AHA 2023) = ${c.cha2ds2vasc}.${valve ? ' Van cơ học/hẹp hai lá vừa–nặng → warfarin (INR mục tiêu theo van).' : ''}${c.crcl !== undefined ? ` CrCl (Cockcroft–Gault) = ${c.crcl} mL/ph.` : ' Chưa tính được CrCl (cần creatinine, tuổi, cân nặng, giới) để chỉnh liều DOAC.'}`,
      cautions: bleed.length ? [`Yếu tố nguy cơ chảy máu có thể điều chỉnh: ${bleed.join(', ')}`] : [],
    })
  }

  if (p.smoker) x.card('LS-SMOKING', { priority: f.ascvd || f.dm ? 1 : 2 })

  // ---------- ASCVD secondary prevention ----------
  if (f.ascvd) {
    const onOac = x.onClass('warfarin', 'apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban')
    x.card('CAD-SECONDARY', { priority: 2, drugs: onOac || f.af ? ['atorvastatin'] : ['atorvastatin', 'aspirin'], rationale: onOac || f.af ? 'Đang/được chỉ định kháng đông: thường KHÔNG thêm aspirin thường quy ở bệnh mạch vành mạn ổn định >12 tháng (nguy cơ chảy máu).' : undefined })
  }

  // ---------- CKD (cardio-renal axis) ----------
  if (e !== undefined || isNum(p.uacrMgG) || f.ckd) {
    const isCkd = f.ckd || (e !== undefined && e < 60) || (isNum(p.uacrMgG) && p.uacrMgG >= 30)
    if (isCkd) {
      const refer: string[] = []
      if (e !== undefined && e < 30) refer.push('eGFR <30')
      if (isNum(p.uacrMgG) && p.uacrMgG >= 300) refer.push('UACR ≥300 mg/g')
      if (isNum(k) && (k >= 5.5 || k < 3.5)) refer.push('K+ bất thường')
      x.card('CKD-STAGING', {
        priority: 2,
        titleSuffix: `${c.ckdG ?? '?'}${c.ckdA ? c.ckdA : ''} – nguy cơ ${({ low: 'thấp', moderate: 'trung bình', high: 'cao', very_high: 'rất cao' } as const)[c.kdigoRisk ?? 'low']}`,
        rationale: `eGFR ${e ?? 'chưa có'} (${c.egfrSource ?? '—'}), UACR ${isNum(p.uacrMgG) ? `${p.uacrMgG} mg/g` : 'chưa có – cần làm để phân giai đoạn A'}. Theo dõi ${c.kdigoMonitorPerYear ?? '?'} lần/năm.${refer.length ? ` CHUYỂN KHÁM THẬN: ${refer.join(', ')}.` : ''}${!f.ckd || !x.has('ckd') ? ' Chẩn đoán CKD cần bất thường kéo dài >3 tháng – xác nhận bằng xét nghiệm lặp lại.' : ''}${x.acuteCrisis ? ' ĐANG BỆNH CẢNH CẤP: creatinine chưa ổn định, không phân giai đoạn CKD lúc này.' : ''}`,
      })
      const albuminuria = isNum(p.uacrMgG) && p.uacrMgG >= 30
      if (albuminuria && (f.dm || f.htn) && !p.pregnant) {
        x.card('CKD-RASI', { priority: 1, drugs: x.onClass('enalapril', 'perindopril', 'lisinopril', 'losartan', 'telmisartan', 'valsartan', 'irbesartan', 'sacubitril_valsartan') ? [] : ['perindopril', 'losartan'], rationale: `UACR ${p.uacrMgG} mg/g. ${isNum(k) ? `K+ ${k}.` : 'Chưa có K+ – cần trước khi khởi trị.'}${x.onClass('enalapril', 'perindopril', 'lisinopril', 'losartan', 'telmisartan', 'valsartan', 'irbesartan', 'sacubitril_valsartan') ? ' Đang dùng ức chế RAA – chỉnh lên liều tối đa dung nạp thay vì thêm thuốc thứ hai.' : ''}` })
      }
      if (albuminuria && f.t2 && !p.pregnant) {
        const ok = e !== undefined && e >= 25 && isNum(k) && k <= 5.0
        x.card('CKD-FINERENONE', {
          priority: 2, drugs: ok ? ['finerenone'] : [],
          titleSuffix: ok ? undefined : 'chưa đủ điều kiện',
          rationale: ok ? `eGFR ${e} ≥25, K+ ${k} ≤5,0, UACR ${p.uacrMgG} → đủ điều kiện (sau khi đã tối ưu RAAi).` : `Điều kiện: eGFR ≥25 (hiện ${e ?? '?'}) và K+ ≤5,0 (hiện ${k ?? '?'}).`,
          cautions: x.onClass('spironolactone', 'eplerenone') ? ['Đang dùng MRA steroid – không phối hợp với finerenone.'] : [],
        })
      }
      if (x.onClass('metformin')) x.card('CKD-CONTRAST', { priority: 3 })
    }
  }
}
