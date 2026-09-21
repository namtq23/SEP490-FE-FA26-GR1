# Cấu trúc dự án

Tổ chức **theo feature module** (không gom theo loại file). Mỗi module = một mảnh nghiệp vụ, một chủ sở hữu → dễ chia việc và merge.

```
src/
├─ app/
│  ├─ App.tsx              # gắn Providers + Router
│  ├─ router.tsx           # khai báo toàn bộ route (lazy-load theo page)
│  └─ providers.tsx        # gom context/provider dùng chung (auth, theme…)
│
├─ components/             # PRIMITIVES dùng chung cho mọi feature
│  ├─ Button/
│  │  ├─ Button.tsx
│  │  ├─ Button.module.css
│  │  └─ index.ts
│  ├─ Modal/               # nền tảng cho mọi popup (xem modules.md)
│  ├─ DataTable/
│  ├─ Field/               # input + label + error
│  ├─ Badge/  Card/  Pagination/  Toast/  …
│  └─ index.ts             # barrel: export * from './Button' ...
│
├─ layouts/
│  └─ AppLayout/           # sidebar theo role + header + <Outlet/>
│     ├─ AppLayout.tsx
│     ├─ AppLayout.module.css
│     └─ index.ts
│
├─ features/               # ★ MỖI MODULE MỘT THƯ MỤC
│  ├─ auth/
│  ├─ catalog/             # danh mục nền: mùa, hạng sao, phân khúc quốc tịch
│  ├─ partners/            # đối tác
│  ├─ accommodation/       # khách sạn, hạng phòng, bảng giá đa chiều
│  ├─ approval/            # duyệt giá
│  ├─ quotation/           # tra cứu, so sánh, tạo báo giá, ghép tour
│  └─ <module>/
│     ├─ pages/            # MÀN HÌNH (mục tiêu của route)
│     │  ├─ HotelListPage/
│     │  │  ├─ HotelListPage.tsx
│     │  │  ├─ HotelListPage.module.css
│     │  │  └─ index.ts
│     │  └─ HotelDetailPage/
│     ├─ components/       # component riêng của module (mỗi cái 1 folder + .module.css)
│     │  └─ PriceMatrix/
│     │     ├─ PriceMatrix.tsx
│     │     ├─ PriceMatrix.module.css
│     │     └─ index.ts
│     ├─ hooks/            # useHotels, useHotel...
│     ├─ services/         # types + mock + api + service (SEAM đổi API)
│     │  ├─ hotel.types.ts
│     │  ├─ hotel.mock.ts
│     │  ├─ hotel.api.ts
│     │  └─ hotel.service.ts
│     ├─ mocks/            # dữ liệu giả (fixtures) tách khỏi logic
│     │  └─ hotels.fixture.ts
│     └─ index.ts
│
├─ services/
│  ├─ config.ts            # USE_MOCK, API_BASE_URL
│  └─ httpClient.ts        # bọc fetch (chỉ dùng khi gắn API thật)
│
├─ styles/
│  ├─ reset.css
│  ├─ tokens.css           # design tokens (biến CSS) — nguồn chân lý về màu/spacing
│  └─ global.css           # import reset + tokens + vài rule toàn cục tối thiểu
│
├─ types/
│  └─ common.ts            # Id, Paginated<T>, ApiResult<T>, enum dùng chung
│
├─ utils/                  # format tiền tệ, ngày, số...
└─ main.tsx
```

## Quy tắc đặt tên

- **Thư mục component**: PascalCase trùng tên component (`PriceMatrix/`).
- **File component**: `PriceMatrix.tsx` + `PriceMatrix.module.css` + `index.ts` (barrel).
- **Page** = component cấp màn hình, hậu tố `Page` (`HotelListPage`).
- **Service files**: `<domain>.types.ts | .mock.ts | .api.ts | .service.ts`.
- **Hook**: `useHotels.ts`, luôn bắt đầu bằng `use`.
- Import qua alias `@/` (không `../../../`).

## Path alias `@/` → `src/`

`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
```

`tsconfig.json` (thêm vào `compilerOptions`):
```json
{
  "baseUrl": ".",
  "paths": { "@/*": ["src/*"] }
}
```

## Gotcha khi cấu hình (đã gặp thực tế)

- `vite.config.ts` dùng `fileURLToPath` → **cần `@types/node`** trong devDependencies, và `tsconfig` có `"types": ["node", "vite/client"]`, nếu không `tsc` báo lỗi.
- Tạo `src/vite-env.d.ts` khai báo `import.meta.env` (VITE_USE_MOCK, VITE_API_BASE_URL) để có type, tránh `any`.
- `build` = `tsc && vite build`: type sai là **build fail** (cố ý — chặn lỗi sớm). Chạy `npm run typecheck` khi phát triển.
- Bộ config đã ghim version & verify nằm ở `templates/base-config.md`.

## Vì sao cấu trúc này dễ thay API sau

- UI chỉ biết `hooks` → `hooks` chỉ biết `service` → `service` chọn `mock` hoặc `api`.
- Khi backend xong: đặt `USE_MOCK=false` và điền `*.api.ts`. **Không đụng** vào `pages/`, `components/`, `hooks/`.
- Mỗi feature độc lập → xoá/thay một module không ảnh hưởng module khác.
