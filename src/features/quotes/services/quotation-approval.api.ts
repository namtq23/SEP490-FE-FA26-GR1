import { httpClient } from '@/lib/http-client';
import type { BackendQuotationHeader } from './quotation-list.api';

/** Duyệt báo giá tùy chọn (BE: /quotations/:id/approval/*). Thao tác ghi đi qua `executeQuotationCommand`. */
export type QuotationApprovalAction = 'SUBMIT' | 'WITHDRAW' | 'APPROVE' | 'REJECT' | 'RESET';

export interface QuotationApprovalEvent {
  id: number;
  /** RESET = hệ thống tự huỷ duyệt vì bản đã duyệt bị sửa. */
  action: QuotationApprovalAction;
  comment: string | null;
  actorId: number | null;
  actorName: string | null;
  at: string;
}

export const APPROVAL_ACTION_LABELS: Record<QuotationApprovalAction, string> = {
  SUBMIT: 'Gửi duyệt',
  WITHDRAW: 'Rút yêu cầu duyệt',
  APPROVE: 'Đã duyệt',
  REJECT: 'Trả về',
  RESET: 'Mất duyệt do sửa báo giá',
};

export const getQuotationApprovalHistory = (id: string | number) =>
  httpClient.get<QuotationApprovalEvent[]>(`/quotations/${id}/approval`);

/** Hàng chờ duyệt của Tổng quản: báo giá chưa gửi đang PENDING (BE lọc `approvalStatus`). */
export async function listPendingApprovalQuotations() {
  const page = await httpClient.get<{ data: BackendQuotationHeader[] }>('/quotations', {
    approvalStatus: 'PENDING',
    pageSize: 100,
  });
  return page.data;
}
