# Báo giá mẫu — MOCK_QUOTATION_DEMO

Đây là chế độ **mock để xem/thử UI**, không đọc hoặc ghi database backend.
Mở `/quotes/q-0142?demo=quotation` hoặc bấm **Xem báo giá mẫu** ở danh sách báo giá.
Chỉ bật trên localhost khi chạy development. `.env` của luồng API thật không bị thay đổi.

Trong tab xem mẫu, toàn bộ service dùng mock để ID báo giá, danh mục, quy tắc và tài khoản mẫu khớp nhau.
Chế độ được giữ trong sessionStorage của tab bằng khoá `bbk-travel:quotation-demo`.
Phiên đăng nhập mẫu cũng dùng sessionStorage, tách khỏi phiên đăng nhập thật trong localStorage.
Dữ liệu sửa/lưu mẫu nằm trong localStorage với tiền tố `bbk-travel:quotation-demo:db:v`.
Nút **Quay lại dữ liệu thật** tắt chế độ mẫu và tải lại danh sách qua cấu hình API bình thường.

## Khi đã nối API thật và có dữ liệu DB

Thêm dữ liệu vào DB **không tự tắt mock** trong tab đang xem mẫu. Bấm **Quay lại dữ liệu thật** trước.
Chỉ gỡ preview sau khi API chi tiết, dữ liệu lịch trình/dịch vụ, ngữ cảnh tính giá và các thao tác sửa/lưu đã nối đủ.

Tìm các điểm cần gỡ trong code:

```powershell
rg -n 'MOCK_QUOTATION_DEMO|quotation-demo|QuotationDemoBanner' src
```

1. Trong `src/features/quotes/pages/QuoteListPage.tsx`, xoá nút **Xem báo giá mẫu** và import từ `quotation-demo`.
2. Trong `src/app/layout/AppShell/AppShell.tsx`, xoá banner điều kiện và import `IS_QUOTATION_DEMO`, `QuotationDemoBanner`.
3. Trong `src/lib/config.ts`, xoá import demo; khôi phục các biểu thức:

   ```ts
   export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
   // Trong isMock(feature):
   return USE_MOCK && !REAL_API_FEATURES.has(feature);
   ```

4. Trong `src/lib/session.ts`, xoá import demo; đặt `memorySession: Id | null = null` và cho `storage()` dùng `window.localStorage` khi có window. Giữ phần dự phòng bộ nhớ và xử lý lỗi storage.
5. Trong `src/mocks/store.ts`, xoá import demo; đặt `STORAGE_PREFIX = 'bbk-travel:db'`. Giữ nguyên phần store dùng chung.
6. Xoá `src/lib/quotation-demo.ts`, `src/lib/quotation-demo.test.ts` và thư mục `src/app/layout/QuotationDemoBanner/`.
7. Giữ `VITE_USE_MOCK=false` để chạy API thật. Kiểm tra typecheck, build và mở báo giá từ danh sách thật.

## Phần cần giữ

- Giữ toàn bộ UI quotation và các CSS Modules: chúng dùng chung cho cả dữ liệu mẫu và dữ liệu thật.
- Giữ interface service, hook và `quotation.api.ts`; đây là chỗ nối dữ liệu backend vào UI.
- `src/features/quotes/services/quotation.mock.ts` và dữ liệu seed trong `src/mocks/` là cơ chế mock dùng chung từ trước. Chỉ xoá chúng nếu chủ động bỏ mock toàn dự án; gỡ preview báo giá không yêu cầu xoá các file này.
- Không xoá token đăng nhập thật hoặc các khoá localStorage khác. Nếu muốn dọn dữ liệu preview, chỉ xoá khoá có tiền tố `bbk-travel:quotation-demo:db:v`.

Sau khi gỡ xong, có thể xoá tài liệu này.
