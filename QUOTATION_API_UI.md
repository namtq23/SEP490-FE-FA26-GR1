# Quotation 2: UI dùng chung cho mock và API

- Mock dùng `QuoteBuilder`; API dùng controller `ApiQuotationView`. Cả hai dùng chung `GroupInfoStrip`, `ItineraryTable`/`ItineraryRow`, `PriceDrawer`, `BottomSummary` và bảng so sánh chi tiết.
- `quotation-builder.adapter.ts` chỉ chuyển DTO để hiển thị. Tổng dòng/phương án/báo giá giữ theo BE; không chạy bộ tính mock cho dữ liệu thật.
- Ngày, loại dịch vụ và NCC lấy từ các liên kết DB. Dòng thiếu loại yêu cầu phân loại; dòng chưa gắn ngày nằm trong nhóm **Chưa phân ngày**. Không đoán từ tên.
- `quotation-builder-patch.ts` chuyển sửa inline thành giá bán/số lượng của BE, giữ riêng số lượng tính vốn và tính bán, số lần sử dụng và FOC.
- Mutation đi qua `quotation-workspace.api.ts`/`useApiQuotation`, nhận lại chi tiết đã tính tổng và cập nhật cache. Lỗi lưu hiện trên màn/form.
- Ngăn Kho giá thật dùng `/prices/repository` qua adapter trong module quotes. Không tạo mã bảng giá/version giả khi API không có.
- Nhập tay lưu tên dịch vụ kèm NCC người nhập ghi vào tên dòng, không tự tạo NCC trong danh mục.
- Phương án thật dùng `option.itemIds`. Dịch vụ từ ngăn giá được nối vào phương án đang chọn; điều chỉnh tại **Dịch vụ phương án A/B/C**. Không dùng fallback của mock để tính tổng thật.

## Backend đi kèm

Chi tiết bổ sung `itinerary` và metadata dòng (`dayNumber`, `serviceCategory`, `supplierId`, `supplierName`, hiệu lực giá/hợp đồng). Thêm `PUT /quotations/:id/itinerary/day`; POST/PATCH dòng nhận `dayNumber`, `serviceCategory`.

Ghi dữ liệu trong transaction có actor. Bản gửi/có dự toán bị khoá. Phiên bản mới sao chép tour/lịch trình và ánh xạ lại tour item để sửa riêng. Lịch trình cũ đang dùng chung yêu cầu tạo bản sửa mới, không đổi tour khi đã có dòng. Không đổi schema/migration.

## Kiểm tra và giới hạn

Đã kiểm tra nhóm ngày, thu gọn, sửa markup và tải lại, chọn A/B, ngăn nhập tay, xoá dòng, so sánh chi tiết, độ rộng cột giữa mock/API, quyền sở hữu và responsive.

Quy tắc giá tự động, sàn lãi và tính lại giá theo bậc pax còn cần hợp đồng BE hoàn chỉnh; không tạo cảnh báo/số liệu giả. Bản in API hiện tiếng Việt, chỉ chứa giá bán. Mock và hướng dẫn xoá mock ở `MOCK_QUOTATION_DEMO.md` được giữ riêng.
