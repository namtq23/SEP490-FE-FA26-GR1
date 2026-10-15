import type { Id } from '@/types/common';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { Supplier } from '@/features/suppliers/services/supplier.types';
import type { ApprovalHistory, PriceCell, PriceSheet } from './price-sheet.types';

/** Dòng danh sách bảng giá / hàng đợi duyệt. */
export interface PriceSheetRow {
  sheet: PriceSheet;
  supplierName: string;
  supplierCode: string;
  regionId: Id;
  contractCode: string;
  contractStatus: ContractView['status'];
  seasonName: string;
  progress: { filled: number; total: number };
}

/** Dữ liệu Trình nhập / Màn duyệt: ma trận + HĐ + mùa trước để gắn cờ lệch. */
export interface PriceSheetDetail {
  sheet: PriceSheet;
  supplier: Supplier;
  contract: ContractView;
  season: Season;
  items: ServiceItem[];
  segments: MarketSegment[];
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
  version: number;
  status: PriceSheet['status'];
  cellCount: number;
}
