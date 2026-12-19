import type { ComparisonRow, Condition } from '../types/clinical'

type Row = Omit<ComparisonRow, 'relevant'> & { appliesTo: Condition[] }

/**
 * So sánh BYT/VN vs Quốc tế – nội dung VN cần đối chiếu nguyên văn văn bản gốc trước khi dùng hội chẩn.
 * Nguyên tắc: chỉ nêu điểm khác biệt đã biết, không suy diễn ngưỡng mới.
 */
export const COMPARISON_ROWS: Row[] = [
  {
    topic: 'Mục tiêu HbA1c (ĐTĐ típ 2)', appliesTo: ['t2dm'],
    vn: 'Đa số <7%; cá thể hóa (chặt hơn ở người trẻ, nới lỏng ở người cao tuổi/nhiều bệnh).', intl: 'ADA: <7% cho đa số người lớn; nới lỏng <8% khi cao tuổi/suy yếu/nguy cơ hạ ĐH.',
    verdict: 'same', citationsVN: [{ sourceId: 'BYT-5481-2020' }], citationsINT: [{ sourceId: 'ADA-SOC-2026', section: '6' }],
  },
  {
    topic: 'Thuốc đầu tay ĐTĐ típ 2 có bệnh tim–thận', appliesTo: ['t2dm', 'hf', 'ckd', 'ascvd_cad'],
    vn: 'Metformin là nền tảng; ưu tiên SGLT2i/GLP-1 RA khi có ASCVD, suy tim, CKD (cập nhật theo ADA giai đoạn 2019–2020).', intl: 'ADA 2026/ESC 2023/KDIGO 2022: SGLT2i và/hoặc GLP-1 RA bảo vệ cơ quan ĐỘC LẬP với HbA1c và metformin; SGLT2i khởi trị khi eGFR ≥20.',
    verdict: 'partial', citationsVN: [{ sourceId: 'BYT-5481-2020' }, { sourceId: 'BYT-1353-2021' }], citationsINT: [{ sourceId: 'ADA-SOC-2026' }, { sourceId: 'ESC-DM-2023' }, { sourceId: 'KDIGO-DM-2022' }],
  },
  {
    topic: 'Đích huyết áp chung', appliesTo: ['htn'],
    vn: 'BYT 2010: <140/90 mmHg; <130/80 ở ĐTĐ/CKD. Hội Tim mạch VN 2022: <130/80 nếu dung nạp (đối chiếu nguyên văn).', intl: 'ESC 2024: HATT 120–129 mmHg nếu dung nạp. ACC/AHA: <130/80. KDIGO 2021 (CKD): HATT <120.',
    verdict: 'differs', citationsVN: [{ sourceId: 'BYT-3192-2010' }, { sourceId: 'VNHA-THA-2022' }], citationsINT: [{ sourceId: 'ESC-HTN-2024' }, { sourceId: 'ACC-AHA-HTN-2017' }, { sourceId: 'KDIGO-BP-2021' }],
  },
  {
    topic: 'Ngưỡng chẩn đoán THA', appliesTo: ['htn'],
    vn: '≥140/90 mmHg tại phòng khám.', intl: 'ESC 2024: ≥140/90 (thêm nhóm "HA tăng" 120–139/70–89). ACC/AHA 2017: ≥130/80.',
    verdict: 'partial', citationsVN: [{ sourceId: 'BYT-3192-2010' }], citationsINT: [{ sourceId: 'ESC-HTN-2024' }, { sourceId: 'ACC-AHA-HTN-2017' }],
  },
  {
    topic: 'Đích LDL-C nguy cơ rất cao', appliesTo: ['dyslipidemia', 'ascvd_cad', 'ascvd_stroke', 'ascvd_pad', 't2dm'],
    vn: 'Văn bản BYT hiện hành (ĐTĐ 2020, Nội tiết 2014) dùng các đích cũ hơn/kém chặt hơn – đối chiếu nguyên văn khi hội chẩn.', intl: 'ESC/EAS 2019: <1,4 mmol/L (55 mg/dL) + giảm ≥50%; ADA: <1,4 mmol/L (55 mg/dL) khi ĐTĐ có ASCVD.',
    verdict: 'differs', citationsVN: [{ sourceId: 'BYT-5481-2020' }, { sourceId: 'BYT-3879-2014' }], citationsINT: [{ sourceId: 'ESC-EAS-DYS-2019' }, { sourceId: 'ADA-SOC-2026', section: '10' }],
  },
  {
    topic: 'Ngưỡng BMI béo phì', appliesTo: ['obesity'],
    vn: 'Ngưỡng châu Á: thừa cân 23–24,9; béo phì ≥25 kg/m².', intl: 'WHO toàn cầu: thừa cân 25–29,9; béo phì ≥30 kg/m². ADA khuyến nghị ngưỡng thấp hơn cho người gốc Á.',
    verdict: 'differs', citationsVN: [{ sourceId: 'BYT-2892-2022' }], citationsINT: [{ sourceId: 'WHO-ASIA-BMI-2004' }, { sourceId: 'ADA-SOC-2026', section: '8' }],
  },
  {
    topic: 'Dự phòng huyết khối rung nhĩ', appliesTo: ['af'],
    vn: 'Chưa có văn bản BYT riêng được xác minh trong hệ thống – thực hành thường theo ESC/ACC-AHA.', intl: 'ESC 2024: CHA2DS2-VA (bỏ giới), ≥2 → kháng đông; ACC/AHA 2023: CHA2DS2-VASc ≥2 nam / ≥3 nữ. DOAC ưu tiên hơn VKA.',
    verdict: 'partial', citationsVN: [{ sourceId: 'VNHA-THA-2022' }], citationsINT: [{ sourceId: 'ESC-AF-2024' }, { sourceId: 'ACC-AHA-AF-2023' }],
  },
  {
    topic: 'Chẩn đoán ĐTĐ thai kỳ', appliesTo: ['gdm'],
    vn: 'NPDNG 75 g tuần 24–28, ngưỡng IADPSG (5,1 / 10,0 / 8,5 mmol/L).', intl: 'ADA/WHO 2013: tương tự (chiến lược 1 bước); ADA cũng chấp nhận chiến lược 2 bước.',
    verdict: 'same', citationsVN: [{ sourceId: 'BYT-5481-2020' }], citationsINT: [{ sourceId: 'IADPSG-2010' }, { sourceId: 'ADA-SOC-2026', section: '2' }],
  },
  {
    topic: 'Thuốc kháng giáp trong thai kỳ', appliesTo: ['hyperthyroid', 'graves'],
    vn: 'Nội dung BYT 2014 về cường giáp thai kỳ – đối chiếu nguyên văn.', intl: 'ATA 2017: PTU trong 3 tháng đầu, cân nhắc chuyển methimazole sau đó; FT4 mục tiêu ở/hơi trên giới hạn trên.',
    verdict: 'partial', citationsVN: [{ sourceId: 'BYT-3879-2014' }], citationsINT: [{ sourceId: 'ATA-PREG-2017' }],
  },
  {
    topic: 'Đánh giá nguy cơ tim mạch tổng thể', appliesTo: ['htn', 'dyslipidemia'],
    vn: 'Chưa có thang điểm được hiệu chỉnh cho dân số Việt Nam.', intl: 'ESC: SCORE2/SCORE2-OP (4 vùng châu Âu); ACC/AHA: PCE/PREVENT. Đều cần thận trọng khi áp dụng cho người Việt.',
    verdict: 'differs', citationsVN: [{ sourceId: 'VNHA-THA-2022' }], citationsINT: [{ sourceId: 'ESC-PREV-2021' }, { sourceId: 'SCORE2-2021' }],
  },
]

export function buildComparison(conditions: Condition[]): ComparisonRow[] {
  return COMPARISON_ROWS.map(({ appliesTo, ...r }) => ({ ...r, relevant: appliesTo.some((a) => conditions.includes(a)) }))
    .sort((a, b) => Number(b.relevant) - Number(a.relevant))
}
