# DECISIONS — bbk-travel-web (nền tảng)

Ghi lại các quyết định dev agent (Amelia) đưa ra khi người dùng vắng mặt, 06/10/2026.
Nguồn hợp đồng: `_bmad-output/specs/spec-bao-gia-tour/*`, `ux-bao-gia-tour-2026-10-05/DESIGN.md` + `EXPERIENCE.md`.

## Stack & cấu hình
- React 19 (theo yêu cầu giao việc; `stack-conventions.md` ghi 18). React Router 7 dạng data router (`createBrowserRouter`), không dùng framework mode.
- Ghim phiên bản ổn định thay vì bản mới nhất: Vite 7 (không phải 8), TypeScript 5.9 (typescript-eslint chưa hỗ trợ TS 7), TanStack Table 8 (v9 đổi API), Vitest 4, ESLint 9 flat config. Tailwind 4, shadcn CLI 4 kiểu new-york, zod 4, lucide-react 1.x.
- Dev server: mặc định cổng 5174 (`vite.config.ts`), biến `PORT` ghi đè được. Trong `.claude/launch.json` mục `bbk-travel-web` có `autoPort: true`, vì máy này đang có một Vite server khác (OnAir/source-web) và Docker chiếm cổng 5174.
- Bỏ `next-themes`: React 19 cảnh báo thẻ `<script>` mà nó chèn vào. Thay bằng `ThemeProvider` tự viết, gắn lớp `.light`/`.dark` trên `<html>`. `index.html` có script inline gắn lớp trước khi vẽ để không nháy; khi chưa có lớp, `tokens.css` theo `prefers-color-scheme`.
- Gỡ bảng màu mặc định của Tailwind (`--color-*: initial`), nên không lớp nào dùng được màu ngoài DESIGN.md. Có thêm hai vai trò suy từ bảng màu sẵn có:
  - `--scrim` cho lớp phủ dialog/sheet: ink ở theme sáng, paper-dark ở theme tối.
  - `--c-print-paper` (trắng) cho tờ in A4.
  - `public/favicon.svg` là ảnh tĩnh, có chứa mã hex của thương hiệu.
- Bo góc: `rounded-xs`/`rounded-sm` = 2px · `rounded-md` = 4px · `rounded-lg`/`xl`/`2xl` = 6px.
- `components.css` là file chỉ mục; mỗi pattern nằm ở `styles/components/*.css` để giữ mỗi file ≤ 200 dòng.
- Bundle tách các chunk riêng: react / radix / tanstack / icons / vendor / mock-seed.

## Điều hướng & quyền
- Nhóm sidebar đặt tên: **Công việc · Dữ liệu giá · Bán hàng · Hệ thống** (DESIGN có quy định nhãn nhóm nhưng không đặt tên). Duyệt giá là một mục riêng, theo EXPERIENCE.
- Khu vực quyền khớp từng dòng của `roles-permissions.md` và được ánh xạ sang các quyền thao tác (`suppliers.edit`, `approvals.approve`…). Một số sắc thái được giữ trong `can()`:
  - Khảo sát: mức E của Quản lý chỉ cho nhận xét; Nhân viên giá được lập phiếu.
  - Báo giá: mức E chỉ sửa được báo giá của mình; mức R xem được tất cả.
  - Quản trị: chỉ còn mức F (Quản trị) hoặc none; Tổng quản không còn vào được khu vực này (trước đó mức R chỉ cho xem Nhật ký).
  - Giới hạn theo bộ phận chỉ áp khi có `serviceType` và mức là E hoặc A.
- Mock không tự kiểm quyền; quyền được áp ở UI và route. API thật phải tự kiểm.
- Trang đích: Quản trị → `/admin/users`; các vai trò khác → `/`. Nếu ma trận làm ẩn trang đó thì về mục đầu tiên còn xem được, không bao giờ rơi vào 403.
- Đổi quyền có hiệu lực ngay, vì phiên được nạp lại khi ma trận đổi. Spec chỉ yêu cầu từ lần tải trang kế tiếp; áp ngay là chặt hơn.
- Thêm các route cần cho luồng: `/price-sheets/new`, `/quotes/new`, `/suppliers/:id/surveys/:surveyId`, `/rules/exceptions|markup|shared`, `/settings/*`, `/admin/*`, `/403`. Bản in `/quotes/:id/print` nằm ngoài khung app.

## Bộ tính báo giá (`features/quotes/utils`)
- FOC "15+1" = ⌊SL / 16⌋ × 1. `cost_unit_usd` làm tròn cent và tính lại từ snapshot (NET + tiền tệ) khi đổi tỷ giá.
- **Giá bán mặc định** = (giá vốn/đv **cộng điều chỉnh quy tắc đang bật**) × (1 + markup). Spec ghi `cost_unit × (1+markup)`. Cộng thêm điều chỉnh để phụ thu cuối tuần không lặng lẽ biến giá mặc định thành "Bán < vốn". Giá Sale đã sửa tay giữ nguyên.
- Dòng điều chỉnh tính cộng dồn trên giá gốc (không nhân chồng) và nằm trong `total_cost`.
- Ngoại lệ NCC thắng quy tắc chung **cùng loại**. Với markup và FOC, thứ tự ưu tiên là ngoại lệ > dùng chung > chung.
- Quy tắc dùng chung đã duyệt (trừ sàn lãi gộp) áp như quy tắc toàn công ty. Sàn lãi gộp lấy từ quy tắc `margin_floor` đã duyệt và còn hiệu lực ở ngày khởi hành.
- Điều kiện quy tắc:
  - Cỡ đoàn = pax + FOC đoàn.
  - Số ngày đặt trước = ngày dùng − ngày tạo báo giá.
  - Ngày trong tuần của khách sạn tính theo đêm bắt đầu ngày đó.
  - Hiệu lực quy tắc xét theo ngày dùng.
- Phương án khách sạn: dòng khách sạn không gán phương án được coi là A. Đêm chưa có KS cho B/C thì dùng "giống A". Phương án hợp lệ khi đủ mọi đêm và có ít nhất 1 KS riêng.
- Chặn gửi khi: pax ≤ 0, giá bán/pax < giá vốn/pax, hoặc dưới 2 phương án hợp lệ.
- Cảnh báo khi:
  - Lãi gộp dưới sàn, kèm "cần +x US$/pax" (làm tròn lên cent).
  - Giá hoặc HĐ hết hiệu lực trước ngày dùng, hoặc giá sắp áp dụng sau ngày dùng.
  - Nguồn giá rủi ro.
  - Dòng có giá bán < giá vốn.
  - Lệch phân khúc, vi phạm min-stay, hoặc phương án thiếu KS.
- Báo giá đã gửi/xác nhận lưu `totalsSnapshot`; báo cáo dùng số chốt này.

## Quy ước mã (HĐ giá & bảng giá)
- Số HĐ: `<mã NCC>-<năm hiệu lực>-<số thứ tự 2 chữ số>`, vd `HGD-2026-01`. Mã NCC viết hoa 2–12 ký tự chữ/số, năm 4 số, đuôi ≥ 2 số (HĐ thứ 100+ vẫn hợp lệ). Regex dùng chung ở `CONTRACT_CODE_PATTERN` (`utils/contract-schema.ts`), BE enforce bằng zod cùng mẫu.
- Số HĐ **chỉ cần duy nhất trong phạm vi một NCC**, không duy nhất toàn hệ thống — hai NCC khác nhau có thể trùng số thứ tự. BE kiểm tra theo `supplierId` (`GET /prices/contracts/number-availability`) và trả 409 kèm `path: contractNumber` để form gắn lỗi đúng ô.
- Form HĐ tự gợi ý số kế tiếp khi mở thêm mới, và có nút gợi ý lại (`GET /prices/contracts/next-number`): lấy số lớn nhất đã dùng trong `<mã NCC>-<năm>-` rồi +1, bỏ qua số không đúng quy ước.
- Bảng giá **không có mã riêng**: tên hiển thị ghép tự động `<số HĐ> · <mùa> · v<phiên bản>`. Phiên bản đã đủ phân biệt trong một HĐ × mùa, nên không thêm cột mã vào CSDL.

## Bảng giá & Kho giá
- File Excel dạng bảng dài: một dòng cho mỗi cặp dịch vụ × phân khúc, đủ các trường. Khi nhập đọc được cả số thô lẫn chuỗi vi-VN.
- Thư viện đọc/ghi xlsx không phụ thuộc gói ngoài được port vào `src/lib/xlsx`. Phần này chỉ chạy trên trình duyệt; logic lưới ↔ ô được test riêng.
- Sao chép mùa ±% làm tròn mọi trường giá, giữ FOC.
- Cờ lệch giá: lệch >20% so với bảng Đã duyệt/Hết hiệu lực gần nhất của mùa liền trước, hoặc offer > giá chung.
- Bảng Đã duyệt quá ngày hiệu lực hiển thị "Hết hiệu lực" (tính theo hôm nay).
- **File bảng giá NCC gửi về**: mỗi bảng giá gắn được một file (PDF/ảnh ≤20MB) lên Cloudinary, thư mục `price-sheets` (file scan HĐ nằm ở `contracts` — xem `CLOUDINARY_FOLDERS`). BE lưu đúng một cột `price_sheet.document_url` (`PATCH /price-sheets/:id`, chỉ khi bảng đang Nháp/Bị trả về); tên, dung lượng, loại file suy ra từ đuôi URL ở `toSheetFile`. Phiên bản mới kế thừa file của bản cũ vì nhập lại trên cùng bản NCC gửi.
- File mở trong tab "Bảng giá NCC gửi" của khung tài liệu bên phải ma trận (cùng chỗ với tab Hợp đồng và Lịch sử), nên người nhập đọc file và gõ giá trên một màn hình; người duyệt thấy tab này ở chế độ chỉ đọc.
- Duyệt một phiên bản mới thì phiên bản cũ cùng HĐ × mùa chuyển sang hết hiệu lực. Phiên bản bị thay chỉ còn trong lịch sử phiên bản, không hiện trong Kho giá.

## Dữ liệu mẫu & kho mock
- Kho mock dùng khoá localStorage `bbk-travel:db:v<SEED_VERSION>` (hiện v2); tăng `SEED_VERSION` để dựng lại dữ liệu mẫu. Kho v1 được nâng (`migrateDb`) thay vì bỏ.
- Mỗi lần ghi phát sự kiện; `StoreQuerySync` khi đó làm mới mọi query. Query phiên chỉ nạp lại khi bảng người dùng hoặc ma trận quyền đổi.
- Đồng bộ giữa các tab qua sự kiện `storage`. Khi bộ nhớ đầy hiện banner-danger toàn cục.
- Mock trả bản `structuredClone`, trễ 120ms (0ms khi chạy test).
- **Furama Thu–Đông 2026 cố ý chưa có bảng giá**, để Flow 1 chạy từ dữ liệu mẫu (Thu–Đông 2025 Deluxe Garden 3.250.000 × 1,12 = 3.640.000).
  - Vì vậy dòng Furama trong BG-2026-0142 mang snapshot tay 3.640.000, không trỏ tới ô giá nào.
- BG-2026-0142 tái hiện Flow 3 và mockup A: 507,50 US$/pax · lãi gộp 11,9% (dưới sàn 12%) · cần +0,46 US$/pax · Furama đêm Thứ Bảy 140 → 161.
  - Đêm thứ Sáu ở Mường Thanh Hạ Long cũng bị +15% và gắn cờ hết hiệu lực, vì HĐ MTL-2026-03 hết hạn 31/10/2026.
  - Giá bán đã chỉnh để tổng khớp các con số trên. Có test bảo vệ (`src/mocks/seed/seed.test.ts`).
- Thêm Sala Đà Nẵng (KS Đà Nẵng thứ 4) và Silk Path Hà Nội, để phần so sánh và phương án KS dùng được ngay trước khi chạy các flow.
- Sơn Trà Transport có sẵn trong dữ liệu mẫu:
  - STT-2026-01 đã có bảng giá được duyệt.
  - STT-2026-02 đang đàm phán, kèm một bảng nháp.
  - Vì vậy khi demo Flow 8 ("Thêm NCC") nên dùng một tên nhà xe khác.
- Bảng Bị trả về (Furama Noel–Tết 2027) nhập đủ 16/16 ô, vì spine yêu cầu đủ ô mới gửi duyệt được (mockup vẽ 13/16).
- Khảo sát Novotel lần trước được 3,85, nên Flow 7 sẽ ra ▲0,25.
- Người dùng phụ: Hùng (Quản lý Xe–Visa), Hằng (Quản lý Nhà hàng–Cảnh điểm), Mai, Khoa (ngưng hoạt động), Linh, Vy, Bảo (bị khoá).
- Giá sinh từ mức gốc là NET phân khúc Đông Á mùa Thu–Đông 2026, rồi nhân hệ số:
  - Theo phân khúc: 1 / 1,04 / 0,97 / 1,02.
  - Theo mùa: 0,92 / 1 / 1,22 / 1,08 / 1,12.
- Báo cáo:
  - Tỷ lệ chốt = số đã xác nhận / số đã gửi trong kỳ.
  - Số báo giá = báo giá mới (bản gốc) tạo trong kỳ.
  - Độ phủ = % NCC có bảng Đã duyệt cho mùa.
- "Hôm nay" theo giờ máy. Đặt `VITE_DEMO_TODAY=2026-10-06` để cố định ngày khi demo.
- Mốc thời gian lưu dạng ISO UTC; khi xếp vào kỳ dùng ngày UTC, nên các mốc 0–7h giờ Việt Nam rơi vào ngày hôm trước.

## Cấu trúc
- Mỗi feature có một service: admin gồm người dùng + quyền + nhật ký; settings là danh mục nền.
- `<x>.service.ts` khai báo interface và chọn `USE_MOCK ? mock : api` bằng import tĩnh, nên ở chế độ API bundle vẫn chứa mock/seed. Chuyển sang import động khi nối API thật.
- Thêm thư mục feature `notifications` (chuông thông báo), ngoài danh sách được giao.
- Mọi màn S01–S28 đã có thân thật (4 agent feature); `PagePlaceholder` không còn màn nào dùng.
- Các file shadcn chỉ được sửa style theo token và a11y: tiêu đề CommandDialog đặt trong nội dung, nhãn sr-only tiếng Việt, Toaster và ToggleGroup không dùng inline style. `toggle` được cài kèm vì `toggle-group` cần.

## Tích hợp sau 4 agent feature (Amelia, 06/10/2026)

### Nền dùng chung
- `cn()` dùng `extendTailwindMerge`, khai báo token cỡ chữ (display … mono, thêm `figure-lg`, `body-strong`), spacing (`drawer`, `summary-panel`, `sidebar`…) và container. Trước đó `text-caption` bị coi là màu và mất cỡ chữ cạnh `text-ink-3`; `sm:max-w-drawer` không thắng `sm:max-w-sm`. Đã bỏ `quotes/utils/cx.ts` và các mẹo `sm:max-w-(--size-drawer)`, `[&>span]`.
- `SheetContent` có `size`: `default` (384px) · `narrow` (400px, chi tiết ô) · `drawer` (720px).
- `formatDate`: ngày thuần giữ nguyên; mốc có giờ lấy ngày theo giờ máy (`localDateOf`). Bỏ `formatStampDate` và hai bản `localDateOf` riêng ở admin/dashboard. Báo cáo vẫn xếp kỳ theo ngày UTC (chưa đổi).
- Gom về `components/common`, mỗi khối một API: `Form` (`FormField` + `fieldA11y`/`errorAt`/`useResetOnOpen`/zod-fields), `EditSheet` (thay SheetForm của NCC và EditSheet của Cấu hình), `ConfirmDialog`, `RowMenu` (có menu con), `DatePicker`, `DisabledReason`, `DestinationArt` (+ `lib/places.ts`), `charts` (ChartCard, SegmentMarkupChart, MarkupRangeBar, chart-scale).
  - `FormField` có `labelStyle`: `caption` (mặc định — NCC, báo giá, khảo sát) hoặc `caps` (Sheet quy tắc/cấu hình/quản trị, theo S21–S27).
  - Tiêu đề `EditSheet` thống nhất `text-section` (trước đó Sheet NCC dùng `text-title`).
  - `ConfirmDialog` không tự đóng: nơi gọi tự đóng (đóng ngay, hoặc khi mutation xong). Đã sửa các hộp của báo giá theo luật này.
  - `DatePicker` (dd/MM/yyyy, Popover + Calendar vi) thay mọi `input type="date"`; ô lọc có "Xoá ngày".
- `KpiCard`: `value` null → "—", `unit` count/usd/percent/hours, `suffix`, `better: 'down'`, `fractionDigits`, `note` hiện thêm dưới chênh lệch. Tiền: chênh lệch tính % so với kỳ trước. Thay `MetricCard` của dashboard; Báo cáo giữ 2 số lẻ USD, 1 số lẻ %, kỳ trống không so kỳ trước.
- `MoneyText.unitClassName`; `PageHeader.statusPlacement="title"` (phiếu khảo sát); `DataTable` nhận `rowSelection` điều khiển từ ngoài (Kho giá tô dòng đã chọn); `KeyboardHint` thêm `mode="any"`.
- `STATUS_MAP` thêm `serviceItem` (Đang dùng/Đã ngưng), `season` và `segment` (Đang dùng/Đã tắt). Nhãn nhật ký tắt mùa/phân khúc đổi "Tạm tắt" → "Đã tắt".
- `vite.config.ts` đọc `VITE_CACHE_DIR`. Chạy nhiều dev server song song thì mỗi server một cacheDir, vì dùng chung làm hỏng bundle ("Invalid hook call").

### Nối giữa các feature
- Ngăn Kho giá của báo giá **giữ `PriceDrawer`**, chưa thay bằng `RatePicker`. Lý do: `RatePicker` thiếu "Nhập tay", giới hạn 3 phương án KS mỗi đêm, thêm bất đồng bộ và "Chỉ còn hiệu lực". Ngăn này đã dùng chung `RateCompareTable` và luật so sánh (`compareBlockReason`, tối đa 3) của Kho giá.
- Mùa/phân khúc Đã tắt bị ẩn khỏi mọi bộ chọn bằng `pickable()`, gồm: tạo bảng giá, lọc danh sách bảng giá, phân khúc báo giá, lọc Kho giá, phạm vi quy tắc. Mục đang được chọn sẵn vẫn hiện.
- `loginAs` ghi `lastLoginAt`.
- Bảng phím tắt theo màn: Ma trận (nhập/duyệt) · Báo giá · Khảo sát, lọc theo quyền.
- Breadcrumb hỗ trợ nhãn mục giữa (`useBreadcrumbTrailLabel`): trên phiếu khảo sát, mục NCC hiện tên NCC.
- Báo giá: đêm chưa có KS nào (kể cả dòng KS nhiều đêm) → cảnh báo `night_without_hotel` trong "Kiểm tra trước khi gửi", bấm thì nhảy tới ngày đó. Không chặn gửi, vì đêm có thể nghỉ trên tàu hoặc du thuyền.
- Dưới 1280px: PDF hợp đồng và Panel trả về mở thành Sheet phải không modal, rộng tối đa 520px, mặc định đóng, không ghi nhớ. Ma trận vẫn bấm được để gắn ô. Mở chi tiết ô thì Sheet PDF đóng (không chồng).
- Giữ trong `price-sheets` (gắn với kiểu bảng giá; Màn duyệt import chéo): PriceMatrix, DiffDialog, ActivityLog, PanelFrame/ContractPdfPanel.

### Quyết định của các feature (tóm tắt)
- Báo giá:
  - "Mở lại chỉnh sửa" một báo giá Đã gửi tạo "Bản sửa n" cùng mã.
  - Bản in định dạng số theo ngôn ngữ: VI 507,50 US$; EN/中文 507.50 USD. Bản in không có giá vốn, lãi hay phân khúc, ghi "Prepared by".
  - Dịch vụ thiếu tên EN/中文 thì in tiếng Việt và cảnh báo trước khi in.
  - Đổi phân khúc hoặc ngày đi khi đã có dòng → hỏi xác nhận; dòng giữ snapshot và bị gắn cờ.
  - Ngăn Kho giá cho tối đa 3 phương án KS mỗi đêm.
  - `rule-matching` hỗ trợ điều kiện khu vực, số đêm, sự kiện.
- Bảng giá/duyệt/Kho giá:
  - Độ rộng khung PDF nhớ theo người dùng.
  - Panel trả về thay chỗ PDF, gắn ô bằng bấm hoặc `Space`.
  - Hàng đợi của Quản lý chỉ gồm bộ phận mình.
  - So sánh tối đa 3 mục cùng loại; ở trang Kho giá mở thành Dialog lớn.
- Cấu hình/quản trị:
  - Mùa/phân khúc đang dùng không xoá được: mục "Xoá" vô hiệu kèm lý do, thay bằng "Tắt".
  - Mono chỉ dùng cho mã.
  - Route nhật ký là `/admin/audit-log`.

## Chỉnh sau buổi PM đi demo (Amelia, 06/10/2026)

- Quay lại sau đăng nhập:
  - "Đăng xuất" không nhớ trang đang mở. RequireAuth tự chuyển về /login; UserMenu không tự `navigate`, để không có hai nguồn điều hướng tranh nhau.
  - Phiên mất giữa chừng (bị khoá, tab khác đăng xuất) thì vẫn nhớ trang đang mở.
  - Sau đăng nhập, chỉ quay lại trang cũ khi người vừa đăng nhập mở được trang đó; nếu không, về trang đích của vai trò.
  - Quyền được xét bằng `handle.anyOf` trên chính cây route. `guarded()` gắn RequirePermission và `anyOf` từ cùng một mảng quyền.
- Banner "Chờ duyệt" trong Trình nhập: người duyệt được bộ phận đó thấy nút chính "Mở màn duyệt" → `/approvals/:id`.
- Ô ma trận gọn:
  - Hàng NET có cờ "▲ +37%" khi ô lệch. Bên dưới tối đa 2 dòng phụ, mỗi dòng nằm trên một hàng và cắt "…": "GC 3.936.000 · −7,5%" rồi "PT đơn 860.000 · FOC 15+1".
  - Bản đầy đủ nằm trong `title` và nhãn ARIA.
  - Cột tên hàng rộng 160px. Cột phân khúc tối thiểu 128px; hẹp hơn thì lưới cuộn ngang. Đệm ô 6px.
  - Ô là `container-type: inline-size`, nên chữ không xuống hàng cũng không đẩy rộng cột. Khi ô hẹp thì ẩn % lệch, chỉ giữ icon.
  - Màn duyệt đặt ma trận sát mép như Trình nhập.
- Khung PDF:
  - Mặc định 40%. Nếu ở 40% ma trận không đủ 144px cho mỗi cột phân khúc thì mặc định 35%; 4 phân khúc ở 1440px rơi vào trường hợp này.
  - Chỉ nhớ độ rộng khi người dùng tự đổi. Khoá lưu đổi sang `pdf-panel:v2`.
- Biểu đồ doanh thu & lãi gộp (Việc của tôi, Báo cáo):
  - Nhãn ngưỡng ("Sàn 12%", "Mục tiêu / 15%") đặt ở lề phải, ngoài vùng vẽ. Nhãn trục % trùng chỗ bị ẩn.
  - viewBox bằng bề rộng hiển thị (`useChartWidth`), nên chữ trục giữ đúng cỡ.
  - Trục % của Việc của tôi chia vạch nguyên.
- Báo giá ở 1280px:
  - Cột số của bảng lịch trình gọn lại (min 600px), không còn mất cột "Thành tiền".
  - Dải thông tin đoàn xếp một hàng, mỗi ô rộng theo nội dung.
  - Dải điểm đến hẹp hơn 680px thì ẩn minh hoạ.

## So sánh & đầu ra báo giá — CAP-21…24 (Amelia, 06/10/2026)

- **Phương án tour** thay phương án KS: `Quotation.options[{code,name}]`, dòng có `option` (trống = A, dòng gốc dùng chung) và `slotId` (nhóm lựa chọn). KS mặc định cùng nhóm theo đêm (`night-<ngày>`), nên dữ liệu cũ giữ nguyên nghĩa và tổng. Phương án X = dòng riêng của X trong nhóm, không có thì dòng A. Tối đa 3.
- Dữ liệu: `SEED_VERSION` 1 → 2; kho v1 trong localStorage được chuyển (`hotelOptions/hotelOption` → `options/option`, phương án rỗng chưa đặt tên bị bỏ) rồi xoá khoá cũ. Seed vẫn viết dạng cũ và đi qua cùng hàm chuyển.
- Điều kiện gửi giữ quy tắc cũ, diễn giải theo phương án: ≥2 phương án hợp lệ (đủ KS mọi đêm lưu trú + có ít nhất 1 dòng riêng).
- "Đổi": lựa chọn cùng loại, khu vực của dòng (NCC), phân khúc báo giá, còn hiệu lực ngày dùng; "cùng tuyến/cùng NCC" xếp trước rồi theo Δ vốn. Dòng sau đổi lấy snapshot mới, **bỏ giá bán sửa tay** (theo markup), FOC NCC theo ô mới, xoá quyết định bỏ áp quy tắc của dòng cũ. Δ tính trên phương án mà dòng thuộc tổng (dòng B khi đang chọn A → tính trên B). Rê/↑↓ = xem trước trong panel tổng (panel khoá thao tác khi đang xem trước); popover căn mép phải nút để không che panel.
- "Thêm làm phương án": vào B/C có sẵn (thay dòng riêng cũ của phương án đó ở cùng nhóm) hoặc tạo phương án mới. Chưa có "bỏ dịch vụ khỏi một phương án".
- Tên phương án tự động khi chưa đặt: tên NCC KS khác biệt đầu tiên (ưu tiên KS), không có thì 3 từ đầu tên dịch vụ. Bản gửi khách EN/中文 bỏ tên Sale đặt nếu còn chữ Việt (in "Option B").
- Bậc pax: mặc định 10–14/15–19/20–24/25–29, FOC đoàn 1/15, tính tại mức thấp nhất của bậc; HDV chiếm 1 ghế khi xét sức chứa xe; xe đổi sang loại ghế nhỏ nhất đủ chỗ **cùng NCC + cùng tên tuyến** trong Kho giá. Giá bán sửa tay theo đơn vị được giữ (trừ xe bị đổi). Dịch vụ theo người: SL = tổng người nếu đang bằng tổng người, = khách trả tiền nếu đang bằng pax, không thì co giãn tỉ lệ.
- Tuỳ chọn xuất (phương án, mức chi tiết, bậc, ngôn ngữ) nhớ theo báo giá trong localStorage của trình duyệt (`bbk-travel:quote-export:<id>`), không ghi vào báo giá (báo giá đã gửi vẫn chỉ đọc). `?lang=` trên URL thắng tuỳ chọn đã nhớ.
- Mức chi tiết: "Chỉ giá/pax" bỏ lịch trình; "Kèm lịch trình" = tiêu đề ngày + nghỉ đêm + ghi chú; "Kèm dịch vụ theo ngày" = danh sách dịch vụ. Text chat dùng chung mô hình bản in nên không thể có giá vốn/lãi.
- Nút "Sao chép cho WeChat/Zalo" ở Trình tạo đặt ngay dưới thẻ giá/pax (đặt ở đầu trang làm tên tour bị cắt ở 1440px); ở Trình xuất nằm trên thanh công cụ.
- Sửa nhỏ ngoài feature: `features/rules/utils/markup-analysis.ts` lọc dòng theo `optionItemIds` (thay `hotelOption`); `mocks/demo-flow.test.ts` đọc `option`.

## Chưa làm
- Mã phiếu khảo sát, ngưng hoạt động NCC, thông báo chuông khi HĐ sắp hết hạn, bộ chọn tháng cụ thể cho Tổng quản.
- Test e2e trên trình duyệt. Luồng demo hiện chỉ được test end-to-end qua service (`mocks/demo-flow.test.ts`).
