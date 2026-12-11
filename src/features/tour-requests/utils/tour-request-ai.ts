import { HttpError } from '@/lib/http-client';
import { payingGuestsFromRequest } from '@/features/quotes/utils/child-pricing';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { TourRequest } from '../services/tour-requests.types';
import type { ConfidenceField, ScorePart, TourRequestExtraction } from '../services/tour-request-ai.types';

/** Spec BE-AIR §10: trường có độ tin cậy dưới ngưỡng này được tô vàng để saler kiểm lại. */
export const LOW_CONFIDENCE = 0.7;
/** FOC 1 khách mỗi 15 khách trả tiền — giống BE khi ước tính giá gợi ý. */
export const FOC_EVERY = 15;

export const focFor = (paying: number) => Math.floor(Math.max(0, paying) / FOC_EVERY);

/**
 * Số người của yêu cầu là tổng cả đoàn, đã gồm FOC (quyết định 10/12/2026), giống BE `splitGroup`:
 * FOC = floor(tổng / 16). Ví dụ 20 → 19 + 1, 32 → 30 + 2, 15 → 15 + 0.
 */
export function splitGroup(total: number): { paying: number; foc: number } {
  const people = Math.max(0, total);
  const foc = Math.floor(people / (FOC_EVERY + 1));
  return { paying: people - foc, foc };
}

export const SCORE_PART_LABEL: Record<ScorePart, string> = {
  area: 'Khu vực',
  days: 'Số ngày',
  stars: 'Hạng KS',
  market: 'Thị trường',
  semantic: 'Nội dung',
};
/** Trọng số điểm của BE (spec §6.3) — hiện để saler hiểu vì sao tour đứng đầu. */
export const SCORE_PART_WEIGHT: Record<ScorePart, number> = {
  area: 0.35,
  days: 0.15,
  stars: 0.1,
  market: 0.15,
  semantic: 0.25,
};

export interface FieldHint {
  /** Độ tin cậy dưới ngưỡng (hoặc model không chắc) → tô vàng. */
  low: boolean;
  /** Đoạn trích văn bản gốc làm căn cứ, hiện khi rê chuột. */
  evidence: string | null;
}

/** Gợi ý cho từng nhóm trường của form từ kết quả tách. */
export function fieldHint(x: TourRequestExtraction | null | undefined, field: ConfidenceField): FieldHint {
  if (!x) return { low: false, evidence: null };
  const c = x.fieldConfidence?.[field];
  const evidence =
    field === 'dates'
      ? x.dates.evidence
      : field === 'guests'
        ? x.guests.evidence
        : field === 'budget'
          ? x.budget.evidence
          : field === 'destinations'
            ? x.destinations
                .map((d) => d.evidence || d.mention)
                .filter((v, i, all) => !!v && all.indexOf(v) === i)
                .join(' · ') || null
            : field === 'partner'
              ? x.partner.nameMention
              : null;
  return { low: typeof c === 'number' && c < LOW_CONFIDENCE, evidence };
}

/** Câu báo lỗi trợ lý AI cho saler; mọi trường hợp đều còn đường nhập tay. */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 503) return 'Trợ lý AI chưa bật. Bạn vẫn nhập tay được như bình thường.';
    if (error.status === 429) return 'Đã dùng hết hạn mức AI hôm nay. Thử lại ngày mai hoặc nhập tay.';
    if (error.status === 502) return 'Không đọc được yêu cầu, hãy nhập tay.';
    return error.message;
  }
  return error instanceof Error ? error.message : 'Chưa thực hiện được — thử lại.';
}

/**
 * Markup điền sẵn cho báo giá từ yêu cầu: markup tối thiểu của thị trường. Thị trường chưa đặt markup tối thiểu
 * thì trả null để form giữ markup mặc định, không điền 0.
 */
export function requestMarkup(
  segments: Pick<MarketSegment, 'id' | 'markupMinPct' | 'markupMinUnset'>[] | undefined,
  segmentId: number | null | undefined,
): number | null {
  const g = segments?.find((x) => Number(x.id) === segmentId);
  return g && !g.markupMinUnset ? g.markupMinPct : null;
}

/**
 * Link "Tạo báo giá từ tour này" (spec §6.5): mở form báo giá của tour, điền sẵn đối tác, ngày đi, số khách
 * trả tiền và FOC tách từ tổng số người (`splitGroup`), phân khúc và markup tối thiểu của phân khúc (cùng giả định BE dùng khi ước tính giá).
 */
export function quoteHref(r: TourRequest, tourId: number, markupPercent?: number | null): string {
  // Chính sách trẻ em: báo giá chỉ tính khách (người lớn); trẻ em báo theo % giá đoàn, không vào số khách.
  const { paying, foc } = splitGroup(payingGuestsFromRequest(r.adultCount));
  const children = Math.max(0, r.childCount ?? 0);
  const p = new URLSearchParams({ tourRequestId: String(r.id), partnerId: String(r.partnerAgentId) });
  if (r.startDate) p.set('startDate', r.startDate);
  if (paying > 0) {
    p.set('paying', String(paying));
    p.set('foc', String(foc));
  }
  if (children > 0) p.set('children', String(children));
  if (r.marketSegmentId) p.set('segmentId', String(r.marketSegmentId));
  if (markupPercent !== null && markupPercent !== undefined) p.set('markup', String(markupPercent));
  return `/tours/${tourId}/quotation/new?${p}`;
}

/** Số đêm từ ngày đi/về (null nếu thiếu hoặc sai thứ tự). */
export function nightsBetween(start: string, end: string): number | null {
  if (!start || !end) return null;
  const n = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
