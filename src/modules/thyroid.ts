import type { Ctx } from '../engine/context'
import { isNum } from '../calculators/units'

// Khoảng tham chiếu mặc định (phụ thuộc phòng xét nghiệm – hiển thị rõ cho bác sĩ)
export const TSH_REF = { low: 0.4, high: 4.0 }
export const FT4_REF = { low: 12, high: 22 } // pmol/L

export function thyroidPattern(tsh?: number, ft4?: number): string | undefined {
  if (!isNum(tsh)) return undefined
  const ft4Low = isNum(ft4) && ft4 < FT4_REF.low
  const ft4High = isNum(ft4) && ft4 > FT4_REF.high
  if (tsh > TSH_REF.high && ft4High) return 'TSH tăng + FT4 tăng: nghi u tuyến yên tiết TSH/kháng hormone giáp/nhiễu xét nghiệm'
  if (tsh > TSH_REF.high) return ft4Low ? 'Suy giáp rõ (TSH tăng, FT4 giảm)' : isNum(ft4) ? 'Suy giáp dưới lâm sàng (TSH tăng, FT4 bình thường)' : 'Suy giáp (TSH tăng – cần FT4)'
  if (tsh < TSH_REF.low && ft4High) return 'Cường giáp rõ (TSH thấp, FT4 tăng)'
  if (tsh < TSH_REF.low && ft4Low) return 'Suy giáp trung ương? (TSH thấp, FT4 giảm) – đánh giá tuyến yên'
  if (tsh < TSH_REF.low) return isNum(ft4) ? 'Cường giáp dưới lâm sàng (TSH thấp, FT4 bình thường)' : 'Cường giáp? (TSH thấp – cần FT4, FT3)'
  if (ft4Low) return 'TSH bình thường + FT4 giảm: nghi suy giáp trung ương'
  return 'Bình giáp (TSH trong khoảng tham chiếu)'
}

export function runThyroid(x: Ctx) {
  const { p, c, f } = x
  const pat = c.thyroidPattern ?? ''
  const hyper = f.hyperthyroid || pat.startsWith('Cường giáp')
  const hypo = f.hypothyroid || pat.startsWith('Suy giáp rõ') || pat.startsWith('Suy giáp dưới') || pat.startsWith('Suy giáp (')

  if (hyper) {
    if (p.pregnant) {
      const firstTri = p.gestationalWeeks === undefined || p.gestationalWeeks < 14
      x.card('TH-PREG-HYPER', {
        priority: 1,
        drugs: firstTri ? ['ptu', 'propranolol'] : ['methimazole', 'propranolol'],
        rationale: `Tuổi thai ${p.gestationalWeeks ?? 'chưa rõ (xử lý như 3 tháng đầu)'} tuần → ${firstTri ? 'PTU' : 'có thể chuyển methimazole'}. ${pat}. Kiểm tra TRAb.`,
        cautions: x.onClass('methimazole') && firstTri ? ['⛔ Bệnh nhân ĐANG dùng methimazole trong 3 tháng đầu → chuyển PTU (tỷ lệ quy đổi ~1:20, methimazole 1 mg ≈ PTU 20 mg).'] : [],
      })
    } else {
      x.card('TH-HYPER-ATD', { priority: 2, drugs: ['methimazole', 'propranolol'], rationale: pat || 'Có chẩn đoán cường giáp.', cautions: f.hf ? ['Suy tim: thận trọng chẹn beta liều cao khi suy tim mất bù do nhiễm độc giáp'] : x.has('asthma') ? ['Hen: chẹn beta không chọn lọc (propranolol) chống chỉ định tương đối – cân nhắc chẹn beta chọn lọc hoặc CCB non-DHP'] : [] })
    }
  }
  if (hypo) {
    if (p.pregnant) x.card('TH-PREG-HYPO', { priority: 1, drugs: ['levothyroxine'], rationale: `${pat}. TSH ${p.tsh ?? '–'} mIU/L.` })
    else {
      const elderlyCad = (isNum(p.age) && p.age >= 65) || f.ascvd
      const dose = isNum(p.weightKg) ? Math.round((1.6 * p.weightKg) / 12.5) * 12.5 : undefined
      const subclinicalLow = pat.startsWith('Suy giáp dưới') && isNum(p.tsh) && p.tsh < 10
      x.card('TH-HYPO-LT4', {
        priority: subclinicalLow ? 3 : 2,
        drugs: subclinicalLow ? [] : ['levothyroxine'],
        rationale: subclinicalLow
          ? `${pat} với TSH ${p.tsh} <10: thường theo dõi, lặp lại TSH + anti-TPO sau 6–12 tuần; điều trị nếu dự định có thai/triệu chứng.`
          : `${pat || 'Suy giáp'}. ${elderlyCad ? 'Cao tuổi/bệnh mạch vành → khởi đầu 12,5–25 µg/ngày, tăng dần.' : dose ? `Liều đủ ước tính ~${dose} µg/ngày (1,6 µg/kg).` : ''}`,
      })
    }
  }
  if (x.has('thyroid_nodule') || x.has('thyroid_cancer')) {
    x.card('TH-NODULE', { priority: 3, rationale: isNum(p.tsh) ? (p.tsh < TSH_REF.low ? `TSH ${p.tsh} thấp → xạ hình tuyến giáp trước.` : `TSH ${p.tsh} không thấp → siêu âm phân tầng nguy cơ ± FNA.`) : 'Cần TSH trước tiên.' })
  }
  if (x.onClass('amiodarone')) x.card('TH-AMIODARONE', { priority: 3 })

  // Glucocorticoid exposure
  const pe = p.steroidPredEqMgDay, wk = p.steroidWeeks
  if ((isNum(pe) && pe >= 5 && isNum(wk) && wk >= 4) || x.has('adrenal_insufficiency') || x.onClass('prednisolone', 'dexamethasone')) {
    x.card('AD-STEROID-HPA', {
      priority: 2,
      rationale: isNum(pe) ? `Liều ~${pe} mg prednisolone tương đương/ngày × ${wk ?? '?'} tuần. Quy đổi: prednisolone 5 mg ≈ hydrocortisone 20 mg ≈ methylprednisolone 4 mg ≈ dexamethasone 0,75 mg.` : 'Đang dùng glucocorticoid/suy thượng thận.',
      cautions: f.dm ? ['ĐTĐ + corticoid: tăng glucose buổi chiều–tối, cân nhắc insulin NPH buổi sáng theo liều steroid'] : [],
    })
  }
}
