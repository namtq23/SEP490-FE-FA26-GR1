import type { ISODate, Id } from '@/types/common';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { ContractAddendum } from '@/features/suppliers/services/contract.types';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { Supplier } from '@/features/suppliers/services/supplier.types';
import type { ApprovalHistory, PriceCell, PriceSheet } from './price-sheet.types';

/** Dòng danh sách bảng giá / hàng đợi duyệt. */
export interface PriceSheetRow {
  sheet: PriceSheet;
  supplierName: string;
  supplierCode: string;
  /** Nhãn đợt offer (`PL-02 · v3`) khi bảng giá thuộc phụ lục của HĐ nguyên tắc. */
  addendumLabel?: string;
  regionId: Id;
  contractCode: string;
  contractStatus: ContractView['status'];
  seasonName: string;
  progress: { filled: number; total: number };
  /** `direct` = giá visa/cảnh điểm nhập trực tiếp vào Kho giá (luôn Đã duyệt), không phải bảng giá theo HĐ/mùa. */
  origin?: 'direct';
  /** Trang nhập giá của dòng trực tiếp. */
  href?: string;
  /** Số giá gom trong dòng trực tiếp. */
  priceCount?: number;
}

/** Dữ liệu Trình nhập / Màn duyệt: ma trận + HĐ + mùa trước để gắn cờ lệch. */
export interface PriceSheetDetail {
  sheet: PriceSheet;
  supplier: Supplier;
  contract: ContractView;
  /** Đợt offer của HĐ nguyên tắc mà bảng giá này thuộc về; bỏ trống = bảng giá của chính HĐ. */
  addendum?: ContractAddendum;
  season: Season;
  items: ServiceItem[];
  /** Nhà hàng: đúng một cột giả "áp mọi thị trường" (utils/all-markets.ts). */
  segments: MarketSegment[];
  /** NCC ăn uống: địa chỉ nhà hàng, in dưới bảng "suất ăn gồm gì" như đầu tờ menu. */
  restaurantAddress?: string;
  cells: PriceCell[];
  /** Cùng NCC, mùa liền trước (Đã duyệt / Hết hiệu lực) — cờ lệch >20%. */
  previous: { sheet: PriceSheet; season: Season; cells: PriceCell[] } | null;
  history: ApprovalHistory[];
  /** Tên đầy đủ của người liên quan (người tạo, gửi, duyệt, trả, người trong lịch sử); 'system' = Hệ thống. */
  people: Record<Id, string>;
}

/** Nguồn cho "Sao chép từ mùa…": bảng cùng NCC, trừ Nháp. */
export interface CopySource {
  sheetId: Id;
  seasonId: Id;
  seasonName: string;
  /** HĐ của bảng nguồn — cho phép sao chép giữa các HĐ, miễn cùng NCC. */
  contractId: Id;
  contractCode: string;
  /** Nhãn phụ lục offer (`PL-02 · v3`) khi bảng nguồn thuộc một đợt offer của HĐ nguyên tắc. */
  addendumLabel?: string;
  version: number;
  status: PriceSheet['status'];
  cellCount: number;
}

/**
 * Một đợt offer của HĐ nguyên tắc: phụ lục + bảng giá của nó. Dùng để so sánh giá giữa các version
 * phụ lục trong cùng HĐ, thay vì phải tạo HĐ offer riêng (BE-PRC-29).
 */
export interface AddendumSheet {
  sheetId: Id;
  seasonId: Id;
  seasonName: string;
  version: number;
  addendumId: Id;
  addendumNumber: string;
  addendumKind: string;
  addendumVersion: number;
  validFrom: ISODate;
  validTo: ISODate;
  status: PriceSheet['status'];
  cellCount: number;
}
