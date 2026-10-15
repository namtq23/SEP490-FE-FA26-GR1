# BBK Travel — ERP Báo giá Tour (web)

Hệ thống nội bộ số hoá giá nhà cung cấp (khách sạn, xe, nhà hàng, vé tham quan, visa) và hỗ trợ Sale làm báo giá tour B2B theo ngày. Bản UI chạy hoàn toàn trên dữ liệu mẫu (mock), sẵn đường nối sang API thật.

## Chạy

```bash
npm install
npm run dev          # http://localhost:5174 (đặt PORT=… để đổi cổng)
```

Đăng nhập bằng thẻ tài khoản demo (không cần mật khẩu): Tổng quản Nguyễn Văn Tuấn · Quản lý Lê Minh · Nhân viên giá Phạm Ngọc Lan (Lưu trú) · Sale Trần Thu Hà · Quản trị Đỗ Minh Quân · "Tài khoản khác": Đức (Nhân viên giá Xe–Visa)…
Dữ liệu lưu ở localStorage; menu người dùng › "Khôi phục dữ liệu mẫu" để làm lại từ đầu.

| Lệnh                   | Việc                                                                              |
| ---------------------- | --------------------------------------------------------------------------------- |
| `npm run typecheck`    | Kiểm kiểu TypeScript                                                              |
| `npm run lint`         | ESLint (0 cảnh báo)                                                               |
| `npm test`             | Vitest — logic tính báo giá, bảng giá, quyền, luồng demo end-to-end ở mức service |
| `npm run format:check` | Prettier                                                                          |
| `npm run build`        | Build production                                                                  |

## Kịch bản demo (success signal)

1. **Lan** › Việc của tôi › "Tạo bảng giá" Furama FUR-2026-07 mùa Thu–Đông 2026 › "Sao chép từ mùa…" Thu–Đông 2025 +12% › Gửi duyệt.
2. **Lê Minh** › Duyệt giá › Furama › Duyệt (16 ô vào Kho giá).
3. **Thu Hà** › Kho giá (thấy Furama) › Báo giá › BG-2026-0142 Formosa Travel 20+1 FOC › Ghi nhận đã gửi › Xác nhận › Xem bản in EN/中文.
4. **anh Tuấn** › Việc của tôi: doanh thu & lãi gộp tháng đã gồm BG-2026-0142.

## Cấu trúc

```
src/
  app/            providers, router, guards, khung app (sidebar, topbar, ⌘K, phím tắt)
  components/ui   primitive shadcn (đã chỉnh theo token)
  components/common  PageHeader, StatusBadge/Stamp, MoneyText, KpiCard, DataTable, FilterBar, EditSheet, DatePicker…
  features/<x>/   pages · components · hooks · services (types / service / mock / api) · utils (+ test)
                  dashboard, suppliers, surveys, price-sheets, approvals, rates, quotes, rules, reports, settings, admin, auth, notifications
  mocks/          seed dữ liệu mẫu + kho dùng chung (localStorage, đồng bộ mọi màn)
  lib/            permissions (can), format vi-VN, xlsx, places…
  styles/         tokens.css (nguồn màu duy nhất, sáng/tối) · theme.css · base.css · components/*.css
```

Gắn API thật: đặt `VITE_USE_MOCK=false` và hiện thực các file `features/*/services/*.api.ts` — màn hình không phải sửa.

## Tài liệu

- Quyết định kỹ thuật: `DECISIONS.md`
- SPEC: `../_bmad-output/specs/spec-erp-bao-gia-tour/`
- UX (DESIGN.md, EXPERIENCE.md, ảnh màn Stitch, gallery): `../_bmad-output/planning-artifacts/ux-designs/ux-erp-bao-gia-tour-2026-10-05/`
- Ảnh chụp app thật theo feature: `docs/screens/`
