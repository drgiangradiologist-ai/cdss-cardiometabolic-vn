# Báo cáo kiểm thử bắt buộc

- Ngày chạy: 19/12/2026 · Công cụ: Vitest 5 (Node 22) · Lệnh: `npm test`
- **Kết quả cuối: 64/64 test PASS** (11 công cụ tính, 5 schema/registry, 38 kịch bản bắt buộc, 10 hồi quy)
- Kiểm tra giao diện: headless Chrome trên bản 1 file – desktop 1440px và mobile 390px, 4 ca mẫu + nhập tay eGFR = 0 / K+ 7,5 → **0 lỗi JavaScript/console**; sau khi dùng app `localStorage`/`sessionStorage` = 0 mục.

## Tổng hợp theo kịch bản

| # | Kịch bản | Số test | Kết quả | Hành vi đã xác nhận |
|---|---|---|---|---|
| 1 | ĐTĐ2 + Suy tim + CKD 3b–4 | 8 | ✅ PASS | eGFR 39 → G3b-A3; **SGLT2i ưu tiên 1**; HFrEF 4 trụ cột (nêu thiếu chẹn beta có bằng chứng/MRA/SGLT2i, atenolol không có bằng chứng, ACEi→ARNI cách 36 giờ); metformin giảm liều ≤1000 mg (eGFR 30–44) → **chống chỉ định** ở G4; pioglitazone chống chỉ định (suy tim); glibenclamide tránh (eGFR <60); K+ 5,1 → **không khởi trị MRA/finerenone**; eGFR <20 → không khởi trị SGLT2i, chuyển GLP-1 RA; nhãn dapagliflozin ≥25 được nêu ở eGFR 20–24 |
| 2 | THA + RLLM nguy cơ rất cao | 7 | ✅ PASS | Nguy cơ RẤT CAO (ASCVD); **đích LDL-C <1,4 mmol/L (54–55 mg/dL), giảm ≥50%**, LDL 3,6 → cần giảm 61% → statin cường độ cao + ezetimibe, không thêm statin thứ hai; **đích HATT 120–129 (ESC 2024)** / <130/80 (ADA/VN); đang 1 nhóm (amlodipine) → thêm RAAi + thiazide-like; phát hiện ACEi + ARB và simvastatin + diltiazem; bảng BYT vs Quốc tế đánh dấu dòng liên quan |
| 3 | Cấp cứu (DKA/HHS/bão giáp…) | 6 | ✅ PASS | DKA nặng (pH 6,98, HCO3 7, K+ 3,2) → **ICU**, cảnh báo đỏ, **hoãn insulin tới khi K+ ≥3,5**, AG = 26; HHS (Osm 345) → ICU; DKA thể ĐH bình thường do SGLT2i → ngừng SGLT2i; bão giáp BWPS ≥45 → ICU; HA 220/130 + đau ngực → ICU, 190/112 không tổn thương cơ quan → chỉ "khẩn"; hạ ĐH do SU + lú lẫn → nhập viện |
| 4 | Thai kỳ + cường giáp / ĐTĐ thai kỳ | 5 | ✅ PASS | **Losartan, atorvastatin bị CHẶN (critical)**; methimazole 3 tháng đầu → tránh, đề xuất **PTU**; ở 20 tuần cho phép methimazole; không thuốc chống chỉ định nào lọt vào danh sách đề xuất; THA thai kỳ → labetalol/nifedipine/methyldopa; ĐTĐ thai kỳ: OGTT đạt → chẩn đoán, **insulin ưu tiên**, chặn SGLT2i/GLP-1 RA/statin/ACEi, metformin "không phải đầu tay", dinh dưỡng ≥175 g carbohydrate |
| 5 | Edge cases & validation | 12 | ✅ PASS | Input rỗng → không crash, thẻ "Chưa đủ dữ liệu" + danh sách thiếu; **eGFR = 0 / âm** → lỗi rõ, không dùng để chỉnh liều, thuốc thải qua thận gắn "cần eGFR"; **K+ 7,2** → cảnh báo đỏ + ICU + ngừng RAAi/MRA; **K+ 2,3** → ICU; K+ 12 → nghi tan máu/lỗi nhập, bị loại; nhầm mg/dL được gợi ý; HA tâm trương ≥ tâm thu, LDL ≥ TC, nam "mang thai" → lỗi logic; NaN/chuỗi không crash; rung nhĩ thiếu creatinine → không đưa liều DOAC sai; lọc máu → chặn metformin/dabigatran; mọi thẻ đều có citation hợp lệ |

## Lỗi phát hiện và cách khắc phục

Lần chạy đầu 54/54 test xanh, nhưng rà soát lâm sàng toàn bộ đầu ra (4 ca mẫu + HHS, ĐTĐ thai kỳ, eGFR = 0, rung nhĩ CKD) và kiểm tra giao diện tìm ra 14 lỗi mà test chưa bắt được. Tất cả đã sửa; 10 lỗi logic có test hồi quy riêng (BUG-01 → BUG-10).

| Mã | Lỗi phát hiện | Mức độ | Cách khắc phục |
|---|---|---|---|
| BUG-01 | Bệnh nhân **HFrEF** (LVEF 30%) nhận ghi chú "GLP-1 RA cải thiện HFpEF (STEP-HFpEF)" | Trung bình | Chỉ hiện khi LVEF ≥45% |
| BUG-02 | TG 2,3 mmol/L hiển thị tiêu đề "Tăng triglycerid **nặng** – nguy cơ viêm tụy" | Trung bình | Tách khuyến cáo riêng `LP-TG-RESIDUAL` (TG tồn dư, ESC/EAS IIb) |
| BUG-03 | Bệnh mạch vành EF bảo tồn, không đau ngực bị ghi "chẹn beta **chỉ định bắt buộc**" (sai so với ESC CCS 2024) | Trung bình | Tách chỉ định: HFrEF, rung nhĩ (kiểm soát tần số), mạch vành có triệu chứng/sau NMCT gần đây = "cân nhắc" |
| BUG-04 | Người hút thuốc nguy cơ rất cao không có khuyến cáo cai thuốc | Trung bình | Thêm khuyến cáo `LS-SMOKING` (ESC 2021, I-A) |
| BUG-05 | Hạ kali **trong DKA** được khuyên "bù kali đường uống" | **Cao** | Trong DKA/HHS: bù kali tĩnh mạch có monitor, hoãn insulin tới khi K+ ≥3,5 |
| BUG-06 | Trong HHS/DKA engine vẫn đề xuất **khởi trị SGLT2i** và phân giai đoạn CKD từ creatinine của AKI | **Cao** | Cờ `acuteCrisis`: hoãn SGLT2i, tạm ngừng metformin; cảnh báo "eGFR không tin cậy"; ghi chú CKD cần bất thường >3 tháng |
| BUG-07 | Thai kỳ + cường giáp rõ (nhịp 112) được xếp "ngoại trú" thông thường | Trung bình | Nâng mức "khẩn – hội chẩn nội tiết–sản khoa trong tuần" |
| BUG-08 | Thai phụ hiện thẻ điều trị béo phì (GLP-1 RA/tirzepatide) | Trung bình | Ẩn thẻ béo phì khi mang thai (các thuốc vẫn bị chặn ở lớp an toàn) |
| BUG-09 | Suy tim chưa có LVEF hiển thị tiêu đề "EF bảo tồn (>40%)" | Thấp | Gắn nhãn "LVEF CHƯA RÕ", yêu cầu siêu âm tim |
| BUG-10 | DKA chỉ ghi "0,1 U/kg/giờ" | Thấp | Tự quy đổi theo cân nặng (58 kg → 5,8 U/giờ) |
| BUG-11 | Citation lặp năm: "Standards of Care in Diabetes—2026 **2026**" | Thấp (UI) | `formatCitation` không nối năm nếu tên đã chứa năm |
| BUG-12 | Thuốc đang dùng chống chỉ định mức "cao" (pioglitazone + suy tim) không hiện ở tab Tổng quan | Trung bình (UI) | Đưa cả chống chỉ định/cần tránh mức cao lên Red flags |
| BUG-13 | Trên điện thoại, kết quả nằm dưới form dài; header dính chiếm ~40% màn hình | Trung bình (UI) | Header chỉ dính trên màn hình lớn; nút "↓ Xem kết quả (n cảnh báo đỏ)" trên mobile |
| BUG-14 | Tên thuốc lặp trong cảnh báo ("Glibenclamide: Glibenclamide: …") | Thấp (UI) | Bỏ tiền tố khi thông điệp đã chứa tên thuốc |

Ngoài ra đã xóa một assertion vô nghĩa (luôn đúng) trong test KB1 để báo cáo phản ánh đúng mức kiểm tra.

## Giới hạn đã biết (chưa phải lỗi, cần hội đồng chuyên môn quyết định)

1. 34/41 nguồn đánh dấu ◔ (chưa đối chiếu nguyên văn) – gồm toàn bộ guideline quốc tế và VADE, Hội Tim mạch VN; mức bằng chứng (Class/LOE) chỉ ghi khi chắc chắn.
2. SCORE2 chưa hiệu chỉnh cho người Việt; chưa tích hợp SCORE2-OP (≥70 tuổi) và SCORE2-Diabetes.
3. Khoảng tham chiếu TSH/FT4 mặc định (0,4–4,0 mIU/L; 12–22 pmol/L), chưa có khoảng theo quý thai kỳ.
4. Phân tầng chi phí thuốc là ước lượng 3 mức, chưa gắn danh mục BHYT hiện hành.
5. Engine chưa được thẩm định trên dữ liệu bệnh nhân thật – cần nghiên cứu đối chiếu trước khi dùng rộng rãi.
