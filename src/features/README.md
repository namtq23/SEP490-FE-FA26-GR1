# Thư mục Features (Tính năng theo Module)

Mỗi feature module nằm trong một thư mục riêng biệt với cấu trúc:

```
features/<module>/
├── components/          # Các component con nội bộ của module (kèm .module.css)
├── hooks/               # Custom hooks gọi service (useXxx.ts)
├── mocks/               # Dữ liệu giả fixtures (xxx.fixture.ts)
├── pages/               # Các trang màn hình chính của module (XxxPage.tsx)
├── services/            # Seam data layer
│   ├── <x>.types.ts     # Interface dữ liệu & Service contract
│   ├── <x>.mock.ts      # Triển khai Mock data in-memory
│   ├── <x>.api.ts       # Triển khai gọi API thật (httpClient)
│   └── <x>.service.ts   # Công tắc chuyển đổi USE_MOCK ? mock : api
└── index.ts             # Barrel export màn hình & components công khai
```

## Các module dự kiến:
- `auth`: Đăng nhập, phân quyền người dùng
- `catalog`: Danh mục nền (Mùa, Hạng sao, Phân khúc quốc tịch)
- `partners`: Quản lý đối tác cung cấp dịch vụ
- `accommodation`: Quản lý khách sạn, hạng phòng, bảng giá đa chiều
- `approval`: Quy trình duyệt bảng giá
- `quotation`: Tra cứu, so sánh, tính toán và xuất báo giá tour
