# Việc tích hợp (làm sau khi 4 agent feature xong)

## Từ quotes (Amelia · S17–S20)

1. `src/lib/utils.ts` `cn()`: `extendTailwindMerge` khai báo nhóm font-size cho display/title/section/figure/figure-lg/body/body-strong/table/table-dense/label/caption/mono — hiện tailwind-merge coi `text-caption`… là màu và bỏ mất cỡ chữ khi đi cùng `text-ink-3` (ảnh hưởng toàn app). Sau đó bỏ `features/quotes/utils/cx.ts`.
2. `MoneyText`: thêm prop `unitClassName` (thẻ giá nền teal đang ghi đè bằng `[&>span]`).
3. `SheetContent`: thêm biến thể size `drawer` (720px) thay cho `sm:max-w-[var(--size-drawer)]`.
4. `quotes/utils/hotel-options.ts` + `quote-checks.ts`: đêm chưa có KS nào → cảnh báo/chặn (hiện vẫn tính "đủ mọi đêm").
5. `ShortcutsDialog`: thêm nhóm "Báo giá" (`n`, `[` `]`, Ctrl/⌘+S); gom quyết định quotes vào `DECISIONS.md`.
6. Thay `quotes/components/drawer` bằng `rates` RatePicker nếu API khớp.

## Từ price-sheets/approvals/rates

1. (trùng #1 ở trên) `cn()` mất cỡ chữ — SaveIndicator, Label/Button có màu chữ đều bị.
2. `src/lib/format.ts` `formatDate` với ISO có giờ lấy ngày UTC → 0–7h giờ VN lệch 1 ngày; sửa theo giờ địa phương.
3. `DataTable`: cho điều khiển selection từ ngoài (controlled) để tô nền dòng đã chọn.
4. Cân nhắc gom về `components/common`: PriceMatrix, DiffDialog, DateField (Popover + Calendar vi), DisabledReason, ActivityLog, PanelFrame.
5. Vite `cacheDir` dùng chung giữa nhiều dev server làm hỏng bundle ("Invalid hook call") — chỉ ảnh hưởng khi chạy song song; ghi chú README.
6. Dưới 1280px: PDF panel / panel trả về chưa thành Sheet.

## Từ rules/reports/settings/admin

1. (trùng) `cn()` + token `drawer`: `sm:max-w-drawer` không thắng `sm:max-w-sm` → mọi Sheet 720px đang chỉ 384px (PriceDrawer, VersionHistory…). Sửa trong tailwind-merge config + SheetContent size variant.
2. `auth.mock.loginAs` ghi `lastLoginAt = now()`.
3. Bộ chọn mùa/phân khúc ở bảng giá, báo giá, kho giá ẩn mục `disabled`.
4. `status-map`: thêm thực thể mùa/phân khúc (Đang dùng/Đã tắt).
5. Gom kit `settings/components/kit` (EditSheet, FormRow, RowMenu, ConfirmDialog, zod-fields) + `reports/components/charts` (SVG) lên `components/common` — hợp nhất với SheetForm/FormField của suppliers và quotes.
6. Đã sửa ngoài phạm vi: `quotes/utils/rule-matching.ts` (điều kiện khu vực/số đêm/sự kiện) + `pricing.ts` (nights) — kiểm lại test quotes.
7. Route nhật ký là `/admin/audit-log`.

## Từ dashboard/suppliers/surveys

1. `KpiCard`: thêm đơn vị/hàm định dạng, `better: 'down'`, giá trị null → bỏ `dashboard` MetricCard.
2. `STATUS_MAP`: thêm đối tượng dịch vụ (Đang dùng/Đã ngưng).
3. Gom về common: FormField + field-a11y + SheetForm (hỏi khi còn thay đổi) + use-reset-on-open (suppliers/components/form; quotes có FormField tương tự); DestinationArt + lastPlaceIn (quotes, đang import chéo); formatStampDate (trùng #2 nhóm bảng giá — sửa formatDate theo giờ máy).
4. `ShortcutsDialog`: nhóm Khảo sát (1–5, ↑/↓, Ctrl+S).
5. Breadcrumb route khảo sát: hiện tên NCC thay "Hồ sơ NCC".
6. `PageHeader`: tuỳ chọn đặt con dấu cạnh tiêu đề (S09).
7. DatePicker dùng chung dd/MM/yyyy (gom DateField của nhóm bảng giá) thay input `date` gốc ở suppliers/quotes.
8. Chưa có: mã phiếu khảo sát, ngưng hoạt động NCC, chuông thông báo HĐ sắp hết hạn, bộ chọn tháng cụ thể cho Tổng quản.

## Kiểm tra cuối

- typecheck · lint · test · build sạch toàn repo.
- Đi trọn success signal trên trình duyệt: Lan nhập Furama Thu–Đông 2026 → gửi → Lê Minh duyệt → Thu Hà tạo báo giá 5N4Đ Formosa 20+1, 2 phương án KS, đủ 5 loại dịch vụ → gửi → xác nhận → anh Tuấn thấy KPI đổi; mọi vai trò không gặp 403 từ menu; sáng/tối.
