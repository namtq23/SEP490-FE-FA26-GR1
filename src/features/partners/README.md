# Đối tác đại lý

- `/partners`: danh sách, tìm kiếm, lọc quốc gia và phân trang.
- `/partners/:partnerId`: thông tin, số liên kết, sửa và xoá bản ghi chưa sử dụng theo quyền.
- Sale thêm/xem/sửa. Quản trị thêm/xem/sửa và xoá khi chưa có dữ liệu liên quan. Nhân viên giá/những vai trò có quyền xem giá hoặc báo giá được xem.
- Quyền giao diện dùng ma trận hiện có; BE luôn kiểm tra lại quyền ghi/xoá. Chưa mở rộng vùng quyền riêng cho Partner.
- `services/partners.api.ts` gọi DB thật qua httpClient. Không lưu dữ liệu nghiệp vụ vào localStorage, không fallback sang mock. Chế độ mock hiển thị thông báo module cần API.
- Module CRUD chạy độc lập, không cần feature Tour hoặc thay đổi form báo giá. Các liên kết có sẵn chỉ dùng để đếm sử dụng và bảo vệ xoá tại BE.
- Bộ chọn đối tác và tích hợp tạo báo giá thuộc đợt riêng; commit này không thay đổi màn báo giá.
- Chưa hỗ trợ ngừng sử dụng vì DB chưa có trạng thái. Không có CRM, tài khoản đối tác hoặc agent portal.

API contract test ở `services/partners.api.test.ts`. BE có E2E riêng cho CRUD, quyền và bảo vệ liên kết.
