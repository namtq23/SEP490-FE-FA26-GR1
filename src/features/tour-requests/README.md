# Yêu cầu tour (UC-T02)

Đối tác đại lý gửi yêu cầu tour; sale ghi nhận, lập tour và báo giá từ đó.

- `GET/POST /tour-requests`, `GET/PATCH/DELETE /tour-requests/:id` (BE: `src/modules/tour-requests`).
- Quyền: đọc `quotes.view` (BE nhận `quotation.view|manage`), ghi `quotes.edit` (BE `quotation.manage`).
  Chưa có mã quyền riêng cho yêu cầu tour — dùng chung quyền báo giá.
- Trang: `/tour-requests` (danh sách + tìm kiếm theo mã/tên đối tác), `/tour-requests/:requestId` (chi tiết).
- "Tạo tour từ yêu cầu" mở `/tours/new?tourRequestId=…&name=…`; tour lưu `tour_request_id`, chặn xoá
  yêu cầu đã lập tour (FK RESTRICT + kiểm tra `tourCount`).
