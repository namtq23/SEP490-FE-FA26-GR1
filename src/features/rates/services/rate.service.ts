import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type { RateEntry, RateQuery, RateVersion } from './rate.types';
import { rateApi } from './rate.api';
import { rateMock } from './rate.mock';

/** Kho giá (CAP-9): ô của bảng Đã duyệt; tra cứu theo loại, khu vực, ngày dùng, phân khúc, hiệu lực. */
export interface RateService {
  search(query?: RateQuery): Promise<RateEntry[]>;
  /** Lấy các ô cụ thể (so sánh ≤3, thêm vào báo giá) — hiệu lực tính theo `useDate`. */
  getEntries(cellIds: Id[], useDate?: string): Promise<RateEntry[]>;
  /**
   * Mọi ô (mọi phân khúc, mọi mùa còn trong Kho giá) của các mục dịch vụ — bảng so sánh chọn ô
   * theo phân khúc và ngày dùng. Hiệu lực tính theo `useDate`.
   */
  itemRates(serviceItemIds: Id[], useDate?: string): Promise<RateEntry[]>;
  /** Lịch sử phiên bản bảng giá theo NCC. */
  versions(supplierId: Id): Promise<RateVersion[]>;
}

export const rateService: RateService = USE_MOCK ? rateMock : rateApi;
