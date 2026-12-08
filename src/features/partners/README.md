# Đối tác đại lý

- `/partners`: danh sách, tìm kiếm, lọc quốc gia và phân trang.
- `/partners/:partnerId`: thông tin, báo giá đã chốt, số liên kết, sửa và xoá bản ghi chưa sử dụng theo quyền.
- Sale thêm/xem/sửa. Quản trị thêm/xem/sửa và xoá khi chưa có dữ liệu liên quan. Nhân viên giá/những vai trò có quyền xem giá hoặc báo giá được xem.
- Quyền giao diện dùng ma trận hiện có; BE luôn kiểm tra lại quyền ghi/xoá. Chưa mở rộng vùng quyền riêng cho Partner.
- `services/partners.api.ts` gọi DB thật qua httpClient. Không lưu dữ liệu nghiệp vụ vào localStorage, không fallback sang mock. Chế độ mock hiển thị thông báo module cần API.
- Module CRUD chạy độc lập, không cần feature Tour hoặc thay đổi form báo giá. Các liên kết dùng để đếm sử dụng, bảo vệ xoá tại BE và hiển thị báo giá liên kết theo quyền.
- Bộ chọn đối tác và tích hợp tạo báo giá thuộc đợt riêng; commit này không thay đổi màn báo giá.
- Chưa hỗ trợ ngừng sử dụng vì DB chưa có trạng thái. Không có CRM, tài khoản đối tác hoặc agent portal.

## Báo giá liên kết với đối tác

- Dùng GET /quotations có partnerAgentId và createdBy của seller, không lọc status. Người có quyền quotes.view_all giữ phạm vi xem tất cả hiện có; người không có quyền xem báo giá không tải mục này.
- Tải đủ các trang, loại bản đã xoá, gom theo mã. Gồm nháp, đã gửi, đang xem xét, đã xác nhận, huỷ và lưu trữ. Mỗi mã một dòng, ưu tiên bản đang áp dụng hợp lệ; không có bản áp dụng thì dùng bản số cao nhất. Không tự đổi lựa chọn áp dụng.
- Mở rộng số phiên bản để thấy từng bản và trạng thái, mở trực tiếp bản cần xem. Bản lưu trữ vẫn được liệt kê nhưng không có liên kết mở như các bản hoạt động. Không khôi phục bản đã xoá.
- Danh sách Báo giá chính cũng ưu tiên bản đang áp dụng cho trạng thái, định lượng và tổng tiền, giữ liên kết riêng tới bản mới nhất để tiếp tục sửa. Tab trạng thái đếm trạng thái đại diện của từng mã, nên một mã đã chốt không bị đếm thành nháp chỉ vì đang soạn bản mới.
- Có tải/lỗi/thử lại/rỗng, cập nhật cache sau chốt/đổi bản áp dụng. Không đổi API/schema hoặc ghi dữ liệu nghiệp vụ.
- Kiểm chứng: FE build/typecheck/lint và 20 test báo giá/đối tác đạt. UI thực tế: danh sách mở v2 ID 141 đã xác nhận, vẫn mở v7 ID 193 từ liên kết riêng; Formosa có 3 mã với đủ 9 phiên bản, nháp xuất hiện và v2 được đánh dấu Đang áp dụng.

API contract test ở `services/partners.api.test.ts`. BE có E2E riêng cho CRUD, quyền và bảo vệ liên kết.

## Sale phụ trách mã khách (specs/truong-bp-sale, BE 0055)

- Danh sách có cột **Sale phụ trách** ("Chưa phân công" nếu trống). Người có `partner.view_all` (Trưởng BP Thị trường) lọc được Tất cả / Chưa phân công / từng sale; sale chỉ thấy mã của mình (BE ép).
- Chi tiết: ô Sale phụ trách; người có `partner.assign` có nút **Gán / Chuyển sale phụ trách** (`PartnerOwnerDialog`, lý do bắt buộc khi chuyển) và khối **Lịch sử phụ trách** (`PartnerOwnerHistory`).
- API: `PUT /partners/:id/owner`, `GET /partners/:id/owner-history`, `GET /partners/owner/candidates`, `POST /partners/owner/bulk-transfer` (dùng ở F3).
