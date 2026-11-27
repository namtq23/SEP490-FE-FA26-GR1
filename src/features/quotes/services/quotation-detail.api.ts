import { httpClient } from '@/lib/http-client';
import { toQuotationRow, type BackendQuotationHeader } from './quotation-list.api';
import type { Quotation } from './quotation.types';

export interface BackendQuotationItem {
  sourceUnitPrice?: number | null;
  sourceCurrencyCode?: string | null;
  conversionRate?: number | null;
  tourItemId?: number | null;
  servicePriceId?: number | null;
  dayNumber?: number | null;
  serviceCategory?: string | null;
  /** Bữa dịch vụ đảm nhận: B sáng, L trưa, D tối (UC-T03). */
  meals?: string[];
  supplierId?: number | null;
  supplierName?: string | null;
  /** Tên NCC EN / 中文 (bản gửi khách song ngữ). */
  supplierNameEn?: string | null;
  supplierNameZh?: string | null;
  /** Tên dịch vụ EN / 中文; null = chưa có bản dịch → in tiếng Việt. */
  nameEn?: string | null;
  nameZh?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  contractNumber?: string | null;
  contractValidTo?: string | null;
  id: number;
  itemOrder: number;
  name: string;
  description: string | null;
  quantity: number;
  unit: string;
  occurrenceCount: number;
  supplierFocQuantity: number;
  costQuantity: number;
  saleQuantity: number;
  /** Giá vốn/đv sau quy tắc giá (BE tính). */
  costUnitPrice: number;
  /** Giá vốn/đv trước quy tắc giá. Thiếu ở dữ liệu BE cũ → dùng costUnitPrice. */
  baseCostUnitPrice?: number;
  markupPercent?: number | null;
  /** AUTO = giá bán theo quy tắc; MANUAL = Sale nhập. */
  salePriceMode?: 'AUTO' | 'MANUAL';
  focMode?: 'AUTO' | 'MANUAL';
  adjustmentCount?: number;
  unitPrice: number;
  costTotalAmount: number | null;
  totalAmount: number | null;
  priceSource: 'REPOSITORY' | 'ESTIMATE' | 'REQUESTED';
  isApplied: boolean;
  optionIds: number[];
  /** #175 (BE 0053): lựa chọn tương đương cùng hạng, cùng giá — in "X hoặc Y hoặc tương đương". BE cũ: thiếu. */
  alternatives?: string[];
  /** E1-06 (BE 0045): số phòng đơn của dòng lưu trú; phụ thu tự tính, cộng vào tổng báo giá. */
  singleRoomCount?: number;
  /** Phụ thu phòng đơn NET và bán / phòng / đêm (bán = NET × (1 + markup chung)). */
  singleSupplementCost?: number;
  singleSupplementPrice?: number;
  /** Tổng phụ thu phòng đơn của dòng do Sale nhập tay; null = tự tính. */
  singleSupplementOverride?: number | null;
  singleSupplementCostTotal?: number | null;
  singleSupplementTotal?: number | null;
}

export interface BackendQuotationOption {
  id: number;
  code: string;
  name: string;
  isSelected: boolean;
  itemIds: number[];
  totalCostAmount: number;
  totalAmount: number;
  pricePerPerson: number;
}

/** Stored server contract; pricing and quantity totals are authoritative. */
export interface BackendQuotationDetail extends BackendQuotationHeader {
  versionReason?: string | null;
  sourceTourId?: number | null;
  /** Mốc "đặt trước N ngày" của quy tắc giá (ngày tạo bản gốc). */
  pricingDate?: string;
  unpricedItemIds?: number[];
  invalidPriceItemIds?: number[];
  itinerary?: {
    dayNumber: number;
    title: string | null;
    description: string | null;
    administrativeAreaId?: number | null;
    areaName?: string | null;
    nights?: number;
  }[];
  validUntil: string;
  items: BackendQuotationItem[];
  options: BackendQuotationOption[];
  dailyTotals: {
    dayNumber: number | null;
    title: string | null;
    totalCostAmount: number;
    totalAmount: number;
  }[];
  paxTiers: { minPayingGuests: number; maxPayingGuests: number }[];
  terms: { termType: string; content: string; languageCode: string }[];
}

export function toQuotationDetail(raw: BackendQuotationDetail): Quotation {
  if (
    !raw ||
    !Number.isInteger(raw.createdBy) ||
    raw.createdBy <= 0 ||
    !Array.isArray(raw.items) ||
    !Array.isArray(raw.options) ||
    !Array.isArray(raw.dailyTotals) ||
    !Array.isArray(raw.paxTiers) ||
    !Array.isArray(raw.terms)
  ) {
    throw new Error('Dữ liệu chi tiết báo giá trả về không đúng định dạng.');
  }
  const { quote } = toQuotationRow(raw);
  return {
    ...quote,
    paxTiers: raw.paxTiers.map((t) => ({ min: t.minPayingGuests, max: t.maxPayingGuests })),
    // The read view consumes the original contract, never inventing day/type/snapshot metadata.
    apiDetail: raw,
  };
}

export async function getQuotationDetail(id: string): Promise<Quotation> {
  return toQuotationDetail(await httpClient.get<BackendQuotationDetail>(`/quotations/${id}`));
}
