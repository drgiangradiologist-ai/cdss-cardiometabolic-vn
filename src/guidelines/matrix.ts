/** Ma trận ánh xạ Bệnh lý → Guideline áp dụng (Ưu tiên 1: VN; Ưu tiên 2: Quốc tế) */
export interface MatrixRow { pillar: string; disease: string; vn: string[]; intl: string[]; calculators: string[] }

export const GUIDELINE_MATRIX: MatrixRow[] = [
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'ĐTĐ típ 2', vn: ['BYT-5481-2020', 'BYT-1353-2021', 'VADE'], intl: ['ADA-SOC-2026', 'ESC-DM-2023', 'KDIGO-DM-2022'], calculators: ['HbA1c target', 'eGFR CKD-EPI 2021'] },
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'ĐTĐ típ 1', vn: ['BYT-DTD1', 'VADE'], intl: ['ADA-SOC-2026'], calculators: [] },
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'Tiền ĐTĐ', vn: ['BYT-3087-2023'], intl: ['ADA-SOC-2026'], calculators: [] },
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'ĐTĐ thai kỳ', vn: ['BYT-5481-2020'], intl: ['IADPSG-2010', 'ADA-SOC-2026'], calculators: ['OGTT 75 g (IADPSG)'] },
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'DKA / HHS', vn: ['BYT-3879-2014'], intl: ['ADA-HGC-2024', 'JBDS-DKA-2023', 'JBDS-HHS-2022'], calculators: ['Osm hiệu dụng', 'Na hiệu chỉnh', 'Khoảng trống anion'] },
  { pillar: '1. ĐTĐ & rối loạn ĐH', disease: 'Hạ đường huyết nặng', vn: ['BYT-5481-2020'], intl: ['ADA-SOC-2026'], calculators: ['Phân độ hạ ĐH mức 1–3'] },
  { pillar: '2. Tuyến giáp & nội tiết', disease: 'Suy giáp', vn: ['BYT-3879-2014'], intl: ['ATA-HYPO-2014', 'ATA-PREG-2017'], calculators: ['Diễn giải TSH/FT4', 'Liều LT4 1,6 µg/kg'] },
  { pillar: '2. Tuyến giáp & nội tiết', disease: 'Cường giáp / Graves / bão giáp', vn: ['BYT-3879-2014'], intl: ['ATA-HYPER-2016', 'ETA-GRAVES-2018', 'ATA-PREG-2017'], calculators: ['Burch–Wartofsky'] },
  { pillar: '2. Tuyến giáp & nội tiết', disease: 'Nhân giáp / ung thư giáp', vn: ['BYT-3879-2014'], intl: ['ATA-NODULE-2015'], calculators: ['Ngưỡng FNA theo mẫu hình siêu âm'] },
  { pillar: '2. Tuyến giáp & nội tiết', disease: 'Suy thượng thận / nguy cơ do corticoid', vn: ['BYT-3879-2014'], intl: ['ES-ESE-GIAI-2024', 'ES-PAI-2016'], calculators: ['Quy đổi liều glucocorticoid'] },
  { pillar: '3. Chuyển hóa – Lipid – Béo phì', disease: 'Rối loạn lipid máu', vn: ['BYT-3879-2014', 'BYT-5481-2020'], intl: ['ESC-EAS-DYS-2019', 'ESC-PREV-2021'], calculators: ['SCORE2', 'Đích LDL-C & % giảm', 'non-HDL-C'] },
  { pillar: '3. Chuyển hóa – Lipid – Béo phì', disease: 'Hội chứng chuyển hóa', vn: ['BYT-2892-2022'], intl: ['IDF-METS-2009'], calculators: ['Tiêu chuẩn hài hòa (vòng eo châu Á)'] },
  { pillar: '3. Chuyển hóa – Lipid – Béo phì', disease: 'Thừa cân / béo phì', vn: ['BYT-2892-2022'], intl: ['WHO-ASIA-BMI-2004', 'ADA-SOC-2026', 'ASMBS-IFSO-2022'], calculators: ['BMI châu Á', 'Vòng eo', 'Cân nặng lý tưởng/hiệu chỉnh'] },
  { pillar: '4. Tim mạch – Thận', disease: 'Tăng huyết áp', vn: ['BYT-3192-2010', 'VNHA-THA-2022'], intl: ['ESC-HTN-2024', 'ACC-AHA-HTN-2017', 'KDIGO-BP-2021'], calculators: ['Phân độ HA'] },
  { pillar: '4. Tim mạch – Thận', disease: 'Bệnh mạch vành mạn / sàng lọc HCVC', vn: [], intl: ['ESC-CCS-2024', 'ESC-ACS-2023'], calculators: ['Phân tầng nguy cơ ESC'] },
  { pillar: '4. Tim mạch – Thận', disease: 'Suy tim (HFrEF/HFmrEF/HFpEF)', vn: [], intl: ['ESC-HF-2021'], calculators: ['Phân loại theo LVEF'] },
  { pillar: '4. Tim mạch – Thận', disease: 'Rung nhĩ & dự phòng huyết khối', vn: [], intl: ['ESC-AF-2024', 'ACC-AHA-AF-2023'], calculators: ['CHA2DS2-VA', 'CHA2DS2-VASc', 'CrCl Cockcroft–Gault (liều DOAC)'] },
  { pillar: '4. Tim mạch – Thận', disease: 'CKD / liên trục tim–thận', vn: [], intl: ['KDIGO-CKD-2024', 'KDIGO-DM-2022', 'ACR-CONTRAST'], calculators: ['eGFR CKD-EPI 2021', 'Giai đoạn G/A', 'Bản đồ nhiệt KDIGO'] },
]
