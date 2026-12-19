import type { NutritionPlan } from '../types/clinical'
import type { Ctx } from '../engine/context'
import { isNum } from '../calculators/units'

/** Mục tiêu dinh dưỡng tham khảo – cá nhân hóa theo cao tuổi, CKD, thai kỳ, suy tim, ĐTĐ, béo phì. */
export function buildNutrition(x: Ctx): NutritionPlan {
  const { p, c, f } = x
  const notes: string[] = []
  const e = c.egfr
  const obese = isNum(c.bmi) && c.bmi >= 25
  const basis = obese ? c.adjBwKg : p.weightKg
  let kcalPerKg: [number, number] = [25, 30]
  if (obese) { kcalPerKg = [20, 25]; notes.push('Thừa cân/béo phì: tính theo cân nặng hiệu chỉnh, tạo thâm hụt ~500–750 kcal/ngày (không dưới ~1200 kcal nữ / 1500 kcal nam nếu không có giám sát).') }
  if (isNum(c.bmi) && c.bmi < 18.5) { kcalPerKg = [30, 35]; notes.push('Gầy: tăng năng lượng, sàng lọc suy dinh dưỡng.') }
  let kcal = isNum(basis) ? ([Math.round(basis * kcalPerKg[0]), Math.round(basis * kcalPerKg[1])] as [number, number]) : undefined
  let protein = '0,8–1,0 g/kg/ngày'
  let carbs = '45–60% năng lượng; ưu tiên ngũ cốc nguyên hạt, rau, chỉ số đường huyết thấp; hạn chế đường tự do <10%'
  let fat = '25–35% năng lượng; chất béo bão hòa <10%; tránh chất béo chuyển hóa'
  let salt = '<5 g muối/ngày (~2 g natri) – tương đương <1 thìa cà phê, tính cả nước mắm/bột nêm'
  let potassium = 'Không hạn chế nếu chức năng thận và K+ bình thường; khuyến khích rau quả'
  let fluids: string | undefined

  if (f.elderly) { protein = '1,0–1,2 g/kg/ngày (phòng sarcopenia) nếu không có CKD tiến triển'; notes.push('Người cao tuổi: tránh hạn chế năng lượng quá mức; ưu tiên duy trì khối cơ, vận động sức bền + kháng lực.') }
  if (e !== undefined && e < 60 && !f.dialysis) { protein = '0,8 g/kg/ngày (CKD G3–G5 chưa lọc máu, KDIGO 2022) – tránh >1,3 g/kg'; notes.push('CKD: tránh muối thay thế chứa KCl khi dùng RAAi/MRA hoặc K+ cao.') }
  if (f.dialysis) { protein = '1,0–1,2 g/kg/ngày (lọc máu – theo chuyên khoa)'; fluids = 'Theo lượng nước tiểu tồn dư và tăng cân giữa 2 kỳ lọc' }
  if ((isNum(p.k) && p.k > 5.0) || (e !== undefined && e < 30)) potassium = `HẠN CHẾ thực phẩm giàu kali (chuối, cam, khoai, rau lá đậm, nước dừa) – tư vấn chuyên gia dinh dưỡng${isNum(p.k) ? ` (K+ ${p.k})` : ''}`
  if (isNum(p.k) && p.k < 3.5) potassium = `Tăng thực phẩm giàu kali nếu chức năng thận bình thường (K+ ${p.k})`
  if (f.hf) { salt = '<5 g muối/ngày; tránh ăn quá mặn'; fluids = 'Hạn chế 1,5–2 L/ngày chỉ khi suy tim nặng/hạ Na+ hoặc ứ dịch kháng trị'; notes.push('Suy tim: theo dõi cân nặng hằng ngày, tăng >2 kg/3 ngày → liên hệ bác sĩ.') }
  if (f.dm) { notes.push('ĐTĐ: phân bố carbohydrate đều các bữa, đếm/ước lượng carbohydrate (đặc biệt khi dùng insulin bữa); ưu tiên mô hình ăn Địa Trung Hải/DASH phù hợp khẩu vị Việt (cơm gạo lứt, giảm lượng cơm trắng, tăng rau).') }
  if (f.htn) notes.push('THA: chế độ ăn DASH, hạn chế rượu bia, giảm cân nếu thừa cân.')
  if (isNum(p.tg) && p.tg >= 5.6) { fat = 'Rất ít chất béo (10–15% năng lượng) khi TG ≥10 mmol/L; kiêng rượu tuyệt đối'; notes.push('Tăng TG nặng: kiêng rượu, hạn chế đường/nước ngọt.') }

  if (p.pregnant) {
    carbs = 'Tối thiểu 175 g carbohydrate/ngày, chia 3 bữa chính + 2–3 bữa phụ'
    protein = 'Tối thiểu 71 g protein/ngày'
    fat = 'Ưu tiên chất béo không bão hòa; chất xơ ≥28 g/ngày'
    kcal = undefined
    notes.unshift('Thai kỳ: không khuyến cáo chế độ giảm cân; mục tiêu tăng cân theo BMI trước mang thai. Acid folic, sắt, iod theo khuyến cáo sản khoa.')
    if (f.gdm) notes.push('ĐTĐ thai kỳ: liệu pháp dinh dưỡng là nền tảng; kiểm soát lượng carbohydrate bữa sáng.')
  }
  if (p.costSensitive) notes.push('Tiếp cận/chi phí: ưu tiên thực phẩm địa phương giá rẻ giàu dinh dưỡng (cá, đậu phụ, trứng, rau theo mùa); giảm thực phẩm chế biến sẵn nhiều muối.')
  if (!isNum(basis)) notes.push('Chưa có cân nặng/chiều cao – chưa tính được năng lượng mục tiêu.')

  return {
    kcalPerDay: kcal, basisWeightKg: basis, carbsPct: carbs, proteinGPerKg: protein, fatPct: fat, saltG: salt, potassium, fluids, notes,
    citations: [{ sourceId: 'ADA-SOC-2026', section: '5, 15' }, { sourceId: 'KDIGO-DM-2022', section: 'Ch.3' }, { sourceId: 'WHO-SALT-2012' }, { sourceId: 'ESC-HF-2021' }, { sourceId: 'BYT-5481-2020' }, { sourceId: 'BYT-2892-2022' }],
  }
}
