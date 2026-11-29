import type { TourRequest, TourRequestInput } from '../services/tour-requests.types';
import type { ParseResult } from '../services/tour-request-ai.types';
import { fromRows, itineraryOf, toRows, type ItineraryRow } from './request-itinerary';

/** Giá trị form "Yêu cầu tour" (ô nhập là chuỗi; danh sách tỉnh là id). */
export interface TourRequestFormValues {
  startDate: string;
  endDate: string;
  adultCount: string;
  childCount: string;
  guideCount: string;
  areaIds: number[];
  starTierId: string;
  marketSegmentId: string;
  budgetPerPerson: string;
  budgetCurrency: string;
  requirements: string;
  /** Lịch trình từng ngày khách gửi (khách sạn, điểm đi, bữa ăn). */
  itinerary: ItineraryRow[];
}

const str = (v: number | string | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** Form sửa lấy từ yêu cầu; form mới từ trợ lý lấy từ bản nháp BE đã map id. */
export function initialValues(request?: TourRequest, parsed?: ParseResult): TourRequestFormValues {
  const d = parsed?.draft;
  const src = request ?? d;
  return {
    startDate: str(src?.startDate),
    endDate: str(src?.endDate),
    adultCount: str(src?.adultCount),
    childCount: str(src?.childCount),
    guideCount: str(src?.guideCount),
    areaIds: src?.areaIds ?? [],
    starTierId: str(src?.starTierId),
    marketSegmentId: str(src?.marketSegmentId),
    budgetPerPerson: str(src?.budgetPerPerson),
    budgetCurrency: src?.budgetCurrency ?? 'USD',
    requirements: src?.requirements ?? '',
    itinerary: toRows(
      request ? itineraryOf(request.extraction) : (d?.itinerary ?? itineraryOf(parsed?.extraction)),
    ),
  };
}

const count = (value: string) => (value.trim() ? Number(value) : null);
const id = (value: string) => (value ? Number(value) : null);

/** Tối đa 100 người lớn và 100 trẻ em mỗi yêu cầu (PR #166). */
export const MAX_GUESTS_PER_TYPE = 100;

export function guestError(v: TourRequestFormValues): string | undefined {
  const adults = count(v.adultCount);
  const children = count(v.childCount);
  if ((adults ?? 0) + (children ?? 0) <= 0) return 'Nhập ít nhất một khách.';
  if ([adults, children].some((n) => n !== null && (n < 0 || n > MAX_GUESTS_PER_TYPE)))
    return `Số người lớn và trẻ em tối đa ${MAX_GUESTS_PER_TYPE} mỗi loại.`;
  return undefined;
}

/** Ô số khách: chỉ giữ chữ số, quá giới hạn thì về giới hạn. */
export function sanitizeGuests(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits && Number(digits) > MAX_GUESTS_PER_TYPE ? String(MAX_GUESTS_PER_TYPE) : digits;
}

export function datesError(v: TourRequestFormValues): string | undefined {
  return v.startDate && v.endDate && v.endDate < v.startDate
    ? 'Ngày về phải bằng hoặc sau ngày đi.'
    : undefined;
}

/**
 * Dữ liệu gửi `POST/PATCH /tour-requests`. Số đêm suy từ ngày đi/về. Tạo từ trợ lý thì kèm văn bản gốc và
 * kết quả tách để gợi ý chuyến và đo chất lượng về sau. Lịch trình khách gửi lưu ở `extraction.itinerary`
 * (giữ các trường khác của kết quả tách cũ — `prior` là extraction đang lưu khi sửa yêu cầu).
 */
export function toInput(
  v: TourRequestFormValues,
  partnerAgentId: number,
  source?: { text: string; parsed: ParseResult },
  prior?: Record<string, unknown> | null,
): TourRequestInput {
  const budget = v.budgetPerPerson.trim() ? Number(v.budgetPerPerson.replace(',', '.')) : null;
  const nights =
    v.startDate && v.endDate
      ? Math.round((Date.parse(v.endDate) - Date.parse(v.startDate)) / 86_400_000)
      : (source?.parsed.draft.nights ?? null);
  return {
    partnerAgentId,
    startDate: v.startDate || null,
    endDate: v.endDate || null,
    nights: nights !== null && nights >= 0 ? nights : null,
    adultCount: count(v.adultCount),
    childCount: count(v.childCount),
    guideCount: count(v.guideCount),
    areaIds: v.areaIds,
    starTierId: id(v.starTierId),
    marketSegmentId: id(v.marketSegmentId),
    budgetPerPerson: budget !== null && Number.isFinite(budget) ? budget : null,
    budgetCurrency: budget !== null ? v.budgetCurrency.trim().toUpperCase() || 'USD' : null,
    requirements: v.requirements.trim() || null,
    ...(source && { sourceText: source.text }),
    ...extractionInput(v, source, prior),
  };
}

function extractionInput(
  v: TourRequestFormValues,
  source: { parsed: ParseResult } | undefined,
  prior: Record<string, unknown> | null | undefined,
): Pick<TourRequestInput, 'extraction'> {
  const base = (source?.parsed.extraction as unknown as Record<string, unknown> | undefined) ?? prior ?? null;
  const itinerary = fromRows(v.itinerary);
  // Không có lịch trình cả trước lẫn sau → giữ đúng hành vi cũ (sửa tay không đụng tới extraction).
  if (!itinerary.length && !Array.isArray(base?.itinerary)) return source ? { extraction: base } : {};
  return { extraction: { ...(base ?? {}), itinerary } };
}
