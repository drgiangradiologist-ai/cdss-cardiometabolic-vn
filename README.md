# CDSS Tim mạch – Chuyển hóa (tham khảo cho bác sĩ Việt Nam)

Ứng dụng web SPA/PWA hỗ trợ quyết định lâm sàng **tham khảo** cho trục **Nội tiết – Chuyển hóa – Tim mạch – Thận**.

> ⚠ Công cụ hỗ trợ tham khảo cho bác sĩ, **không thay thế phán đoán lâm sàng và hồ sơ bệnh án chính thức**. Mọi thẻ khuyến cáo phải *đối chiếu bản cập nhật tại thời điểm khám*. Nguồn đánh dấu ◔ chưa được xác minh nguyên văn.

## Chạy ngay (không cần build)

Mở file **`demo/cdss-cardiometabolic.html`** bằng Chrome/Edge/Firefox (double-click). Toàn bộ ứng dụng nằm trong 1 file, chạy offline, không gọi mạng. Chọn ca mẫu ở góc trên phải.

## Chạy từ mã nguồn

Yêu cầu Node.js ≥ 20.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 64 test: công cụ tính + schema + 5 kịch bản bắt buộc + hồi quy
npm run build        # bản PWA -> dist/ (đặt lên web server tĩnh bất kỳ, cài được như app)
npm run build:single # bản 1 file -> dist-single/index.html
```

## Stack

React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + Vitest + Ajv (kiểm tra JSON Schema). Engine lâm sàng là **TypeScript thuần, không phụ thuộc UI**, có thể tái sử dụng (API, app di động, HIS).

## Privacy-first

- Dữ liệu ca bệnh chỉ nằm trong bộ nhớ React của tab: **không** localStorage/sessionStorage/IndexedDB/cookie, **không** gọi mạng, không analytics.
- Không có trường họ tên/mã hồ sơ. Nút **"🧹 Xóa ca mới"** xóa sạch; đóng tab = mất dữ liệu.
- Service worker (chỉ bản PWA) chỉ cache tài nguyên tĩnh.

## Tài liệu

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – kiến trúc thư mục, luồng xử lý, schema JSON khuyến cáo
- [docs/GUIDELINE_MATRIX.md](docs/GUIDELINE_MATRIX.md) – ma trận Bệnh lý → Guideline
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) – báo cáo kiểm thử 5 kịch bản bắt buộc

## Quy trình cập nhật khuyến cáo

1. Sửa/thêm nguồn trong `src/guidelines/data/sources.json` (chỉ đặt `docNumber` khi đã đối chiếu văn bản gốc; khi đó `verification: "verified"`).
2. Sửa nội dung khuyến cáo trong `src/guidelines/data/*.json` (phải hợp lệ theo `recommendation.schema.json`).
3. Nếu đổi ngưỡng kích hoạt, sửa logic trong `src/modules/*.ts` và test trong `src/tests/`.
4. `npm test` phải xanh trước khi phát hành.
