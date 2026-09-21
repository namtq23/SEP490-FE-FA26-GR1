import type {
  NationalitySegment,
  Country,
  SegmentStats,
  LinkedServiceItem,
} from '../services/segment.types';

export const mockCountries: Country[] = [
  // Châu Âu & Bắc Mỹ
  { code: 'US', name: 'Hoa Kỳ', flagEmoji: '🇺🇸' },
  { code: 'FR', name: 'Pháp', flagEmoji: '🇫🇷' },
  { code: 'DE', name: 'Đức', flagEmoji: '🇩🇪' },
  { code: 'GB', name: 'Vương quốc Anh', flagEmoji: '🇬🇧' },
  { code: 'CA', name: 'Canada', flagEmoji: '🇨🇦' },
  { code: 'IT', name: 'Ý', flagEmoji: '🇮🇹' },
  { code: 'ES', name: 'Tây Ban Nha', flagEmoji: '🇪🇸' },
  { code: 'CH', name: 'Thụy Sĩ', flagEmoji: '🇨🇭' },
  { code: 'NL', name: 'Hà Lan', flagEmoji: '🇳🇱' },
  { code: 'BE', name: 'Bỉ', flagEmoji: '🇧🇪' },

  // Đông Bắc Á
  { code: 'KR', name: 'Hàn Quốc', flagEmoji: '🇰🇷' },
  { code: 'JP', name: 'Nhật Bản', flagEmoji: '🇯🇵' },
  { code: 'TW', name: 'Đài Loan', flagEmoji: '🇹🇼' },
  { code: 'CN', name: 'Trung Quốc', flagEmoji: '🇨🇳' },
  { code: 'HK', name: 'Hồng Kông', flagEmoji: '🇭🇰' },

  // Đông Nam Á & Nam Á
  { code: 'TH', name: 'Thái Lan', flagEmoji: '🇹🇭' },
  { code: 'SG', name: 'Singapore', flagEmoji: '🇸🇬' },
  { code: 'MY', name: 'Malaysia', flagEmoji: '🇲🇾' },
  { code: 'ID', name: 'Indonesia', flagEmoji: '🇮🇩' },
  { code: 'PH', name: 'Philippines', flagEmoji: '🇵🇭' },
  { code: 'IN', name: 'Ấn Độ', flagEmoji: '🇮🇳' },

  // Châu Đại Dương (Australasia)
  { code: 'AU', name: 'Úc', flagEmoji: '🇦🇺' },
  { code: 'NZ', name: 'New Zealand', flagEmoji: '🇳🇿' },

  // Nội địa
  { code: 'VN', name: 'Việt Nam', flagEmoji: '🇻🇳' },

  // Trung Đông
  { code: 'AE', name: 'Các Tiểu vương quốc Ả Rập (UAE)', flagEmoji: '🇦🇪' },
  { code: 'QA', name: 'Qatar', flagEmoji: '🇶🇦' },
  { code: 'SA', name: 'Ả Rập Xê Út', flagEmoji: '🇸🇦' },
  { code: 'KW', name: 'Kuwait', flagEmoji: '🇰🇼' },

  // Các nước khác có thể bổ sung
  { code: 'BR', name: 'Brazil', flagEmoji: '🇧🇷' },
  { code: 'MX', name: 'Mexico', flagEmoji: '🇲🇽' },
  { code: 'RU', name: 'Nga', flagEmoji: '🇷🇺' },
  { code: 'ZA', name: 'Nam Phi', flagEmoji: '🇿🇦' },
];

export const mockSegments: NationalitySegment[] = [
  {
    id: 'seg-eu-us',
    code: 'EU_US',
    name: 'Âu — Mỹ (Châu Âu & Bắc Mỹ)',
    internationalName: 'Western Inbound Markets (Europe & North America)',
    region: 'inbound_longhaul',
    countries: [
      { code: 'US', name: 'Hoa Kỳ', flagEmoji: '🇺🇸' },
      { code: 'FR', name: 'Pháp', flagEmoji: '🇫🇷' },
      { code: 'DE', name: 'Đức', flagEmoji: '🇩🇪' },
      { code: 'GB', name: 'Vương quốc Anh', flagEmoji: '🇬🇧' },
      { code: 'CA', name: 'Canada', flagEmoji: '🇨🇦' },
      { code: 'IT', name: 'Ý', flagEmoji: '🇮🇹' },
      { code: 'ES', name: 'Tây Ban Nha', flagEmoji: '🇪🇸' },
    ],
    description:
      'Thị trường Inbound chặng dài cao cấp. Yêu cầu dịch vụ tiêu chuẩn 4-5 sao quốc tế, lịch trình tour trải nghiệm văn hóa sâu sắc, booking window dài (trên 60 ngày).',
    badgeColor: '#3182ce', // Blue
    suggestedMarkupMin: 15,
    suggestedMarkupMax: 25,
    bookingWindowDaysAvg: 75,
    activePriceSheetsCount: 38,
    priority: 1,
    isActive: true,
    createdAt: '2025-01-10 09:00',
    updatedAt: '2026-03-15 14:20',
  },
  {
    id: 'seg-east-asia',
    code: 'EAST_ASIA',
    name: 'Đông Bắc Á (Hàn Quốc, Nhật, Đài Loan)',
    internationalName: 'East Asia Inbound Markets',
    region: 'inbound_shorthaul',
    countries: [
      { code: 'KR', name: 'Hàn Quốc', flagEmoji: '🇰🇷' },
      { code: 'JP', name: 'Nhật Bản', flagEmoji: '🇯🇵' },
      { code: 'TW', name: 'Đài Loan', flagEmoji: '🇹🇼' },
      { code: 'CN', name: 'Trung Quốc', flagEmoji: '🇨🇳' },
    ],
    description:
      'Thị trường trọng điểm lưu lượng lớn nhất của du lịch miền Trung & Phú Quốc. Thích hợp các resort biển, khách sạn golf và tour combo nghỉ dưỡng gia đình.',
    badgeColor: '#805ad5', // Purple
    suggestedMarkupMin: 10,
    suggestedMarkupMax: 18,
    bookingWindowDaysAvg: 35,
    activePriceSheetsCount: 46,
    priority: 2,
    isActive: true,
    createdAt: '2025-01-10 09:15',
    updatedAt: '2026-04-01 10:30',
  },
  {
    id: 'seg-sea-india',
    code: 'SEA_INDIA',
    name: 'Đông Nam Á & Ấn Độ',
    internationalName: 'Southeast Asia & South Asia',
    region: 'inbound_shorthaul',
    countries: [
      { code: 'TH', name: 'Thái Lan', flagEmoji: '🇹🇭' },
      { code: 'SG', name: 'Singapore', flagEmoji: '🇸🇬' },
      { code: 'MY', name: 'Malaysia', flagEmoji: '🇲🇾' },
      { code: 'ID', name: 'Indonesia', flagEmoji: '🇮🇩' },
      { code: 'IN', name: 'Ấn Độ', flagEmoji: '🇮🇳' },
      { code: 'PH', name: 'Philippines', flagEmoji: '🇵🇭' },
    ],
    description:
      'Thị trường tăng trưởng nhanh. Yêu cầu đặc thù về dịch vụ ẩm thực (Halal food, món chay Ấn Độ), tour mua sắm và các sự kiện tiệc cưới / MICE cao cấp.',
    badgeColor: '#dd6b20', // Orange
    suggestedMarkupMin: 8,
    suggestedMarkupMax: 16,
    bookingWindowDaysAvg: 25,
    activePriceSheetsCount: 29,
    priority: 3,
    isActive: true,
    createdAt: '2025-02-15 11:00',
    updatedAt: '2026-03-20 16:45',
  },
  {
    id: 'seg-anz',
    code: 'ANZ',
    name: 'Úc & New Zealand (Australasia)',
    internationalName: 'Australia & New Zealand Markets',
    region: 'inbound_longhaul',
    countries: [
      { code: 'AU', name: 'Úc', flagEmoji: '🇦🇺' },
      { code: 'NZ', name: 'New Zealand', flagEmoji: '🇳🇿' },
    ],
    description:
      'Khách du lịch chi tiêu cao, thời gian lưu trú trung bình 10-14 ngày. Thường du lịch tránh mùa đông từ tháng 6 đến tháng 9 tại các bãi biển miền Trung.',
    badgeColor: '#319795', // Teal
    suggestedMarkupMin: 12,
    suggestedMarkupMax: 20,
    bookingWindowDaysAvg: 60,
    activePriceSheetsCount: 22,
    priority: 4,
    isActive: true,
    createdAt: '2025-03-01 14:00',
    updatedAt: '2026-02-18 09:10',
  },
  {
    id: 'seg-domestic',
    code: 'DOMESTIC',
    name: 'Thị trường Nội địa (Việt Nam)',
    internationalName: 'Vietnam Domestic Travelers',
    region: 'domestic',
    countries: [{ code: 'VN', name: 'Việt Nam', flagEmoji: '🇻🇳' }],
    description:
      'Thị trường khách du lịch Việt Nam. Tập trung cao điểm hè (tháng 6-8) và các dịp Lễ Tết 30/4, Tết Nguyên đán. Yêu cầu chính sách trẻ em và phụ thu linh hoạt.',
    badgeColor: '#38a169', // Green
    suggestedMarkupMin: 5,
    suggestedMarkupMax: 12,
    bookingWindowDaysAvg: 14,
    activePriceSheetsCount: 52,
    priority: 5,
    isActive: true,
    createdAt: '2025-01-05 08:30',
    updatedAt: '2026-04-10 11:00',
  },
  {
    id: 'seg-middle-east',
    code: 'MIDDLE_EAST',
    name: 'Trung Đông & Thị trường VIP',
    internationalName: 'Middle East & Luxury FIT',
    region: 'emerging',
    countries: [
      { code: 'AE', name: 'Các Tiểu vương quốc Ả Rập (UAE)', flagEmoji: '🇦🇪' },
      { code: 'QA', name: 'Qatar', flagEmoji: '🇶🇦' },
      { code: 'SA', name: 'Ả Rập Xê Út', flagEmoji: '🇸🇦' },
      { code: 'KW', name: 'Kuwait', flagEmoji: '🇰🇼' },
    ],
    description:
      'Phân khúc khách gia đình siêu sang và VIP. Ưu tiên các căn biệt thự biển riêng tư (Pool Villa 3-4 phòng ngủ), dịch vụ quản gia và xe sang đón tiễn.',
    badgeColor: '#d69e2e', // Yellow Gold
    suggestedMarkupMin: 18,
    suggestedMarkupMax: 30,
    bookingWindowDaysAvg: 40,
    activePriceSheetsCount: 14,
    priority: 6,
    isActive: false, // Thử nghiệm tạm ngưng
    createdAt: '2025-08-20 15:30',
    updatedAt: '2026-04-02 17:15',
  },
];

export const mockSegmentStats: SegmentStats = {
  totalSegments: 6,
  activeSegments: 5,
  totalAssignedCountries: 24,
  unassignedPopularCountriesCount: 4,
};

export const mockLinkedServices: Record<string, LinkedServiceItem[]> = {
  'seg-eu-us': [
    {
      id: 'ls-01',
      serviceType: 'hotel',
      name: 'Furama Resort Đà Nẵng',
      location: 'Đà Nẵng',
      contractNumber: 'HD-2026/FURAMA-TRAVELERP',
      appliedSeason: 'Hè 2026 (Cao điểm)',
      validPeriod: '01/05/2026 — 31/08/2026',
    },
    {
      id: 'ls-02',
      serviceType: 'hotel',
      name: 'InterContinental Danang Sun Peninsula',
      location: 'Đà Nẵng',
      contractNumber: 'HD-2026/IHG-DANANG-02',
      appliedSeason: 'Hè 2026 (Cao điểm)',
      validPeriod: '01/06/2026 — 31/08/2026',
    },
    {
      id: 'ls-03',
      serviceType: 'hotel',
      name: 'Silk Path Hotel Hanoi',
      location: 'Hà Nội',
      contractNumber: 'HD-2026/SILKPATH-HN-12',
      appliedSeason: 'Hè 2026 (Thấp điểm inbound)',
      validPeriod: '01/05/2026 — 30/09/2026',
    },
  ],
  'seg-east-asia': [
    {
      id: 'ls-04',
      serviceType: 'hotel',
      name: 'Vinpearl Resort & Spa Phú Quốc',
      location: 'Phú Quốc',
      contractNumber: 'HD-2026/VINPEARL-PQ-08',
      appliedSeason: 'Hè 2026 (Cao điểm)',
      validPeriod: '15/05/2026 — 05/09/2026',
    },
    {
      id: 'ls-05',
      serviceType: 'hotel',
      name: 'Novotel Nha Trang',
      location: 'Nha Trang',
      contractNumber: 'HD-2026/ACCOR-NOVOTEL-NT',
      appliedSeason: 'Hè 2026 (Cao điểm)',
      validPeriod: '01/05/2026 — 30/06/2026',
    },
  ],
  'seg-domestic': [
    {
      id: 'ls-06',
      serviceType: 'hotel',
      name: 'FLC Grand Hotel Hạ Long',
      location: 'Hạ Long',
      contractNumber: 'HD-2026/FLC-HL-01',
      appliedSeason: 'Hè 2026 (Cao điểm)',
      validPeriod: '01/05/2026 — 31/08/2026',
    },
  ],
};
