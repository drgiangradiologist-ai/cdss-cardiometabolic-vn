# Kiến trúc

## 1. Cây thư mục

```
cdss-cardiometabolic/
├── index.html                      # khung HTML (lang=vi, no-referrer, noindex)
├── public/                         # manifest PWA, service worker (chỉ cache tài nguyên tĩnh), icon
├── demo/cdss-cardiometabolic.html  # bản build 1 file – mở trực tiếp, không cần server
├── docs/                           # ARCHITECTURE, GUIDELINE_MATRIX, TEST_REPORT
└── src/
    ├── types/clinical.ts           # Kiểu dữ liệu: PatientInput, CDSSResult, Citation, GuidelineSource…
    ├── guidelines/                 # TẦNG TRI THỨC (dữ liệu, không logic)
    │   ├── recommendation.schema.json   # JSON Schema chuẩn cho 1 khuyến cáo
    │   ├── data/sources.json            # Sổ đăng ký nguồn (41 nguồn, trạng thái xác minh)
    │   ├── data/diabetes.json           # 12 khuyến cáo ĐTĐ
    │   ├── data/thyroid.json            # 9 khuyến cáo tuyến giáp – thượng thận
    │   ├── data/lipid_obesity.json      # 8 khuyến cáo lipid – béo phì – HCCH
    │   ├── data/cardio_renal.json       # 17 khuyến cáo THA – suy tim – rung nhĩ – mạch vành – CKD
    │   ├── data/emergency.json          # 8 khuyến cáo cấp cứu
    │   ├── comparison.ts                # Bảng so sánh BYT vs Quốc tế
    │   ├── matrix.ts                    # Ma trận Bệnh lý → Guideline
    │   └── index.ts                     # Nạp registry, formatCitation(), VERIFY_NOTICE
    ├── calculators/                # TẦNG TÍNH TOÁN (hàm thuần, có test)
    │   ├── units.ts                     # mmol/L ↔ mg/dL, µmol/L ↔ mg/dL
    │   ├── anthropometrics.ts           # BMI (ngưỡng châu Á), vòng eo, cân nặng lý tưởng/hiệu chỉnh
    │   ├── renal.ts                     # eGFR CKD-EPI 2021, CrCl Cockcroft–Gault, G/A, bản đồ nhiệt KDIGO
    │   ├── score2.ts                    # SCORE2 (hệ số ESC 2021, hiệu chỉnh 4 vùng)
    │   └── scores.ts                    # CHA2DS2-VA, Burch–Wartofsky, Osm hiệu dụng, Na hiệu chỉnh, AG
    ├── engine/                     # TẦNG SUY LUẬN
    │   ├── validate.ts                  # Giới hạn sinh lý, lỗi logic, nghi nhầm đơn vị, dữ liệu thiếu
    │   ├── drugs.ts                     # Danh mục 77 thuốc: nhóm, thai kỳ, quy tắc thận, suy tim, chi phí
    │   ├── drugSafety.ts                # Chống chỉ định, chỉnh liều eGFR/CrCl, K+, gan, dị ứng, ~25 cặp tương tác
    │   ├── context.ts                   # Ctx: gom cảnh báo, hướng xử trí, thẻ; tự LỌC thuốc đề xuất không an toàn
    │   └── index.ts                     # runCDSS(input) → CDSSResult (hàm thuần, không I/O)
    ├── modules/                    # TẦNG CHUYÊN KHOA (logic kích hoạt → tham chiếu id khuyến cáo)
    │   ├── emergency.ts                 # DKA/euDKA/HHS, hạ ĐH, cấp cứu THA, HCVC, suy tim cấp, bão giáp, hôn mê phù niêm, cơn suy thượng thận, điện giải
    │   ├── diabetes.ts                  # Chẩn đoán, mục tiêu, thuật toán ưu tiên bảo vệ cơ quan, thai kỳ
    │   ├── thyroid.ts                   # Diễn giải TSH/FT4, suy/cường giáp (± thai kỳ), nhân giáp, corticoid
    │   ├── lipidObesity.ts              # Phân tầng nguy cơ ESC, đích LDL-C, % giảm, TG, HCCH, béo phì
    │   ├── cardioRenal.ts               # THA (bậc phối hợp), HFrEF 4 trụ cột/HFpEF, rung nhĩ, ASCVD, CKD, finerenone
    │   └── nutrition.ts                 # Năng lượng, macros, muối, kali, dịch – theo cao tuổi/CKD/thai kỳ/suy tim
    ├── data/mockCases.ts           # 4 ca mẫu ẩn danh
    ├── ui/                         # TẦNG GIAO DIỆN (React)
    │   ├── App.tsx                      # Header, disclaimer, chọn ca mẫu, "Xóa ca mới"
    │   ├── components/InputPanel.tsx    # Quick Input Panel (9 nhóm)
    │   ├── components/Results.tsx       # 7 tab kết quả
    │   └── labels.ts
    └── tests/                      # Vitest: calculators, schema, scenarios (5 kịch bản + hồi quy)
```

## 2. Luồng xử lý

```
PatientInput ──► validate (loại giá trị vô lý, phát hiện nhầm đơn vị) ──► calculators (BMI, eGFR, CrCl, SCORE2…)
     ──► Flags (dm, hf, hfref, ckd, ascvd, pregnant…) ──► modules: emergency → diabetes → thyroid → lipid → cardioRenal
     ──► Ctx.card(id) lấy nội dung từ JSON + sàng lọc thuốc đề xuất qua drugSafety (thai kỳ, thận, K+, suy tim, dị ứng)
     ──► drugSafety(thuốc đang dùng) ──► nutrition ──► comparison ──► CDSSResult
```

Nguyên tắc an toàn trong engine:

- **Không bao giờ trả về phác đồ rỗng**: nếu không thẻ nào kích hoạt → thẻ "Chưa đủ dữ liệu" kèm danh sách dữ liệu thiếu.
- **Thuốc đề xuất luôn được sàng lọc**: thuốc chống chỉ định/cần tránh bị loại khỏi danh sách và ghi rõ lý do "⛔ Đã loại…".
- **Giá trị vô lý không được dùng để tính** (eGFR ≤0, K+ 12…) nhưng vẫn hiện lỗi rõ ràng; thiếu eGFR → mọi thuốc thải qua thận gắn nhãn "cần eGFR".
- **Đợt cấp** (DKA/HHS/AKI/sốc) → hoãn khởi trị SGLT2i/metformin, cảnh báo eGFR không tin cậy.
- Mỗi module chạy trong `try/catch` riêng: lỗi một module không làm sập toàn bộ kết quả.

## 3. Schema JSON chuẩn cho một khuyến cáo

File: `src/guidelines/recommendation.schema.json` (JSON Schema 2020-12, kiểm tra tự động bằng Ajv trong `schema.test.ts`).

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| `id` | ✓ | Mã duy nhất dạng `NHÓM-TÊN` (vd `DM-SGLT2-ORGAN`) – module tham chiếu qua id |
| `pillar` | ✓ | `diabetes` · `thyroid_endocrine` · `lipid_obesity` · `cardio_renal` · `emergency` · `nutrition` |
| `conditions` | ✓ | Mã bệnh lý áp dụng |
| `category` | ✓ | `diagnosis` · `target` · `drug_class` · `monitoring` · `admission` · `lifestyle` · `safety` |
| `title`, `statement` | ✓ | Nội dung hiển thị; không tự đặt ngưỡng chưa xác thực |
| `citations[]` | ✓ | `{ sourceId, section?, cor?, loe? }` – `sourceId` phải có trong `sources.json` |
| `drugClasses`, `cautions` |  | Nhóm thuốc, cảnh báo tĩnh |
| `triggerSummary` | ✓ | Điều kiện kích hoạt dạng người đọc được (để hội đồng chuyên môn duyệt) |
| `lastReviewed` | ✓ | `YYYY-MM` |

Ví dụ:

```json
{
  "id": "DM-SGLT2-ORGAN",
  "pillar": "diabetes",
  "conditions": ["t2dm", "hf", "ckd"],
  "category": "drug_class",
  "title": "Ức chế SGLT2 – bảo vệ tim–thận (độc lập HbA1c và metformin)",
  "statement": "Ở ĐTĐ típ 2 có suy tim và/hoặc CKD (eGFR ≥20), ưu tiên SGLT2i có bằng chứng…",
  "drugClasses": ["sglt2i"],
  "citations": [
    { "sourceId": "KDIGO-DM-2022", "section": "Rec 1.3.1", "cor": "1", "loe": "A" },
    { "sourceId": "ESC-DM-2023", "cor": "I", "loe": "A" },
    { "sourceId": "BYT-5481-2020" }
  ],
  "cautions": ["Tạm ngừng khi bệnh cấp, nhịn ăn, 3 ngày trước phẫu thuật"],
  "triggerSummary": "ĐTĐ2 + (suy tim hoặc CKD) và eGFR ≥20, không mang thai.",
  "lastReviewed": "2026-12"
}
```

Bản ghi nguồn (`sources.json`):

```json
{ "id": "BYT-5481-2020", "org": "Bộ Y tế", "title": "Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2",
  "year": 2020, "docNumber": "QĐ 5481/QĐ-BYT (30/12/2020)", "priority": 1, "region": "VN",
  "verification": "verified", "lastChecked": "2026-12-19",
  "note": "Sửa đổi bởi QĐ 1353/QĐ-BYT (23/02/2021)." }
```

Hiển thị trên UI: `[Bộ Y tế – QĐ 5481/QĐ-BYT (30/12/2020)]`, `[ESC – … 2023 – Class/Grade I, LOE A]` + nhãn **⚠ Đối chiếu bản cập nhật tại thời điểm khám**. Test tự động bảo đảm nguồn `to_verify` của Việt Nam **không** hiển thị số quyết định.
