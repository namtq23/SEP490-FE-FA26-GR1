# BBK Travel — Báo giá Tour (web)

Hệ thống nội bộ số hoá giá nhà cung cấp (khách sạn, xe, nhà hàng, vé tham quan, visa) và hỗ trợ Sale làm báo giá tour B2B theo ngày.
Chạy được ở hai chế độ: **API thật** (gọi backend `SEP490-BE-FA26-GR1`) hoặc **mock** (dữ liệu mẫu trong localStorage, không cần backend).

Stack: React 19 · TypeScript · Vite · Tailwind CSS 4 + shadcn/ui (Radix) · TanStack Query/Table · React Hook Form + zod · react-router 7.

## Chạy

### Với API thật (mặc định khi làm việc nhóm)

1. Bật backend (repo `SEP490-BE-FA26-GR1`): `docker compose up -d` → API ở http://localhost:3000 (Swagger `/docs`).
2. Tạo `.env` cho web:

   ```bash
   cp .env.example .env
   ```

   rồi sửa:

   ```
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=/api/v1        # đi qua proxy Vite → http://localhost:3000, khỏi CORS
   ```

3. Chạy web:

   ```bash
   npm install
   npm run dev          # http://localhost:5174 (đặt PORT=… để đổi cổng)
   ```

Đăng nhập bằng mã nhân viên/email và mật khẩu, hoặc bấm thẻ **Tài khoản demo nhanh** (tự đăng nhập vào tài khoản dev cùng vai trò, mật khẩu chung `Dev@123456`, seed ở `db/seed/` của BE):

| Thẻ demo              | Tài khoản BE                       | Vai trò                                             |
| --------------------- | ---------------------------------- | --------------------------------------------------- |
| Tổng quản             | `TQ-01`                            | Tổng quản                                           |
| Quản lý (Lưu trú)     | `QL-LT`                            | Quản lý bộ phận Lưu trú                             |
| Nhân viên giá Lưu trú | `NV-LT`                            | Nhân viên giá Lưu trú                               |
| Sale                  | `SALE-01`                          | Sale                                                |
| Quản trị              | `QT-ADMIN`                         | Quản trị                                            |
| "Tài khoản khác"      | `QL-XV`, `NV-XV`, `QL-NH`, `NV-NH` | Quản lý / nhân viên giá Xe–Visa, Nhà hàng–Cảnh điểm |

Lưu ý: frontend đi trước backend — vài màn gọi endpoint BE chưa có (vd `/me/work` ở "Việc của tôi", `/notifications`) sẽ báo lỗi 404 cho tới khi BE bổ sung.

### Chỉ mock (không cần backend)

Để `VITE_USE_MOCK=true` (hoặc không có `.env`). Thẻ demo đăng nhập không cần mật khẩu; dữ liệu lưu ở localStorage, menu người dùng › "Khôi phục dữ liệu mẫu" để làm lại từ đầu.

Muốn bật API thật cho riêng vài feature trong lúc vẫn mock phần còn lại: `VITE_REAL_API_FEATURES=catalog,suppliers,rules`. Hiện chỉ các service dùng `isMock('<feature>')` (`catalog`, `suppliers`, `rules`) đọc biến này; các service khác theo `VITE_USE_MOCK`.

### Biến môi trường

| Biến                                                          | Ý nghĩa                                                                                                  |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `VITE_USE_MOCK`                                               | `false` = gọi API thật; khác `false` = mock                                                              |
| `VITE_API_BASE_URL`                                           | Gốc API. BE gắn mọi route dưới `/api/v1`; dùng `/api/v1` (qua proxy) hoặc `http://localhost:3000/api/v1` |
| `VITE_REAL_API_FEATURES`                                      | Feature dùng API thật dù đang mock toàn cục (xem trên)                                                   |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | Tải file scan hợp đồng lên Cloudinary (unsigned preset)                                                  |
| `VITE_API_PROXY_TARGET`                                       | (khi chạy `npm run dev`) đích proxy `/api`, mặc định `http://localhost:3000`                             |

## Lệnh

| Lệnh                    | Việc                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`           | Dev server (Vite) ở cổng 5174                                                      |
| `npm run typecheck`     | Kiểm kiểu TypeScript                                                               |
| `npm run lint`          | ESLint (0 cảnh báo)                                                                |
| `npm test`              | Vitest — logic tính báo giá, bảng giá, quyền, mapper API, luồng demo ở mức service |
| `npm run test:coverage` | Vitest kèm báo cáo coverage (v8); xem `coverage/index.html` sau khi chạy           |
| `npm run format:check`  | Prettier                                                                           |
| `npm run build`         | Build production                                                                   |

## Kịch bản demo (chế độ mock)

Dữ liệu mẫu dưới đây chỉ có ở chế độ mock:

1. **Lan** › Việc của tôi › "Tạo bảng giá" Furama FUR-2026-07 mùa Thu–Đông 2026 › "Sao chép từ mùa…" Thu–Đông 2025 +12% › Gửi duyệt.
2. **Lê Minh** › Duyệt giá › Furama › Duyệt (16 ô vào Kho giá).
3. **Thu Hà** › Kho giá (thấy Furama) › Báo giá › BG-2026-0142 Formosa Travel 20+1 FOC › Ghi nhận đã gửi › Xác nhận › Xem bản in EN/中文.
4. **anh Tuấn** › Việc của tôi: doanh thu & lãi gộp tháng đã gồm BG-2026-0142.

## Cấu trúc & luồng dữ liệu

```
src/
  main.tsx        → app/App.tsx (AppProviders + RouterProvider)
  app/            providers (theme, TanStack Query, auth, toast), router (routes + guard theo quyền), khung app (sidebar, topbar, ⌘K, phím tắt)
  components/ui   primitive shadcn (đã chỉnh theo token)
  components/common  PageHeader, StatusBadge/Stamp, MoneyText, KpiCard, DataTable, FilterBar, EditSheet, DatePicker…
  features/<x>/   pages · components · hooks · services · utils (+ test)
                  dashboard, suppliers, surveys, price-sheets, approvals, rates, quotes, rules, reports, settings, admin, auth, notifications
  mocks/          seed dữ liệu mẫu + kho dùng chung (localStorage, đồng bộ mọi màn)
  lib/            config (USE_MOCK, isMock), http-client, permissions (can), format vi-VN, xlsx, places…
  styles/         tokens.css (nguồn màu duy nhất, sáng/tối) · theme.css · base.css · components/*.css
```

Một màn gọi dữ liệu theo chuỗi: **page → hook (`useQuery`/mutation) → `x.service.ts` → `x.api.ts` hoặc `x.mock.ts`**.

- `x.service.ts` chọn nguồn: `USE_MOCK ? xMock : xApi` (hoặc `isMock('x') ? …`). Màn hình không biết đang mock hay API thật.
- `x.api.ts` gọi `lib/http-client.ts` (gắn `Authorization: Bearer`, đổi lỗi BE thành `HttpError` tiếng Việt, 401 → hết phiên); `x.mapper.ts` đổi dữ liệu BE ↔ kiểu của FE.
- Quyền: một nguồn duy nhất ở `lib/permissions.ts`, dùng chung cho menu, route (`RequirePermission`), nút và phím tắt.

Thêm/đổi service: giữ đủ bộ `x.types.ts` · `x.mock.ts` · `x.api.ts` · `x.service.ts`.

## Tài liệu

- Quyết định kỹ thuật: `DECISIONS.md`
- Không nằm trong git (giữ ở máy từng người): `docs/` (BUILD-BRIEF, INTEGRATION-TODO, ảnh chụp màn `docs/screens/`) và thư mục `../_bmad-output/` (SPEC `specs/spec-bao-gia-tour/`, UX `planning-artifacts/ux-designs/ux-bao-gia-tour-2026-10-05/`).
