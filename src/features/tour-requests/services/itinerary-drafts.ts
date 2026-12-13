import { httpClient } from '@/lib/http-client';
export interface ItineraryDraft {
  id: number;
  mode: 'FROM_CUSTOMER' | 'FROM_TEMPLATE' | 'COMPOSE';
  stale: boolean;
  appliedTourId?: number | null;
  score: number;
  scoreParts: Record<string, number>;
  estimate: {
    pricePerPerson: number | null;
    currency: string | null;
    missingPriceCount: number;
    withinBudget: boolean | null;
    /** Lý do không ước được giá (vd nháp còn lỗi cứng); null khi đã ước được. */
    error?: string | null;
  } | null;
  plan: {
    title: string;
    days: {
      dayNumber: number;
      title: string;
      description: string;
      /** `ref` khớp `violations[].ref` để gắn lỗi vào đúng dòng; `kind` là loại dịch vụ. */
      items: { name: string; source: string; note?: string; meals?: string[]; ref?: string; kind?: string }[];
      why?: { text: string; feedbackIds: number[] }[];
    }[];
    assumptions: string[];
    openQuestions: string[];
  };
  ops: {
    opId: string;
    source: string;
    reason?: string;
    op: string;
    preselected?: boolean;
    /** Ngày bị đổi và dịch vụ thay vào (BE gửi kèm, dùng để hai thao tác giống lý do vẫn phân biệt được). */
    day?: number;
    to?: { name?: string } | null;
  }[];
  /** Lỗi/cảnh báo có `day` (+ `ref` của dòng dịch vụ) khi BE biết chỗ bị lỗi. */
  violations: DraftIssue[];
  warnings: DraftIssue[];
}
export interface DraftIssue {
  code: string;
  message: string;
  day?: number;
  ref?: string;
}
const path = (id: number) => '/tour-requests/' + id + '/ai/drafts';
/** Nháp trong danh sách đã lưu; `violations` là lỗi cứng (còn lỗi thì không tạo được lịch trình). */
export type SavedDraft = Pick<ItineraryDraft, 'id' | 'stale'> & Partial<Pick<ItineraryDraft, 'violations'>>;

export const itineraryDrafts = {
  /** compose: ghép từ ngày mẫu (BE-AIT-11), không cần tour gốc. */
  create: (id: number, baseTourId?: number, compose = false) =>
    httpClient.postWithTimeout<ItineraryDraft>(
      path(id),
      {
        mode: compose ? 'COMPOSE' : baseTourId ? 'FROM_TEMPLATE' : 'FROM_CUSTOMER',
        baseTourId,
        applyFixes: true,
      },
      60000,
    ),
  list: (id: number) => httpClient.get<SavedDraft[]>(path(id)),
  get: (id: number, draftId: number) => httpClient.get<ItineraryDraft>(path(id) + '/' + draftId),
  apply: (id: number, d: ItineraryDraft, opIds: string[], confirmStale: boolean) =>
    httpClient.post<{ tourId: number }>(path(id) + '/' + d.id + '/apply', {
      ...(d.mode === 'FROM_TEMPLATE' ? { opIds } : { applyPlan: true }),
      confirmStale,
    }),
};
