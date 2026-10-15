import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type { CopySource, PriceSheetDetail, PriceSheetRow } from './price-sheet-view.types';
import type {
  ApprovalHistory,
  CreatePriceSheetInput,
  PriceCell,
  PriceCellPatch,
  PriceSheet,
  PriceSheetFilter,
} from './price-sheet.types';
import { priceSheetApi } from './price-sheet.api';
import { priceSheetMock } from './price-sheet.mock';

/** Ghi chú cho lịch sử khi lưu ô (sao chép mùa, nhập Excel, dán khối). */
export interface SaveCellsMeta {
  action: 'edited' | 'copied' | 'imported';
  sourceSeasonId?: Id;
  percent?: number;
}

/** Nhập bảng giá (CAP-6, 7): Nháp → Chờ duyệt (khoá); sửa bảng Đã duyệt = phiên bản mới. */
export interface PriceSheetService {
  list(filter?: PriceSheetFilter): Promise<PriceSheetRow[]>;
  get(id: Id): Promise<PriceSheetDetail>;
  create(input: CreatePriceSheetInput): Promise<PriceSheet>;
  saveCells(sheetId: Id, patches: PriceCellPatch[], meta?: SaveCellsMeta): Promise<PriceCell[]>;
  submit(sheetId: Id): Promise<PriceSheet>;
  createNewVersion(sheetId: Id): Promise<PriceSheet>;
  listCopySources(sheetId: Id): Promise<CopySource[]>;
  getSourceCells(sheetId: Id): Promise<PriceCell[]>;
  history(sheetId: Id): Promise<ApprovalHistory[]>;
}

export const priceSheetService: PriceSheetService = USE_MOCK ? priceSheetMock : priceSheetApi;
