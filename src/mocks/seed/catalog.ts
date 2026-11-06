import type {
  ContractKindItem,
  MarketSegment,
  Region,
  Season,
  StarTier,
  VehicleRegion,
} from '@/features/settings/services/catalog.types';
import type { SurveyCriterion } from '@/features/surveys/services/survey.types';

/** Danh mục nền (mock-data.md): mã phân khúc thống nhất, mùa 2026-10 → 2027-06 + mùa cũ đã hết. */

export const SEED_REGIONS: Region[] = [
  { id: 'rg-hn', code: 'HN', name: 'Hà Nội' },
  { id: 'rg-hl', code: 'HL', name: 'Hạ Long' },
  { id: 'rg-sp', code: 'SP', name: 'Sapa' },
  { id: 'rg-dn', code: 'DN', name: 'Đà Nẵng' },
  { id: 'rg-ha', code: 'HA', name: 'Hội An' },
  { id: 'rg-nt', code: 'NT', name: 'Nha Trang' },
  { id: 'rg-pq', code: 'PQ', name: 'Phú Quốc' },
  { id: 'rg-hcm', code: 'HCM', name: 'TP.HCM' },
];

/** Vùng miền vận chuyển — cùng id với danh mục BE (101–103) để quy tắc lưu/khớp giống nhau. */
export const SEED_VEHICLE_REGIONS: VehicleRegion[] = [
  { id: '101', code: 'NORTH', name: 'Miền Bắc' },
  { id: '102', code: 'CENTRAL', name: 'Miền Trung' },
  { id: '103', code: 'SOUTH', name: 'Miền Nam' },
];

export const SEED_SEGMENTS: MarketSegment[] = [
  {
    id: 'seg-east-asia',
    code: 'EAST_ASIA',
    name: 'Đông Á',
    countries: ['CN', 'TW', 'HK', 'KR', 'JP'],
    markupMinPct: 12,
    markupMaxPct: 18,
    surchargeNote: 'No-shopping (CN, TW) cộng phụ phí hướng dẫn viên',
    sortOrder: 1,
  },
  {
    id: 'seg-eu-us',
    code: 'EU_US',
    name: 'Âu–Mỹ–Úc',
    countries: ['US', 'CA', 'GB', 'FR', 'DE', 'IT', 'ES', 'NL', 'AU', 'NZ'],
    markupMinPct: 15,
    markupMaxPct: 25,
    surchargeNote: 'Phụ thu phòng đơn tính theo giá chung',
    sortOrder: 2,
  },
  {
    id: 'seg-sea-dom',
    code: 'SEA_DOM',
    name: 'Đông Nam Á & Nội địa',
    countries: ['VN', 'SG', 'MY', 'TH', 'ID', 'PH'],
    markupMinPct: 8,
    markupMaxPct: 12,
    sortOrder: 3,
  },
  {
    id: 'seg-india-me',
    code: 'INDIA_ME',
    name: 'Ấn Độ & Trung Đông',
    countries: ['IN', 'AE', 'SA', 'QA', 'OM'],
    markupMinPct: 12,
    markupMaxPct: 20,
    surchargeNote: 'Suất ăn chay/halal không phụ thu',
    sortOrder: 4,
  },
];

export const SEED_SEASONS: Season[] = [
  {
    id: 'ss-td25',
    code: 'TD25',
    name: 'Thu–Đông 2025',
    type: 'off_peak',
    startDate: '2025-10-01',
    endDate: '2025-12-19',
    priority: 1,
    defaultSurchargePct: 0,
  },
  {
    id: 'ss-td26',
    code: 'TD26',
    name: 'Thu–Đông 2026',
    type: 'off_peak',
    startDate: '2026-10-01',
    endDate: '2026-12-19',
    priority: 1,
    defaultSurchargePct: 0,
  },
  {
    id: 'ss-tet27',
    code: 'TET27',
    name: 'Cao điểm Noel–Tết 2027',
    type: 'holiday',
    startDate: '2026-12-20',
    endDate: '2027-02-15',
    priority: 3,
    defaultSurchargePct: 20,
  },
  {
    id: 'ss-xuan27',
    code: 'XU27',
    name: 'Xuân 2027',
    type: 'shoulder',
    startDate: '2027-02-16',
    endDate: '2027-04-30',
    priority: 2,
    defaultSurchargePct: 0,
  },
  {
    id: 'ss-he27',
    code: 'HE27',
    name: 'Hè 2027',
    type: 'peak',
    startDate: '2027-05-01',
    endDate: '2027-08-31',
    priority: 2,
    defaultSurchargePct: 10,
  },
];

export const SEED_STAR_TIERS: StarTier[] = [
  { id: 'st-3', code: '3', name: '3★', stars: 3, equivalentTier: 'standard', sortOrder: 1 },
  { id: 'st-4', code: '4', name: '4★', stars: 4, equivalentTier: 'standard', sortOrder: 2 },
  {
    id: 'st-5i',
    code: '5_INTL',
    name: '5★ quốc tế',
    stars: 5,
    equivalentTier: 'international',
    sortOrder: 3,
  },
  { id: 'st-5l', code: '5_LOCAL', name: '5★ local', stars: 5, equivalentTier: 'local', sortOrder: 4 },
  {
    id: 'st-5n',
    code: '5_NEAR',
    name: '5★ gần ngưỡng',
    stars: 5,
    equivalentTier: 'near_threshold',
    sortOrder: 5,
  },
];

/**
 * Loại HĐ cấu hình được (Cấu hình › Loại hợp đồng) — khớp bảng `contract_kind` của BE.
 * `isAddendum` = loại dùng cho phụ lục gắn vào HĐ chính, không tạo HĐ riêng.
 */
export const SEED_CONTRACT_KINDS: ContractKindItem[] = [
  {
    id: 'ck-annual',
    code: 'ANNUAL',
    name: 'Hợp đồng năm',
    description: 'Áp dụng cả năm, giá cố định theo HĐ',
    isAddendum: false,
    sortOrder: 1,
  },
  {
    id: 'ck-seasonal',
    code: 'SEASONAL',
    name: 'Hợp đồng mùa',
    description: 'Chỉ áp dụng trong một mùa',
    isAddendum: false,
    sortOrder: 2,
  },
  {
    id: 'ck-principle',
    code: 'PRINCIPLE',
    name: 'Hợp đồng nguyên tắc',
    description: 'HĐ khung: thống nhất điều khoản, giá chốt bằng phụ lục offer',
    isAddendum: false,
    sortOrder: 3,
  },
  {
    id: 'ck-promotion',
    code: 'PROMOTION',
    name: 'Phụ lục ưu đãi',
    description: 'Phụ lục ưu đãi gắn với HĐ chính',
    isAddendum: true,
    sortOrder: 4,
  },
  {
    id: 'ck-offer',
    code: 'OFFER',
    name: 'Phụ lục offer',
    description: 'NCC chào giá ưu đãi cho một khoảng thời gian của HĐ nguyên tắc',
    isAddendum: true,
    sortOrder: 5,
  },
];

/** 8 tiêu chí khảo sát khách sạn, tổng trọng số 100 (dữ liệu mẫu, chỉnh được). */
export const SEED_SURVEY_CRITERIA: SurveyCriterion[] = [
  { id: 'crit-location', code: 'LOCATION', name: 'Vị trí', weight: 15, sortOrder: 1 },
  { id: 'crit-room', code: 'ROOM', name: 'Phòng', weight: 20, sortOrder: 2 },
  { id: 'crit-clean', code: 'CLEAN', name: 'Vệ sinh', weight: 15, sortOrder: 3 },
  { id: 'crit-service', code: 'SERVICE', name: 'Dịch vụ', weight: 15, sortOrder: 4 },
  { id: 'crit-breakfast', code: 'BREAKFAST', name: 'Ăn sáng', weight: 10, sortOrder: 5 },
  { id: 'crit-facility', code: 'FACILITY', name: 'Tiện ích', weight: 10, sortOrder: 6 },
  { id: 'crit-safety', code: 'SAFETY', name: 'An toàn', weight: 5, sortOrder: 7 },
  { id: 'crit-value', code: 'VALUE', name: 'Giá/chất lượng', weight: 10, sortOrder: 8 },
];
