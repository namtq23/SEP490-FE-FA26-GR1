import type { Id, ISODate, ServiceType } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { SupplierSummary } from '@/features/suppliers/services/supplier-view.types';
import type { PricePeekTarget } from '../../hooks/use-price-peek';
import type { RateEntry } from '../../services/rate.types';
import type { CompareItem } from '../../utils/compare-board';

/** Ngữ cảnh chung của bảng "Theo NCC" (truyền xuống dòng NCC và dòng mục). */
export interface GroupedContext {
  type: ServiceType;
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

/** Cột theo loại: PT đơn (KS) / Km phát sinh (xe); FOC (KS, nhà hàng, vé). */
export function extraColumns(type: ServiceType) {
  return {
    extra: type === 'hotel' ? 'PT đơn' : type === 'vehicle' ? 'Km phát sinh' : null,
    foc: type === 'hotel' || type === 'restaurant' || type === 'attraction',
  };
}
