import type { TourRequest, TourRequestInput } from '../services/tour-requests.types';
import type { ParseResult } from '../services/tour-request-ai.types';

/** Giá trị form "Yêu cầu tour" (ô nhập là chuỗi; danh sách tỉnh là id). */
export interface TourRequestFormValues {
  requestCode: string;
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
}

const str = (v: number | string | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** Form sửa lấy từ yêu cầu; form mới từ trợ lý lấy từ bản nháp BE đã map id. */
export function initialValues(request?: TourRequest, parsed?: ParseResult): TourRequestFormValues {
  const d = parsed?.draft;
  const src = request ?? d;
  return {
    requestCode: request?.requestCode ?? '',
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
  };
}

const count = (value: string) => (value.trim() ? Number(value) : null);
const id = (value: string) => (value ? Number(value) : null);

export function guestError(v: TourRequestFormValues): string | undefined {
  return (count(v.adultCount) ?? 0) + (count(v.childCount) ?? 0) > 0 ? undefined : 'Nhập ít nhất một khách.';
}

export function datesError(v: TourRequestFormValues): string | undefined {
  return v.startDate && v.endDate && v.endDate < v.startDate
    ? 'Ngày về phải bằng hoặc sau ngày đi.'
    : undefined;
}

/**
 * Dữ liệu gửi `POST/PATCH /tour-requests`. Số đêm suy từ ngày đi/về. Tạo từ trợ lý thì kèm văn bản gốc và
 * kết quả tách để gợi ý chuyến và đo chất lượng về sau.
 */
export function toInput(
  v: TourRequestFormValues,
  partnerAgentId: number,
  source?: { text: string; parsed: ParseResult },
): TourRequestInput {
  const budget = v.budgetPerPerson.trim() ? Number(v.budgetPerPerson.replace(',', '.')) : null;
  const nights =
    v.startDate && v.endDate
      ? Math.round((Date.parse(v.endDate) - Date.parse(v.startDate)) / 86_400_000)
      : (source?.parsed.draft.nights ?? null);
  return {
    partnerAgentId,
    requestCode: v.requestCode.trim().toUpperCase(),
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
    ...(source && {
      sourceText: source.text,
      extraction: source.parsed.extraction as unknown as Record<string, unknown>,
    }),
  };
}
