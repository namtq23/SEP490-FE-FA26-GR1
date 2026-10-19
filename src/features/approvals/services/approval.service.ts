import { USE_MOCK } from '@/lib/config';
import type { Id, ISODate, ServiceType } from '@/types/common';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import type { PriceSheet, ReturnReason } from '@/features/price-sheets/services/price-sheet.types';
import { approvalApi } from './approval.api';
import { approvalMock } from './approval.mock';

export interface ApprovalQueueFilter {
  serviceTypes?: ServiceType[];
}

/** Dòng hàng đợi duyệt: thêm người gửi và số ô có cờ lệch (lệch >20% / offer > giá chung). */
export interface ApprovalQueueRow extends PriceSheetRow {
  submitterName: string;
  conflictCount: number;
}

export interface ApproveInput {
  /** Mặc định HĐ ∩ mùa; chỉ sửa trong khoảng đó. */
  effectiveFrom: ISODate;
  effectiveTo: ISODate;
  note?: string;
}

export interface ReturnInput {
  reason: ReturnReason;
  /** Bắt buộc. */
  note: string;
  flaggedCellIds: Id[];
}

/** Duyệt bảng giá (CAP-8). Bảng Chờ duyệt sắp theo thời gian chờ (lâu nhất trước). */
export interface ApprovalService {
  queue(filter?: ApprovalQueueFilter): Promise<ApprovalQueueRow[]>;
  approve(sheetId: Id, input: ApproveInput): Promise<PriceSheet>;
  returnSheet(sheetId: Id, input: ReturnInput): Promise<PriceSheet>;
}

export const approvalService: ApprovalService = USE_MOCK ? approvalMock : approvalApi;
