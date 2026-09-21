# Quy ước Component & CSS (chia nhỏ, dễ merge/review)

## Nguyên tắc CSS

1. **Mỗi component 1 file `.module.css` co-located.** Không có stylesheet toàn cục khổng lồ.
2. **CSS Modules** → class tự động scope, không đụng tên nhau giữa các dev.
3. **Không hardcode** màu/khoảng cách/bo góc. Luôn dùng biến từ `tokens.css`.
4. **`global.css` tối thiểu**: chỉ reset, biến tokens, typography nền, và vài helper. Mọi thứ khác thuộc về module.
5. File CSS dài quá (~150 dòng) → tách component con.

## `src/styles/tokens.css` — nguồn chân lý

```css
:root {
  /* màu thương hiệu */
  --color-primary: #0f6e6b;
  --color-primary-weak: #dcebe9;
  --color-accent: #b87a22;
  --color-danger: #b4472e;
  --color-success: #2e7d5b;

  /* nền & chữ */
  --color-bg: #f7f4ef;
  --color-surface: #ffffff;
  --color-surface-2: #f0ebe2;
  --color-ink: #21303a;
  --color-ink-soft: #54626b;
  --color-muted: #8a9299;
  --color-line: #e3dbcd;

  /* spacing (thang 4px) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-5: 24px; --space-6: 32px; --space-8: 48px;

  /* bo góc, đổ bóng, chữ */
  --radius-sm: 8px; --radius-md: 12px; --radius-lg: 16px;
  --shadow-md: 0 1px 2px rgba(33,48,58,.05), 0 8px 22px rgba(33,48,58,.06);
  --font-sans: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
  --text-sm: 13px; --text-md: 14px; --text-lg: 16px; --text-xl: 20px;
}

/* (tuỳ chọn) dark mode: đổi biến trong media query, component không cần sửa */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-bg: #131a1e; --color-surface: #1b252b; --color-surface-2: #212e34;
    --color-ink: #ece9e1; --color-ink-soft: #b0b9be; --color-muted: #7c868c;
    --color-line: #2c3941; --color-primary: #52c2b7; --color-primary-weak: #143430;
  }
}
```

> Font "Be Vietnam Pro" hỗ trợ tiếng Việt tốt. Nạp qua `<link>` Google Fonts trong `index.html`.

## Mẫu một component chuẩn

`src/components/Button/Button.tsx`:
```tsx
import styles from './Button.module.css';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return <button className={`${styles.btn} ${styles[variant]} ${className ?? ''}`} {...props} />;
}
```

`src/components/Button/Button.module.css`:
```css
.btn {
  display: inline-flex; align-items: center; gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm); border: 1px solid transparent;
  font: 600 var(--text-md) var(--font-sans); cursor: pointer;
}
.primary { background: var(--color-primary); color: #fff; }
.ghost   { background: transparent; border-color: var(--color-line); color: var(--color-ink); }
.danger  { background: var(--color-danger); color: #fff; }
.btn:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
```

`src/components/Button/index.ts`:
```ts
export { Button } from './Button';
```

## Primitives nên dựng sẵn (dùng lại khắp nơi)

| Component | Vai trò |
|---|---|
| `Button` | nút hành động (variant primary/ghost/danger) |
| `Field` | label + input/select + thông báo lỗi |
| `Modal` | nền cho MỌI popup (xem `modules.md`) |
| `DataTable` | bảng danh sách + phân trang + trạng thái rỗng/loading |
| `Badge` | trạng thái (chờ duyệt / đã duyệt / bị trả) |
| `Card` | khối bề mặt |
| `Toast` | thông báo ngắn |
| `EmptyState` / `Spinner` | trạng thái rỗng / đang tải |

## Modal & Popup — một nền, nhiều nội dung

Các màn có rất nhiều popup (xem `modules.md`). Dựng **một** `Modal` primitive, rồi mỗi popup là 1 component nhỏ đặt trong `features/<module>/components/` (ví dụ `HotelFormModal`, `ApprovePriceModal`). Không nhồi nhiều popup vào một file.

## Quy ước code giúp review nhẹ

- **1 component / 1 file**; export có tên (named export), không default lung tung.
- File < ~200 dòng; tách sớm.
- Props có `interface` rõ ràng; **không dùng `any`**.
- Không logic gọi dữ liệu trong component — đẩy vào `hooks/`.
- Dùng barrel `index.ts` để import gọn: `import { Button, Modal } from '@/components'`.
- Tên class CSS theo vai trò (`.row`, `.headerCell`), không theo hình thức (`.redBox`).
- Format bằng Prettier + ESLint (thêm ở bước scaffold) để diff sạch.
