import type { AuditLogEntry } from '../services/audit.types';

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-2026-00148',
    timestamp: '2026-09-22T15:24:10.000Z',
    actor: {
      id: 'usr-admin-01',
      name: 'Quản trị viên Hệ thống',
      role: 'admin',
    },
    module: 'SEGMENTS',
    moduleLabel: 'Phân khúc Quốc tịch',
    action: 'UPDATE',
    actionLabel: 'Cập nhật phân khúc',
    target: 'Phân khúc Âu — Mỹ (EU_US)',
    summary: 'Bổ sung danh sách quốc gia trực thuộc (Vương quốc Anh, Đức)',
    details: {
      reason: 'Điều chỉnh quy hoạch thị trường trọng điểm quý 4/2026 theo chỉ đạo của Ban Giám đốc',
      changes: [
        {
          field: 'countriesCount',
          label: 'Số quốc gia trực thuộc',
          oldValue: 6,
          newValue: 8,
        },
        {
          field: 'updatedBy',
          label: 'Người cập nhật',
          oldValue: 'admin.old@travelerp.vn',
          newValue: 'admin@travelerp.vn',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00147',
    timestamp: '2026-09-22T14:48:32.000Z',
    actor: {
      id: 'usr-mgr-01',
      name: 'Trần Thị Bích',
      role: 'manager',
    },
    module: 'APPROVAL',
    moduleLabel: 'Phê duyệt Bảng giá',
    action: 'APPROVE',
    actionLabel: 'Duyệt bảng giá',
    target: 'Bảng giá Hè 2026 — Vinpearl Resort Nha Trang',
    summary:
      'Phê duyệt ma trận 5 chiều bảng giá phòng sau khi đối soát khớp 100% bản scan PDF hợp đồng nhà cung cấp',
    details: {
      reason:
        'Hợp đồng số VP-2026-HT-09 hợp lệ, giá phòng Deluxe và Villa đã bao gồm ăn sáng buffet và VAT',
      changes: [
        {
          field: 'status',
          label: 'Trạng thái bảng giá',
          oldValue: 'PENDING_APPROVAL',
          newValue: 'APPROVED',
        },
        {
          field: 'approvedAt',
          label: 'Thời gian phê duyệt',
          oldValue: null,
          newValue: '2026-09-22 14:48:32',
        },
        {
          field: 'approvedBy',
          label: 'Người phê duyệt',
          oldValue: null,
          newValue: 'Trần Thị Bích (Manager)',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00146',
    timestamp: '2026-09-22T14:15:05.000Z',
    actor: {
      id: 'usr-mgr-01',
      name: 'Trần Thị Bích',
      role: 'manager',
    },
    module: 'APPROVAL',
    moduleLabel: 'Phê duyệt Bảng giá',
    action: 'REJECT',
    actionLabel: 'Từ chối / Trả về',
    target: 'Bảng giá Furama Resort Đà Nẵng — Mùa Thu 2026',
    summary:
      'Trả về yêu cầu nhân viên nhập lại: Giá phòng Suite Ocean chênh lệch +15% so với phụ lục hợp đồng đính kèm',
    details: {
      reason:
        'Phát hiện sai số tại ô Hạng phòng Suite x Thị trường Đông Bắc Á (Nhập 4.200.000đ nhưng hợp đồng ghi 3.650.000đ)',
      changes: [
        {
          field: 'status',
          label: 'Trạng thái bảng giá',
          oldValue: 'PENDING_APPROVAL',
          newValue: 'RETURNED',
        },
        {
          field: 'rejectionReason',
          label: 'Lý do trả về',
          oldValue: null,
          newValue: 'Sai lệch giá phòng Suite Ocean so với PDF hợp đồng đính kèm',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00145',
    timestamp: '2026-09-22T13:40:22.000Z',
    actor: {
      id: 'usr-staff-01',
      name: 'Nguyễn Văn A',
      role: 'staff',
    },
    module: 'PRICE_SHEET',
    moduleLabel: 'Bảng giá Lưu trú',
    action: 'SUBMIT_APPROVAL',
    actionLabel: 'Gửi duyệt bảng giá',
    target: 'Bảng giá Hè 2026 — Vinpearl Resort Nha Trang',
    summary: 'Hoàn tất nhập liệu ma trận giá 5 chiều (32 ô giá) và gửi lên Quản lý phê duyệt',
    details: {
      reason: 'Đã hoàn tất nhập liệu theo hợp đồng nguyên tắc số 89/2026/VPNT-ERP',
      changes: [
        {
          field: 'status',
          label: 'Trạng thái',
          oldValue: 'DRAFT',
          newValue: 'PENDING_APPROVAL',
        },
        {
          field: 'submittedAt',
          label: 'Thời gian gửi',
          oldValue: null,
          newValue: '2026-09-22 13:40:22',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00144',
    timestamp: '2026-09-22T13:20:18.000Z',
    actor: {
      id: 'usr-staff-01',
      name: 'Nguyễn Văn A',
      role: 'staff',
    },
    module: 'PRICE_SHEET',
    moduleLabel: 'Bảng giá Lưu trú',
    action: 'UPDATE',
    actionLabel: 'Chỉnh sửa ma trận giá',
    target: 'Bảng giá Hè 2026 — Vinpearl Resort Nha Trang',
    summary:
      'Cập nhật giá offer riêng cho hạng phòng Deluxe Garden View theo thỏa thuận kích cầu thị trường Đông Bắc Á',
    details: {
      reason: 'Áp dụng chính sách khuyến mại sớm cho đối tác lữ hành Hàn Quốc & Nhật Bản',
      changes: [
        {
          field: 'Deluxe_EastAsia_OfferPrice',
          label: 'Giá offer riêng (Deluxe x Đông Bắc Á)',
          oldValue: '2,200,000 VND',
          newValue: '1,950,000 VND',
        },
        {
          field: 'surchargeBreakfast',
          label: 'Phụ thu trẻ em',
          oldValue: '250,000 VND',
          newValue: '200,000 VND',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00143',
    timestamp: '2026-09-22T11:55:40.000Z',
    actor: {
      id: 'usr-seller-01',
      name: 'Phạm Minh Tuấn',
      role: 'seller',
    },
    module: 'QUOTATION',
    moduleLabel: 'Báo giá Tour',
    action: 'CREATE',
    actionLabel: 'Tạo báo giá mới',
    target: 'Báo giá Tour Nha Trang — Đà Lạt 5N4Đ (Đoàn Pháp 25 pax)',
    summary:
      'Tạo hồ sơ báo giá mới, liên kết 3 khách sạn tiêu chuẩn 4-5 sao và áp dụng tỷ lệ chiết khấu đoàn Inbound 5%',
    details: {
      reason: 'Khách hàng Voyageurs Du Monde yêu cầu báo giá gấp đoàn khởi hành tháng 11/2026',
      changes: [
        {
          field: 'quoteNumber',
          label: 'Mã số báo giá',
          oldValue: null,
          newValue: 'Q-2026-089',
        },
        {
          field: 'paxCount',
          label: 'Số lượng khách',
          oldValue: 0,
          newValue: 25,
        },
        {
          field: 'totalEstimatedValue',
          label: 'Tổng giá trị dự toán',
          oldValue: 0,
          newValue: '485,000,000 VND',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00142',
    timestamp: '2026-09-22T11:10:15.000Z',
    actor: {
      id: 'usr-head-01',
      name: 'Lê Hoàng Long',
      role: 'department_head',
    },
    module: 'RULES',
    moduleLabel: 'Quy tắc & Ngoại lệ giá',
    action: 'APPROVE',
    actionLabel: 'Duyệt quy tắc dùng chung',
    target: 'Quy tắc biên độ lợi nhuận tối thiểu dịch vụ lưu trú Mùa Cao Điểm 2026',
    summary:
      'Duyệt ban hành quy tắc biên độ lợi nhuận tối thiểu 12% áp dụng thống nhất giữa bộ phận Lưu trú và bộ phận Bán hàng',
    details: {
      reason:
        'Đảm bảo biên lợi nhuận ròng toàn công ty trong bối cảnh giá vé máy bay và phòng khách sạn biến động mạnh',
      changes: [
        {
          field: 'minProfitMargin',
          label: 'Biên độ lợi nhuận tối thiểu',
          oldValue: '10%',
          newValue: '12%',
        },
        {
          field: 'isEnforced',
          label: 'Bắt buộc áp dụng toàn hệ thống',
          oldValue: false,
          newValue: true,
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00141',
    timestamp: '2026-09-22T10:05:00.000Z',
    actor: {
      id: 'usr-unknown',
      name: 'Tài khoản không xác định',
      role: 'staff',
    },
    module: 'AUTH',
    moduleLabel: 'Xác thực & Phiên',
    action: 'LOGIN',
    actionLabel: 'Đăng nhập thất bại',
    target: 'Cổng xác thực hệ thống ERP Travel',
    summary:
      'Cảnh báo bảo mật: Phát hiện 5 lần nhập sai mật khẩu liên tiếp từ địa chỉ IP quốc tế lạ. Hệ thống đã tạm khóa IP trong 30 phút',
    details: {
      reason:
        'Sai thông tin chứng thực (Invalid credentials). Đã kích hoạt cơ chế phòng thủ Brute Force',
      changes: [
        {
          field: 'loginAttempts',
          label: 'Số lần thử thất bại',
          oldValue: 4,
          newValue: 5,
        },
        {
          field: 'ipBlockedStatus',
          label: 'Khóa IP tự động',
          oldValue: 'UNBLOCKED',
          newValue: 'BLOCKED_30_MINS',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00140',
    timestamp: '2026-09-22T09:30:45.000Z',
    actor: {
      id: 'usr-admin-01',
      name: 'Quản trị viên Hệ thống',
      role: 'admin',
    },
    module: 'SYSTEM',
    moduleLabel: 'Quản trị Hệ thống',
    action: 'CONFIG_CHANGE',
    actionLabel: 'Cấu hình hệ thống',
    target: 'Chính sách bảo mật phiên làm việc (Session Timeout)',
    summary:
      'Rút ngắn thời gian hết hạn phiên làm việc không hoạt động từ 8 giờ xuống 4 giờ nhằm nâng cao tiêu chuẩn an toàn bảo mật',
    details: {
      reason: 'Tuân thủ khuyến nghị kiểm toán bảo mật thường niên chuẩn ISO 27001',
      changes: [
        {
          field: 'sessionTimeoutHours',
          label: 'Thời gian hết hạn phiên (Giờ)',
          oldValue: 8,
          newValue: 4,
        },
        {
          field: 'multiTabSyncEnabled',
          label: 'Đồng bộ đa tab thời gian thực',
          oldValue: false,
          newValue: true,
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00139',
    timestamp: '2026-09-22T08:15:20.000Z',
    actor: {
      id: 'usr-staff-01',
      name: 'Nguyễn Văn A',
      role: 'staff',
    },
    module: 'AUTH',
    moduleLabel: 'Xác thực & Phiên',
    action: 'LOGIN',
    actionLabel: 'Đăng nhập thành công',
    target: 'Phiên làm việc người dùng',
    summary: 'Đăng nhập phiên làm việc buổi sáng thành công với vai trò Staff Lưu trú',
    details: {
      reason: 'Đăng nhập thông thường qua xác thực mật khẩu nội bộ',
    },
  },
  {
    id: 'AUD-2026-00138',
    timestamp: '2026-09-21T17:42:00.000Z',
    actor: {
      id: 'usr-head-01',
      name: 'Lê Hoàng Long',
      role: 'department_head',
    },
    module: 'PRICE_SHEET',
    moduleLabel: 'Kho Dữ liệu Giá',
    action: 'EXPORT',
    actionLabel: 'Xuất báo cáo dữ liệu',
    target: 'Kho dữ liệu giá lưu trú toàn quốc Q3/2026',
    summary:
      'Trích xuất file Excel tổng hợp 128 bảng giá lưu trú đã phê duyệt phục vụ họp giao ban liên phòng ban',
    details: {
      reason: 'Chuẩn bị dữ liệu tài chính cho kỳ họp chiến lược mở bán tour Tết 2027',
      changes: [
        {
          field: 'totalRecordsExported',
          label: 'Số bản ghi xuất',
          oldValue: 0,
          newValue: 128,
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00137',
    timestamp: '2026-09-21T16:10:45.000Z',
    actor: {
      id: 'usr-admin-01',
      name: 'Quản trị viên Hệ thống',
      role: 'admin',
    },
    module: 'SYSTEM',
    moduleLabel: 'Quản trị Người dùng',
    action: 'UPDATE',
    actionLabel: 'Phân quyền người dùng',
    target: 'Tài khoản nhân viên: Trần Thị Bích',
    summary:
      'Nâng quyền phê duyệt hạn mức ngân sách hợp đồng từ 500 triệu lên 1.2 tỷ VNĐ cho Quản lý Lưu trú Trần Thị Bích',
    details: {
      reason: 'Bổ nhiệm phụ trách mở rộng thị trường khách sạn miền Trung & Tây Nguyên',
      changes: [
        {
          field: 'approvalLimit',
          label: 'Hạn mức duyệt hợp đồng',
          oldValue: '500,000,000 VND',
          newValue: '1,200,000,000 VND',
        },
        {
          field: 'scopeTerritory',
          label: 'Địa bàn phụ trách',
          oldValue: 'Khánh Hòa, Phú Yên',
          newValue: 'Miền Trung & Tây Nguyên',
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00136',
    timestamp: '2026-09-21T14:35:10.000Z',
    actor: {
      id: 'usr-mgr-01',
      name: 'Trần Thị Bích',
      role: 'manager',
    },
    module: 'PARTNERS',
    moduleLabel: 'Đối tác & Khách sạn',
    action: 'CREATE',
    actionLabel: 'Thêm đối tác mới',
    target: 'Khách sạn Silk Sense Hoi An River Resort (5 sao)',
    summary:
      'Khai báo hồ sơ đối tác lưu trú mới tại Hội An kèm thông tin liên hệ phòng kinh doanh và điều khoản thanh toán 30 ngày',
    details: {
      reason: 'Ký kết hợp đồng hợp tác chiến lược giai đoạn 2026 - 2028',
      changes: [
        {
          field: 'partnerCode',
          label: 'Mã đối tác',
          oldValue: null,
          newValue: 'HTL-HOIAN-08',
        },
        {
          field: 'starRating',
          label: 'Hạng sao',
          oldValue: null,
          newValue: '5 Stars International',
        },
        {
          field: 'paymentTermDays',
          label: 'Hạn mức thanh toán công nợ',
          oldValue: 0,
          newValue: 30,
        },
      ],
    },
  },
  {
    id: 'AUD-2026-00135',
    timestamp: '2026-09-20T16:50:00.000Z',
    actor: {
      id: 'usr-seller-01',
      name: 'Phạm Minh Tuấn',
      role: 'seller',
    },
    module: 'QUOTATION',
    moduleLabel: 'Báo giá Tour',
    action: 'EXPORT',
    actionLabel: 'Xuất file PDF báo giá',
    target: 'Báo giá Tour Hội An — Mỹ Sơn 4N3Đ (Đoàn Đức 18 pax)',
    summary:
      'Xuất file PDF chào giá chính thức gửi đối tác lữ hành TUI Germany với giá trị hợp đồng 320,000,000 VNĐ',
    details: {
      reason: 'Gửi báo giá bản mềm qua email cho đối tác nước ngoài',
    },
  },
  {
    id: 'AUD-2026-00134',
    timestamp: '2026-09-20T10:18:22.000Z',
    actor: {
      id: 'usr-admin-01',
      name: 'Quản trị viên Hệ thống',
      role: 'admin',
    },
    module: 'SYSTEM',
    moduleLabel: 'Quản trị Hệ thống',
    action: 'DELETE',
    actionLabel: 'Xóa dữ liệu nháp cũ',
    target: 'Bản ghi nháp bảng giá mồ côi năm 2025',
    summary:
      'Dọn dẹp định kỳ 42 bản ghi nháp bảng giá phòng không sử dụng nhằm tối ưu hóa hiệu năng lưu trữ cơ sở dữ liệu',
    details: {
      reason: 'Bảo trì hệ thống định kỳ cuối quý',
    },
  },
];
