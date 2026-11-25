/**
 * Gợi ý cho các ô e-visa. Ô vẫn cho gõ giá trị khác (datalist) vì danh mục trên cổng e-visa có thể đổi.
 */

/** 34 tỉnh/thành sau sắp xếp đơn vị hành chính 01/07/2025. */
export const VN_PROVINCES = [
  'Hà Nội',
  'Huế',
  'Hải Phòng',
  'Đà Nẵng',
  'TP. Hồ Chí Minh',
  'Cần Thơ',
  'An Giang',
  'Bắc Ninh',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Tĩnh',
  'Hưng Yên',
  'Khánh Hòa',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Nghệ An',
  'Ninh Bình',
  'Phú Thọ',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sơn La',
  'Tây Ninh',
  'Thái Nguyên',
  'Thanh Hóa',
  'Tuyên Quang',
  'Vĩnh Long',
];

/** Cửa khẩu khách đoàn hay dùng — ưu tiên đường bộ biên giới Trung Quốc và sân bay quốc tế. */
export const VN_CHECKPOINTS = [
  'Sân bay quốc tế Nội Bài (Hà Nội)',
  'Sân bay quốc tế Tân Sơn Nhất (TP. Hồ Chí Minh)',
  'Sân bay quốc tế Đà Nẵng',
  'Sân bay quốc tế Cam Ranh (Khánh Hòa)',
  'Sân bay quốc tế Phú Quốc',
  'Sân bay quốc tế Cát Bi (Hải Phòng)',
  'Sân bay quốc tế Vân Đồn (Quảng Ninh)',
  'Sân bay quốc tế Phú Bài (Huế)',
  'Sân bay quốc tế Cần Thơ',
  'Cửa khẩu quốc tế Hữu Nghị (Lạng Sơn)',
  'Cửa khẩu quốc tế Móng Cái (Quảng Ninh)',
  'Cửa khẩu quốc tế Lào Cai',
  'Cửa khẩu quốc tế Mộc Bài (Tây Ninh)',
  'Cửa khẩu quốc tế Lao Bảo (Quảng Trị)',
  'Cửa khẩu quốc tế Cầu Treo (Hà Tĩnh)',
  'Cửa khẩu quốc tế Tịnh Biên (An Giang)',
  'Cảng biển Hạ Long (Quảng Ninh)',
  'Cảng biển Chân Mây (Huế)',
];

export const ENTRY_PURPOSES = ['Du lịch', 'Thăm thân', 'Công tác', 'Hội nghị, hội thảo', 'Khác'];

export const PASSPORT_TYPES = ['Phổ thông', 'Ngoại giao', 'Công vụ', 'Khác'];

/** Giữ nhóm lựa chọn chuẩn: tránh cùng một ý gõ nhiều kiểu khi xuất danh sách. */
export const datalists = {
  province: VN_PROVINCES,
  checkpoint: VN_CHECKPOINTS,
  purpose: ENTRY_PURPOSES,
  passportType: PASSPORT_TYPES,
} as const;
export type DatalistKind = keyof typeof datalists;
