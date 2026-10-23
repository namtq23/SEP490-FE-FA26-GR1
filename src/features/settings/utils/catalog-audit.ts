import { formatDate, formatSignedPercent } from '@/lib/format';
import type { DiffField } from '@/features/admin/utils/audit-diff';
import {
  EQUIVALENT_TIER_LABELS,
  type ContractKindItem,
  type MarketSegment,
  type Season,
  type StarTier,
} from '../services/catalog.types';
import { SEASON_TYPE_LABELS } from './season-utils';

/** Trường so khi ghi nhật ký danh mục nền. */
export const SEASON_FIELDS: DiffField<Season>[] = [
  { label: 'Tên', get: (s) => s.name },
  { label: 'Mã', get: (s) => s.code },
  { label: 'Loại', get: (s) => SEASON_TYPE_LABELS[s.type] },
  { label: 'Từ – đến', get: (s) => `${formatDate(s.startDate)} – ${formatDate(s.endDate)}` },
  { label: 'Ưu tiên', get: (s) => String(s.priority) },
  { label: 'Phụ thu mặc định', get: (s) => formatSignedPercent(s.defaultSurchargePct) },
];

export const SEGMENT_FIELDS: DiffField<MarketSegment>[] = [
  { label: 'Mã', get: (s) => s.code },
  { label: 'Tên', get: (s) => s.name },
  { label: 'Quốc gia', get: (s) => s.countries.join(', ') },
  { label: 'Markup gợi ý', get: (s) => `${s.markupMinPct}–${s.markupMaxPct}%` },
  { label: 'Quy tắc phụ thu', get: (s) => s.surchargeNote },
];

export const STAR_TIER_FIELDS: DiffField<StarTier>[] = [
  { label: 'Mã', get: (s) => s.code },
  { label: 'Tên', get: (s) => s.name },
  { label: 'Số sao', get: (s) => `${s.stars}★` },
  { label: 'Hạng tương đương', get: (s) => EQUIVALENT_TIER_LABELS[s.equivalentTier] },
];

export const CONTRACT_KIND_FIELDS: DiffField<ContractKindItem>[] = [
  { label: 'Mã', get: (k) => k.code },
  { label: 'Tên', get: (k) => k.name },
  { label: 'Mô tả', get: (k) => k.description },
  { label: 'Dùng cho', get: (k) => (k.isAddendum ? 'Phụ lục' : 'Hợp đồng độc lập') },
];
