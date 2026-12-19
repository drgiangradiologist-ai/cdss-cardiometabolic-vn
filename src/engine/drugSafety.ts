import type { Citation, DrugAlert, Severity } from '../types/clinical'
import { CLASS_LABEL, DRUG_INDEX, clsOf, drugName, type DrugClass, type RenalCtx } from './drugs'

export interface SafetyCtx extends RenalCtx {
  pregnant: boolean
  breastfeeding: boolean
  gestationalWeeks?: number
  hf: boolean
  hfref: boolean
  k?: number
  sbp?: number
  hr?: number
  alt?: number
  cirrhosis: boolean
  allergies: string
  mtcMen2: boolean
  pancreatitis: boolean
  angioedema: boolean
  bilateralRas: boolean
  avBlock: boolean
  t1dm: boolean
  mechanicalValve: boolean
}

const C = (id: string, extra?: Partial<Citation>): Citation => ({ sourceId: id, ...extra })
let seq = 0
const mk = (drugs: string[], kind: DrugAlert['kind'], severity: Severity, message: string, citations: Citation[]): DrugAlert =>
  ({ id: `DA-${++seq}`, drugs, kind, severity, message, citations })

const has = (ids: string[], cls: DrugClass) => ids.filter((i) => clsOf(i) === cls)
const hasAny = (ids: string[], classes: DrugClass[]) => ids.filter((i) => classes.includes(clsOf(i) as DrugClass))
const hasId = (ids: string[], ...want: string[]) => ids.filter((i) => want.includes(i))

/** Đánh giá an toàn của một danh sách thuốc (đang dùng hoặc dự kiến) trong bối cảnh bệnh nhân. */
export function evaluateDrugSafety(ids: string[], ctx: SafetyCtx): DrugAlert[] {
  seq = 0
  const out: DrugAlert[] = []
  const known = ids.filter((i) => DRUG_INDEX.has(i))

  for (const id of known) {
    const d = DRUG_INDEX.get(id)!
    // Pregnancy
    if (ctx.pregnant && d.pregnancy && d.pregnancy !== 'preferred') {
      const firstTri = ctx.gestationalWeeks !== undefined && ctx.gestationalWeeks < 14
      if (d.id === 'methimazole' && ctx.gestationalWeeks !== undefined && !firstTri) {
        out.push(mk([id], 'monitor', 'moderate', 'Methimazole sau 3 tháng đầu: có thể dùng (cân nhắc chuyển từ PTU) – liều thấp nhất hiệu quả.', [C('ATA-PREG-2017')]))
      } else if (d.pregnancy === 'contraindicated') {
        out.push(mk([id], 'contraindicated', 'critical', `THAI KỲ – CHẶN: ${d.name} chống chỉ định khi mang thai. ${d.pregnancyNote ?? ''}`.trim(), [C('LABEL'), C('ESC-HTN-2024'), C('ATA-PREG-2017')]))
      } else if (d.pregnancy === 'avoid') {
        out.push(mk([id], 'avoid', 'high', `THAI KỲ – TRÁNH: ${d.name}. ${d.pregnancyNote ?? 'Không khuyến cáo/thiếu dữ liệu an toàn khi mang thai.'}`, [C('LABEL'), C('ADA-SOC-2026', { section: '15' })]))
      } else if (d.pregnancy === 'caution' && d.pregnancyNote) {
        out.push(mk([id], 'monitor', 'moderate', `Thai kỳ – thận trọng: ${d.name}. ${d.pregnancyNote}`, [C('LABEL')]))
      }
    }
    if (ctx.breastfeeding && !ctx.pregnant && ['statin', 'sglt2i', 'glp1ra', 'gip_glp1', 'ns_mra', 'doac', 'rai', 'amiodarone', 'arni'].includes(d.cls)) {
      out.push(mk([id], 'avoid', 'high', `Cho con bú: ${d.name} không khuyến cáo/thiếu dữ liệu – chọn thuốc thay thế.`, [C('LABEL')]))
    }
    // Renal
    if (d.renal) {
      const hit = d.renal(ctx)
      if (hit) out.push(mk([id], hit.kind, hit.severity, hit.message, [C('LABEL'), C('KDIGO-DM-2022'), C('KDIGO-CKD-2024')]))
    }
    // Heart failure
    if (ctx.hf && d.hf) {
      if (d.cls === 'ccb_ndhp' && !ctx.hfref) {
        out.push(mk([id], 'monitor', 'moderate', `${d.name}: thận trọng trong suy tim EF bảo tồn; chống chỉ định khi EF giảm.`, [C('ESC-HF-2021')]))
      } else {
        out.push(mk([id], d.hf === 'contraindicated' ? 'contraindicated' : 'avoid', 'high', `SUY TIM: ${d.name} – ${d.hf === 'contraindicated' ? 'chống chỉ định' : 'nên tránh'}. ${d.hfNote ?? ''}`, [C('ESC-HF-2021', { cor: 'III' }), C('ESC-DM-2023')]))
      }
    }
    // Specific contraindications
    if ((d.cls === 'glp1ra' || d.cls === 'gip_glp1') && ctx.mtcMen2) out.push(mk([id], 'contraindicated', 'critical', `${d.name}: chống chỉ định khi tiền sử bản thân/gia đình ung thư giáp thể tủy hoặc MEN2.`, [C('LABEL')]))
    if ((d.cls === 'glp1ra' || d.cls === 'gip_glp1' || d.cls === 'dpp4i') && ctx.pancreatitis) out.push(mk([id], 'avoid', 'moderate', `${d.name}: thận trọng/tránh khi tiền sử viêm tụy.`, [C('LABEL'), C('ADA-SOC-2026', { section: '9' })]))
    if (['acei', 'arni'].includes(d.cls) && ctx.angioedema) out.push(mk([id], 'contraindicated', 'critical', `${d.name}: chống chỉ định khi tiền sử phù mạch.`, [C('LABEL'), C('ESC-HF-2021')]))
    if (['acei', 'arb', 'arni'].includes(d.cls) && ctx.bilateralRas) out.push(mk([id], 'contraindicated', 'high', `${d.name}: chống chỉ định khi hẹp động mạch thận hai bên.`, [C('LABEL')]))
    if (d.cls === 'sglt2i' && ctx.t1dm) out.push(mk([id], 'avoid', 'high', `${d.name}: không dùng thường quy ở ĐTĐ típ 1 (nguy cơ DKA).`, [C('ADA-SOC-2026', { section: '9' })]))
    if (d.cls === 'doac' && ctx.mechanicalValve) out.push(mk([id], 'contraindicated', 'critical', `${d.name}: chống chỉ định ở van tim cơ học – dùng kháng vitamin K.`, [C('ESC-AF-2024', { cor: 'III' })]))
    // Potassium
    if (ctx.k !== undefined) {
      if (['mra', 'ns_mra'].includes(d.cls) && ctx.k > 5.0) out.push(mk([id], 'avoid', 'high', `${d.name}: K+ ${ctx.k} >5,0 mmol/L – không khởi trị/tạm ngừng, kiểm tra lại K+.`, [C('ESC-HF-2021'), C('KDIGO-DM-2022')]))
      if (['acei', 'arb', 'arni'].includes(d.cls) && ctx.k > 5.5) out.push(mk([id], 'avoid', 'high', `${d.name}: K+ ${ctx.k} >5,5 mmol/L – tạm ngừng hoặc giảm liều, xử trí tăng kali.`, [C('KDIGO-CKD-2024'), C('ESC-HF-2021')]))
      if (d.cls === 'k_supplement' && ctx.k >= 5.0) out.push(mk([id], 'contraindicated', 'high', `Bổ sung kali khi K+ ${ctx.k} ≥5,0 – ngừng.`, [C('KDIGO-CKD-2024')]))
      if (['thiazide', 'loop'].includes(d.cls) && ctx.k < 3.5) out.push(mk([id], 'monitor', 'moderate', `${d.name}: K+ ${ctx.k} <3,5 – bù kali, cân nhắc giảm liều.`, [C('ESC-HTN-2024')]))
      if (d.cls === 'digoxin' && ctx.k < 3.5) out.push(mk([id], 'monitor', 'high', 'Digoxin + hạ kali máu: tăng nguy cơ ngộ độc digoxin/loạn nhịp.', [C('LABEL')]))
    }
    // Hemodynamics
    if (ctx.sbp !== undefined && ctx.sbp < 90 && ['acei', 'arb', 'arni', 'ccb_dhp', 'thiazide', 'mra'].includes(d.cls)) out.push(mk([id], 'avoid', 'high', `${d.name}: HA tâm thu ${ctx.sbp} <90 mmHg – tạm hoãn/giảm liều thuốc hạ áp, đánh giá tưới máu.`, [C('ESC-HF-2021')]))
    if (ctx.hr !== undefined && ctx.hr < 50 && ['beta_blocker', 'ccb_ndhp', 'digoxin'].includes(d.cls)) out.push(mk([id], 'avoid', 'high', `${d.name}: nhịp tim ${ctx.hr} <50 – tránh/giảm liều.`, [C('ESC-HF-2021')]))
    if (ctx.avBlock && ['beta_blocker', 'ccb_ndhp', 'digoxin'].includes(d.cls)) out.push(mk([id], 'contraindicated', 'high', `${d.name}: chống chỉ định khi block nhĩ thất độ cao chưa đặt máy tạo nhịp.`, [C('LABEL')]))
    // Hepatic
    if (ctx.alt !== undefined && ctx.alt > 120 && ['statin', 'ptu', 'methimazole', 'tzd'].includes(d.cls === 'thionamide' ? d.id : d.cls)) out.push(mk([id], 'monitor', 'high', `${d.name}: ALT ${ctx.alt} >3× giới hạn trên – đánh giá nguyên nhân, cân nhắc tạm ngừng.`, [C('LABEL'), C('ESC-EAS-DYS-2019')]))
    if (ctx.cirrhosis && d.cls === 'biguanide') out.push(mk([id], 'monitor', 'moderate', 'Metformin: xơ gan mất bù – nguy cơ nhiễm toan lactic, tránh.', [C('LABEL')]))
    if (ctx.cirrhosis && d.cls === 'su') out.push(mk([id], 'monitor', 'moderate', `${d.name}: xơ gan – nguy cơ hạ ĐH kéo dài.`, [C('LABEL')]))
    // Allergy text match
    if (ctx.allergies.trim()) {
      const a = ctx.allergies.toLowerCase()
      const tokens = [d.name.toLowerCase().split(/[\s(/]/)[0], d.id, CLASS_LABEL[d.cls].toLowerCase()]
      if (tokens.some((t) => t.length >= 4 && a.includes(t))) out.push(mk([id], 'allergy', 'critical', `DỊ ỨNG: ghi nhận "${ctx.allergies}" khớp với ${d.name} – không dùng.`, [C('LABEL')]))
      if (d.cls === 'sglt2i' || d.cls === 'thiazide' || d.cls === 'loop' || d.cls === 'su') {
        if (/sulfa|sulfonamid/.test(a)) out.push(mk([id], 'allergy', 'moderate', `Dị ứng sulfonamid được ghi nhận – ${d.name} có cấu trúc sulfonamide (phản ứng chéo hiếm), cân nhắc.`, [C('LABEL')]))
      }
    }
  }

  // ---------- Interactions ----------
  const acei = has(known, 'acei'), arb = has(known, 'arb'), arni = has(known, 'arni')
  if (acei.length && arb.length) out.push(mk([...acei, ...arb], 'interaction', 'high', 'ACEi + ARB: không phối hợp (tăng K+, AKI, không thêm lợi ích).', [C('ESC-HTN-2024', { cor: 'III', loe: 'A' }), C('KDIGO-DM-2022')]))
  if (acei.length && arni.length) out.push(mk([...acei, ...arni], 'interaction', 'critical', 'ACEi + ARNI: CHỐNG CHỈ ĐỊNH (phù mạch) – ngừng ACEi ≥36 giờ trước khi dùng ARNI.', [C('ESC-HF-2021'), C('LABEL')]))
  if (arb.length && arni.length) out.push(mk([...arb, ...arni], 'interaction', 'high', 'ARB + ARNI: trùng lặp (ARNI đã chứa valsartan).', [C('LABEL')]))
  const raas = [...acei, ...arb, ...arni]
  const kRaisers = hasAny(known, ['mra', 'ns_mra', 'k_supplement'])
  if (raas.length && kRaisers.length) out.push(mk([...raas, ...kRaisers], 'interaction', 'moderate', 'Ức chế RAA + MRA/finerenone/bổ sung kali: nguy cơ tăng K+ – kiểm tra K+ và creatinine sau 1–4 tuần, rồi định kỳ.', [C('ESC-HF-2021'), C('KDIGO-DM-2022')]))
  const mra = has(known, 'mra'), nsmra = has(known, 'ns_mra')
  if (mra.length && nsmra.length) out.push(mk([...mra, ...nsmra], 'interaction', 'high', 'MRA steroid + finerenone: không phối hợp.', [C('LABEL')]))
  const nsaid = has(known, 'nsaid'), diur = hasAny(known, ['thiazide', 'loop'])
  if (nsaid.length && raas.length && diur.length) out.push(mk([...nsaid, ...raas, ...diur], 'interaction', 'high', '"Triple whammy": NSAID + ức chế RAA + lợi tiểu → nguy cơ tổn thương thận cấp cao.', [C('KDIGO-CKD-2024')]))
  else if (nsaid.length && raas.length) out.push(mk([...nsaid, ...raas], 'interaction', 'moderate', 'NSAID + ức chế RAA: giảm hiệu quả hạ áp, tăng nguy cơ AKI/tăng K+.', [C('KDIGO-CKD-2024')]))
  const simva = hasId(known, 'simvastatin'), amio = hasId(known, 'amiodarone'), ndhp = has(known, 'ccb_ndhp'), clari = hasId(known, 'clarithromycin')
  if (simva.length && amio.length) out.push(mk([...simva, ...amio], 'interaction', 'high', 'Simvastatin + amiodarone: tối đa simvastatin 20 mg/ngày (nguy cơ tiêu cơ vân) – cân nhắc đổi atorvastatin/rosuvastatin.', [C('LABEL')]))
  if (simva.length && ndhp.length) out.push(mk([...simva, ...ndhp], 'interaction', 'high', 'Simvastatin + diltiazem/verapamil: tối đa simvastatin 10 mg/ngày – cân nhắc đổi statin.', [C('LABEL')]))
  const cyp3aStatin = hasId(known, 'simvastatin', 'atorvastatin')
  if (cyp3aStatin.length && clari.length) out.push(mk([...cyp3aStatin, ...clari], 'interaction', 'high', 'Statin chuyển hóa CYP3A4 + clarithromycin: tạm ngừng statin trong đợt kháng sinh hoặc chọn kháng sinh khác.', [C('LABEL')]))
  if (hasId(known, 'clopidogrel').length && has(known, 'ppi').length) out.push(mk(['clopidogrel', ...has(known, 'ppi')], 'interaction', 'moderate', 'Clopidogrel + omeprazole/esomeprazole: giảm hoạt hóa clopidogrel – ưu tiên pantoprazole.', [C('LABEL')]))
  const warf = hasId(known, 'warfarin'), doac = has(known, 'doac'), ap = has(known, 'antiplatelet')
  if (warf.length && amio.length) out.push(mk([...warf, ...amio], 'interaction', 'high', 'Warfarin + amiodarone: INR tăng – giảm liều warfarin 30–50%, theo dõi INR sát.', [C('LABEL')]))
  if ((warf.length || doac.length) && (ap.length || nsaid.length)) out.push(mk([...warf, ...doac, ...ap, ...nsaid], 'interaction', 'high', 'Kháng đông + kháng tiểu cầu/NSAID: tăng nguy cơ chảy máu – chỉ phối hợp khi có chỉ định rõ (ví dụ sau HCVC/PCI), thời gian ngắn nhất, kèm PPI.', [C('ESC-AF-2024'), C('ESC-CCS-2024')]))
  if (warf.length && doac.length) out.push(mk([...warf, ...doac], 'interaction', 'critical', 'Warfarin + DOAC: trùng lặp kháng đông – không phối hợp.', [C('ESC-AF-2024')]))
  if (doac.length > 1) out.push(mk(doac, 'interaction', 'critical', 'Nhiều DOAC cùng lúc: trùng lặp kháng đông.', [C('ESC-AF-2024')]))
  if (doac.length && clari.length) out.push(mk([...doac, ...clari], 'interaction', 'moderate', 'DOAC + clarithromycin (ức chế CYP3A4/P-gp): tăng nồng độ DOAC – thận trọng chảy máu.', [C('LABEL')]))
  if (hasId(known, 'ticagrelor').length && clari.length) out.push(mk(['ticagrelor', ...clari], 'interaction', 'high', 'Ticagrelor + clarithromycin (ức chế CYP3A4 mạnh): tránh phối hợp.', [C('LABEL')]))
  const bb = has(known, 'beta_blocker')
  if (bb.length && ndhp.length) out.push(mk([...bb, ...ndhp], 'interaction', 'high', 'Chẹn beta + diltiazem/verapamil: nguy cơ chậm nhịp, block nhĩ thất, suy tim.', [C('LABEL')]))
  const hypoAgents = hasAny(known, ['su', 'insulin'])
  if (bb.length && hypoAgents.length) out.push(mk([...bb, ...hypoAgents], 'interaction', 'info', 'Chẹn beta có thể che lấp triệu chứng hạ ĐH (run, hồi hộp) ở bệnh nhân dùng insulin/SU – giáo dục nhận biết (vã mồ hôi vẫn còn).', [C('ADA-SOC-2026', { section: '6' })]))
  const sglt = has(known, 'sglt2i')
  if (sglt.length && hypoAgents.length) out.push(mk([...sglt, ...hypoAgents], 'interaction', 'moderate', 'SGLT2i + insulin/SU: cân nhắc giảm liều SU/insulin khi HbA1c gần mục tiêu để tránh hạ ĐH.', [C('ADA-SOC-2026', { section: '9' })]))
  if (has(known, 'su').length && has(known, 'insulin').length) out.push(mk([...has(known, 'su'), ...has(known, 'insulin')], 'interaction', 'moderate', 'SU + insulin (đặc biệt insulin bữa): nguy cơ hạ ĐH cao – cân nhắc ngừng SU khi dùng insulin bữa.', [C('ADA-SOC-2026', { section: '9' })]))
  if (sglt.length && has(known, 'loop').length) out.push(mk([...sglt, ...has(known, 'loop')], 'interaction', 'info', 'SGLT2i + lợi tiểu quai: nguy cơ giảm thể tích – cân nhắc giảm liều lợi tiểu khi bệnh nhân hết ứ dịch.', [C('ESC-HF-2021')]))
  const dig = has(known, 'digoxin')
  if (dig.length && (amio.length || hasId(known, 'verapamil').length)) out.push(mk([...dig, ...amio, ...hasId(known, 'verapamil')], 'interaction', 'high', 'Digoxin + amiodarone/verapamil: tăng nồng độ digoxin – giảm liều digoxin ~50%, theo dõi nồng độ.', [C('LABEL')]))
  const lt4 = hasId(known, 'levothyroxine'), minerals = hasAny(known, ['mineral', 'ppi'])
  if (lt4.length && minerals.length) out.push(mk([...lt4, ...minerals], 'interaction', 'info', 'Levothyroxine + calci/sắt/PPI: giảm hấp thu – uống cách nhau ≥4 giờ, kiểm tra TSH.', [C('ATA-HYPO-2014')]))
  if (amio.length) out.push(mk(amio, 'monitor', 'moderate', 'Amiodarone: theo dõi TSH/FT4 trước điều trị và mỗi 3–6 tháng (suy giáp/nhiễm độc giáp do amiodarone).', [C('ATA-HYPER-2016')]))
  const gc = has(known, 'glucocorticoid')
  if (gc.length) out.push(mk(gc, 'monitor', 'moderate', 'Glucocorticoid: tăng glucose (đặc biệt buổi chiều) – theo dõi ĐH; nguy cơ ức chế trục HPA nếu dùng kéo dài, không ngừng đột ngột.', [C('ES-ESE-GIAI-2024')]))
  const metf = hasId(known, 'metformin')
  if (metf.length) out.push(mk(metf, 'monitor', 'info', 'Metformin + thuốc cản quang iod: ngừng nếu eGFR <30 hoặc AKI; chỉ dùng lại sau 48 giờ khi chức năng thận ổn định.', [C('ACR-CONTRAST')]))
  return out
}

export const drugListLabel = (ids: string[]) => ids.map(drugName).join(', ')
