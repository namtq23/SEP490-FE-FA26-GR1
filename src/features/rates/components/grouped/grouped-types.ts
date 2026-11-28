import type { Id, ISODate, ServiceType } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { SupplierSummary } from '@/features/suppliers/services/supplier-view.types';
import type { PricePeekTarget } from '../../hooks/use-price-peek';
import type { RateEntry } from '../../services/rate.types';
import type { CompareItem } from '../../utils/compare-board';

/** Ngữ cảnh chung của bảng "Theo NCC" (truyền xuống dòng NCC và dòng mục). */
export interface GroupedContext {
  /** Loại đang lọc; null = mọi loại (mỗi dòng NCC dùng loại của chính NCC đó). */
  type: ServiceType | null;
  useDate: ISODate;
  exchangeRate: number;
  /** Cột phân khúc theo thứ tự. */
  segments: MarketSegment[];
  /** Hồ sơ tóm tắt NCC (hạng, khu vực, khảo sát, HĐ hiện hành). */
  summaries: Map<Id, SupplierSummary>;
  regionName: (id?: Id) => string;
  starTierName: (id?: Id) => string;
  picked: CompareItem[];
  max: number;
  onToggle: (entry: RateEntry) => void;
  onPeek: (target: PricePeekTarget) => void;
}

/** Cột theo loại: PT đơn (KS) / Km phát sinh (xe); FOC (KS, nhà hàng, vé). Mọi loại → hiện cả hai cột. */
export function extraColumns(type: ServiceType | null) {
  if (!type) return { extra: 'PT đơn / Km', foc: true };
  return {
    extra: type === 'hotel' ? 'PT đơn' : type === 'vehicle' ? 'Km phát sinh' : null,
    foc: type === 'hotel' || type === 'restaurant' || type === 'attraction',
  };
}

/** Giá cột phụ của một ô: PT đơn (KS) hoặc đơn giá km phát sinh (xe); loại khác không có. */
export function extraValueOf(e: RateEntry) {
  return e.serviceType === 'hotel'
    ? e.singleSupplement
    : e.serviceType === 'vehicle'
      ? e.extraKmPrice
      : undefined;
}
