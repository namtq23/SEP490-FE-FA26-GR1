# Bản đồ module → feature → màn hình → route

Ưu tiên **module Lưu trú (FE-)**. `RA-` (Nhà hàng-Cảnh điểm) và `TV-` (Xe-Visa) là **dự thảo**, làm sau, tái dùng cùng khung.

## Vai trò (role) → điều hướng

Sau đăng nhập, sidebar hiện menu theo role: **Admin · Tổng quản · Manager (Lưu trú) · Staff (Lưu trú) · Seller (Thị trường)**. Route bảo vệ theo role (giai đoạn mock: đọc role từ context giả lập).

## Ánh xạ feature folder ↔ FE

| Feature folder | FE | Màn hình chính (pages) | Route gợi ý |
|---|---|---|---|
| `auth` | FE-01 | LoginPage | `/login` |
| `admin` | FE-02, FE-12 | UserListPage, RolePermissionPage, AuditLogPage | `/admin/users` … |
| `catalog` | FE-03 | SeasonPage, StarRatingPage, SegmentPage | `/catalog/seasons` … |
| `partners` | FE-04 | PartnerListPage, PartnerDetailPage | `/partners` |
| `accommodation` | FE-05, FE-06 | HotelListPage, HotelDetailPage, PriceSheetEditorPage | `/hotels`, `/price-sheets/:id` |
| `rules` | FE-07 | RuleListPage (rule + exception) | `/rules` |
| `approval` | FE-08 | ApprovalQueuePage, PriceReviewPage | `/approval` |
| `quotation` | FE-09, FE-10 | PriceSearchPage, CompareHotelsPage, QuoteBuilderPage, TourPackagePage, QuoteExportPage | `/quotes` … |
| `reports` | FE-11 | DashboardPage, DeptReportPage | `/dashboard` |

## Màn hình trọng tâm (làm kỹ trước)

### 1. `accommodation` — PriceSheetEditorPage (★ khó & quan trọng nhất)
Nhập **giá đa chiều**. Component chính: `PriceMatrix`.
- Chọn **Khách sạn + Mùa** (dropdown từ catalog).
- Ma trận: **hàng = hạng phòng**, **cột = phân khúc quốc tịch**.
- Mỗi ô: **giá quy tắc chung** + **giá offer riêng** (+ phụ thu/ghi chú) → mở popup `PriceCellModal`.
- Hành động: Lưu nháp, Sao chép mùa trước (%), Áp quy tắc, Gửi duyệt.
- Popup: `SeasonPickerModal`, `PriceCellModal`, `CopyFromSeasonModal`, `ApplyRuleModal`.

Kiểu dữ liệu giá (đặt trong `accommodation/services/price.types.ts`):
```ts
export interface PriceCell {
  roomTypeId: Id;
  segmentId: Id;     // phân khúc quốc tịch
  commonPrice: number;   // giá quy tắc chung
  offerPrice?: number;   // giá offer riêng
  surcharge?: number;
  note?: string;
}
export interface PriceSheet {
  id: Id;
  hotelId: Id;
  seasonId: Id;
  status: 'draft' | 'pending' | 'approved' | 'returned';
  cells: PriceCell[];
  sourcePdfUrl?: string;
}
```
> 5 chiều giá = hotel.star(+fiveStarClass) × roomType × season × segment × (common|offer). `star`/`fiveStarClass` lấy từ Hotel; roomType×segment là ma trận; season chọn ở đầu sheet.

### 2. `approval` — PriceReviewPage (★)
Bảng giá staff nhập **cạnh** viewer PDF gốc. Popup: `ApprovePriceModal`, `ReturnPriceModal`, `EditHistoryModal`.

### 3. `quotation` — QuoteBuilderPage (★)
Chọn các mức giá đã duyệt → nhập thông tin đoàn khách → tính tổng + markup. Popup: `GroupInfoModal`, `MarkupModal`, `ApplyExceptionModal`. TourPackagePage gộp thêm hạng mục từ RA-/TV- (giai đoạn sau — để placeholder).

## Danh mục nền (catalog) cần có sớm (mọi module phụ thuộc)

- **Mùa**: `{ id, name, type: 'peak'|'off-peak', from, to, year }`
- **Hạng sao**: 3/4/5; 5★ có `class: 'international'|'local'|'near-threshold'`
- **Phân khúc quốc tịch**: `{ id, name, countries: string[] }`

## Dự thảo RA- / TV- (làm sau)

Tạo `features/restaurant`, `features/attraction`, `features/transport`, `features/visa` khi tới giai đoạn. Cùng khung: types → mock → service → hooks → pages. Chỉ khác **ma trận tiêu chí giá** (xem tài liệu "Major Features — Dự thảo phòng ban"):
- Nhà hàng: set menu × pax × bữa × mùa × segment × (common|offer)
- Cảnh điểm: loại vé × mùa × segment × (common|offer)
- Xe: loại xe × tuyến/cự ly × đơn vị tính × mùa × segment × (common|offer)
- Visa: loại visa × quốc tịch × thời gian xử lý × (common|offer)

## Thứ tự build đề xuất (chia việc nhóm)

1. Khung: scaffold + tokens + primitives + AppLayout + router + FE-01 Login.
2. `catalog` (mùa/sao/segment) — nền cho giá.
3. `partners` + `accommodation` (hotel CRUD) — dữ liệu gốc.
4. `accommodation` PriceSheetEditor + PriceMatrix — trọng tâm.
5. `approval` — duyệt.
6. `quotation` — tra cứu/so sánh/tạo báo giá.
7. `reports`, `admin`.
8. (sau) RA-/TV-.
