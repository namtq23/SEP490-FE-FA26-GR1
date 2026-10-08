# Brief dựng màn (cho các dev agent chạy song song)

## Hợp đồng (đọc trước, spine thắng khi mâu thuẫn)

- SPEC: `../_bmad-output/specs/spec-erp-bao-gia-tour/SPEC.md` + companions (quotation-calculation, service-pricing, state-machines, roles-permissions…).
- UX: `../_bmad-output/planning-artifacts/ux-designs/ux-erp-bao-gia-tour-2026-10-05/DESIGN.md` (Components, Khuôn màn, bảng trạng thái) và `EXPERIENCE.md` (Component Patterns có "Tên code", State Patterns, Interaction Primitives, Key Flows). Quyết định PM mới nhất ở `.memlog.md` cùng thư mục (đọc 20 dòng cuối).
- Thiết kế màn: `…/ux-erp-bao-gia-tour-2026-10-05/stitch/screens/Sxx-*.png` (nhìn) + `stitch/html/Sxx-*.html` (cấu trúc, câu chữ) + `stitch/index-*.md` (lệch đã biết). PNG/HTML là tham chiếu bố cục — dựng lại bằng component của app, **không** chép HTML/Tailwind màu cứng của Stitch.
- Nền app: `DECISIONS.md` (đọc hết), `src/components/common`, `src/components/ui`, `src/styles`, `src/lib/permissions.ts`, `src/mocks`, service/hook sẵn có trong feature của bạn.

## Luật làm song song (nhiều agent cùng repo)

- Chỉ sửa/thêm file **trong thư mục feature được giao** (`src/features/<x>/…`). Cần component dùng chung mới → tạo trong feature của bạn (`components/`), ghi vào báo cáo để gom sau.
- **Không sửa** `src/components/**`, `src/styles/**`, `src/app/**`, `src/lib/**`, `src/mocks/**`, `package.json`. Ngoại lệ cần thiết (vd thiếu field trong seed, thiếu method service dùng chung) → ghi rõ vào báo cáo thay vì sửa; nếu bắt buộc mới sửa, sửa tối thiểu và nêu trong báo cáo.
- Không cài thêm package. Không dùng `any`, inline style, emoji, mã màu ngoài token. File ≲ 200 dòng, tách component.
- UI tiếng Việt có dấu; tên vai trò hiển thị; tiền qua `MoneyText`; trạng thái qua `StatusBadge`/`StatusStamp`; quyền qua `can()`/`<Can>`.

## Chất lượng UX bắt buộc

- Đủ trạng thái theo EXPERIENCE › State Patterns cho màn của bạn (loading skeleton, rỗng, lọc rỗng, lỗi, khoá, không quyền…).
- Bàn phím theo Interaction Primitives (phím tắt 1 ký tự tắt khi đang gõ).
- Luồng nối thật qua kho mock: thao tác ở màn này phản ánh ở màn khác.

## Kiểm tra trước khi báo xong

`npm run typecheck && npm run lint && npm test && npm run build` (chạy trong `erp-travel-web`). Thêm unit test cho logic mới. Tự chạy dev server trên **cổng riêng được giao** (`PORT=<cổng> npm run dev` chạy nền), chụp màn hình bằng Chrome headless (profile riêng `--user-data-dir=/tmp/<tên-agent>-chrome`, KHÔNG pkill chrome của người khác; đăng nhập demo bằng cách đặt phiên qua UI hoặc localStorage) các route của bạn, so với PNG Stitch, sửa chỗ lệch; lưu ảnh vào `docs/screens/<feature>/`. Tắt dev server khi xong.

## Báo cáo

Chỉ trả về: màn đã dựng (route → trạng thái), lệnh kiểm tra & kết quả, quyết định đã tự đưa ra, thứ muốn đổi ở file dùng chung, việc còn thiếu.

## Khi typecheck/lint/test báo lỗi ở thư mục của agent khác

Có 4 agent cùng sửa repo. Lỗi nằm ngoài feature của bạn → không sửa; chờ vài phút rồi chạy lại. Chỉ báo xong khi phần của bạn sạch; nếu lỗi người khác còn tồn tại, ghi rõ trong báo cáo (file + lỗi).
