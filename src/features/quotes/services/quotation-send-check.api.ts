import { httpClient } from '@/lib/http-client';

/** UC-Q03 "Kiểm tra trước khi gửi" (BE: GET /quotations/:id/send-check, chỉ đọc). */

export interface SendCheckIssue {
  code: string;
  message: string;
  itemId?: number;
  itemName?: string;
  dayNumber?: number | null;
  data?: Record<string, number | null>;
}

export interface SendCheck {
  quotationId: number;
  /** false khi còn mục chặn: POST /send sẽ trả 422. */
  canSend: boolean;
  blockers: SendCheckIssue[];
  warnings: SendCheckIssue[];
  passes: { code: string; message: string }[];
}

export const getSendCheck = (id: string | number) =>
  httpClient.get<SendCheck>(`/quotations/${id}/send-check`);
