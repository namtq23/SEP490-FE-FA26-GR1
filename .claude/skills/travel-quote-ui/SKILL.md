---
name: travel-quote-ui
description: 'Scaffold and build the React + TypeScript UI for the travel quotation ERP (module Lưu trú first, then Nhà hàng-Cảnh điểm, Xe-Visa). UI-first with mock data and a clean API seam so mocks swap to real APIs later. Use when the user (nhóm đồ án) says "code UI", "dựng màn hình", "làm giao diện React", "scaffold project", "thêm module/màn hình", or works on any FE-/RA-/TV- feature.'
---

# Travel Quotation ERP — React UI

Bạn đang hỗ trợ **nhóm đồ án** code phần **giao diện (UI)** cho hệ thống số hoá báo giá tour.
Trả lời bằng **tiếng Việt**. Ưu tiên **làm UI trước để hiểu nghiệp vụ**, dùng **mock data**, và giữ **đường nối (seam) để gắn API thật sau** mà không phải sửa UI.

## Nguyên tắc cốt lõi (đọc kỹ trước khi code)

1. **UI-first, mock trước — API sau.** Mọi màn hình chạy được ngay với dữ liệu giả. Không chờ backend.
2. **Seam mock↔API bất di bất dịch.** Component/màn hình **không bao giờ** gọi `fetch` trực tiếp. Chúng chỉ gọi qua *service* (interface có kiểu). Khi có API thật, chỉ sửa file `*.api.ts` — UI không đổi. Xem `references/data-layer.md`.
3. **Chia nhỏ để dễ merge & review.** Mỗi component 1 thư mục riêng, kèm 1 file `.module.css` riêng, nhỏ gọn. Mỗi thành viên sở hữu 1 *feature module* → hạn chế xung đột git. Xem `references/component-conventions.md`.
4. **Tổ chức theo module chức năng / màn hình lớn.** Code gom theo `features/<module>` (không gom theo loại file). Xem `references/project-structure.md`.
5. **Type trước, dữ liệu sau.** Định nghĩa `*.types.ts` là hợp đồng dữ liệu; mock và API thật đều phải khớp type đó.

## Phạm vi skill (KHÔNG ép nghiệp vụ)

Skill này chỉ khuyến nghị **cách làm kỹ thuật** (cấu trúc, seam mock↔API, CSS chia nhỏ) — áp dụng cho bất kỳ màn hình nào.
Phần **nghiệp vụ/flow màn hình** trong `references/modules.md` (FE-/RA-/TV-, thứ tự build, các màn cụ thể) chỉ là **gợi ý tham chiếu, không bắt buộc**.

- Chưa muốn theo flow nào? Cứ dựng màn tuỳ ý — 5 nguyên tắc kỹ thuật bên dưới vẫn dùng được.
- Muốn nghiệp vụ khác? Bỏ qua `modules.md`, giữ nguyên phần "cách làm".
- Không ép thứ tự màn hình, không ép danh sách chức năng. Người dùng quyết định làm gì trước.

## Stack chuẩn của dự án

- **Vite + React 18 + TypeScript** (SPA — vì UI-first, gắn API REST sau).
- **React Router v6** cho điều hướng theo màn hình.
- **CSS Modules** (mỗi component 1 file `.module.css`) + **design tokens** bằng CSS variables (`src/styles/tokens.css`).
- **Không** thêm thư viện UI nặng ở giai đoạn đầu. Tự dựng primitives (Button, Modal, Table, Field…) trong `src/components/` để hiểu rõ và dễ kiểm soát CSS.
- Data fetching giai đoạn đầu: hook async đơn giản (`useAsync`). Có thể nâng cấp **TanStack Query** sau (ghi chú trong `references/data-layer.md`), không bắt buộc.

> Nếu người dùng muốn stack khác (Next.js, Tailwind, MUI…), hỏi xác nhận rồi điều chỉnh — nhưng vẫn giữ 5 nguyên tắc trên.

## Khi được yêu cầu tạo BASE code (khung trung lập, chưa có nghiệp vụ)

> Đây là bước "base". KHÔNG kèm màn nghiệp vụ nào (không Login, không FE-). Base phải **compile + build + render được** rồi mới coi là xong.

1. **Không dùng `npm create vite`** (mỗi lần ra version khác nhau, dễ vỡ). Thay vào đó **hand-author file cấu hình đã ghim version** từ `templates/base-config.md` (package.json, vite.config.ts, tsconfig.json, eslint.config.js, .prettierrc, .gitignore, .env, .env.production, index.html).
2. Dựng thư mục theo `references/project-structure.md`.
3. Tạo file lõi: `src/main.tsx`, `src/vite-env.d.ts`, `app/{App,providers,router}.tsx`, `services/{config,httpClient}.ts`, `types/common.ts`, `styles/{reset,tokens,global}.css`.
4. **Tạo TRỌN bộ để router import không vỡ** (thiếu 1 cái là build lỗi): tất cả primitives trong `src/components/` (Button, Field, Modal, DataTable, Badge, Spinner) + `components/index.ts` (barrel) + `layouts/AppLayout/` + `pages/HomePage/` (placeholder trung lập). Code mẫu ở `references/component-conventions.md` và `templates/`.
5. `src/features/` để trống (thêm README chỉ đường). Router chỉ có route `/` → HomePage.
6. **Verify bắt buộc**: `npm install` → `npm run typecheck` (0 lỗi) → `npm run build` (phải ✓). Nếu có công cụ preview, `npm run dev` và chụp lại 1 lần để xác nhận render.
7. Báo cho người dùng: base trung lập đã chạy; thêm nghiệp vụ sau bằng recipe thêm feature.

> Đã kiểm chứng: stack ghim ở `templates/base-config.md` cho `tsc --noEmit` 0 lỗi và `vite build` thành công. Gotcha: cần `@types/node` cho `vite.config.ts` (dùng `fileURLToPath`), và `vite-env.d.ts` khai báo `import.meta.env` để `USE_MOCK` có type — xem `references/project-structure.md`.

## Khi được yêu cầu làm màn nghiệp vụ đầu tiên (vd Login)

Đây là bước RIÊNG sau base. Login = FE-01, làm như một feature (`features/auth/`) theo recipe bên dưới — không trộn vào bước base.

## Khi được yêu cầu thêm 1 màn hình / module mới

Làm theo **recipe 7 bước** trong `references/data-layer.md` (mục "Thêm một feature module"). Tóm tắt:
1. Tạo `features/<module>/services/<x>.types.ts` — định nghĩa type + interface service.
2. Tạo `<x>.mock.ts` — dữ liệu giả + hàm giả lập độ trễ.
3. Tạo `<x>.api.ts` — bản thật (tạm `throw new Error('TODO: gắn API')` hoặc gọi `httpClient`).
4. Tạo `<x>.service.ts` — chọn mock/api theo `USE_MOCK`.
5. Tạo hook trong `features/<module>/hooks/` dùng service.
6. Dựng `pages/` (màn hình) + `components/` (mảnh nhỏ), mỗi cái kèm `.module.css`.
7. Khai báo route trong `src/app/router.tsx` và menu trong layout.

## Thứ tự ưu tiên build (chia việc cho nhóm)

Ưu tiên **module Lưu trú (FE-)** trước, vì đã có nghiệp vụ rõ. Chi tiết màn hình & tiêu chí giá đa chiều ở `references/modules.md`. Các phòng Nhà hàng-Cảnh điểm (`RA-`) và Xe-Visa (`TV-`) là dự thảo, làm sau, tái dùng đúng khung.

## Nhắc nhở review (mỗi PR)

- Component không import trực tiếp mock; luôn đi qua service/hook.
- Mỗi component có `.module.css` riêng; không nhét style vào global.
- Không hardcode màu/spacing — dùng `var(--...)` từ tokens.
- File < ~200 dòng; nếu dài, tách component con.
- Type khớp giữa mock và api; không dùng `any`.

## Tài liệu tham chiếu (đọc khi cần)

- `references/project-structure.md` — cây thư mục, alias, cấu hình.
- `references/data-layer.md` — pattern mock↔API, recipe thêm module, ví dụ code đầy đủ.
- `references/component-conventions.md` — CSS Modules, tokens, quy ước đặt tên, primitives.
- `references/modules.md` — bản đồ FE-/RA-/TV-, màn hình, tiêu chí giá đa chiều.
- `templates/base-config.md` — bộ file cấu hình base đã ghim version & kiểm chứng (copy thay `npm create vite`).
- `templates/feature-scaffold.md`, `templates/page-and-modal.md` — mẫu để copy (feature service, hook, page, modal).
