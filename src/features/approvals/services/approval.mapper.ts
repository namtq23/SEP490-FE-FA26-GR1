import {
  toPriceSheetRow,
  type ApiPriceSheetListItem,
} from '@/features/price-sheets/services/price-sheet.mapper';
import type { ApprovalQueueRow } from './approval.service';

/** Dòng hàng đợi duyệt (`ApprovalQueueRowSchema` của BE) — mở rộng `PriceSheetListItem`. */
export interface ApiApprovalQueueRow extends ApiPriceSheetListItem {
  submitterName: string;
  conflictCount: number;
}

export function toApprovalQueueRow(r: ApiApprovalQueueRow): ApprovalQueueRow {
  return {
    ...toPriceSheetRow(r),
    submitterName: r.submitterName,
    conflictCount: r.conflictCount,
  };
}
