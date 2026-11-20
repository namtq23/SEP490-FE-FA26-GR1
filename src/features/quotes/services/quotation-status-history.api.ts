import { httpClient } from '@/lib/http-client';

/** Một lần đổi trạng thái báo giá (GET /quotations/:id/status-history, mới nhất trước). */
export interface QuotationStatusEvent {
  id: number;
  /** null = lúc tạo báo giá. */
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  changedBy: number | null;
  changedByName: string | null;
  changedAt: string;
}

/** Nguồn duy nhất giữ lại mọi lý do đã nhập — `quotation.status_reason` chỉ giữ lý do hiện tại. */
export function getQuotationStatusHistory(id: string) {
  return httpClient.get<QuotationStatusEvent[]>(
    `/quotations/${encodeURIComponent(id)}/status-history`,
  );
}
