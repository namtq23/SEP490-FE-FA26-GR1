/**
 * Dữ liệu điền sẵn form báo giá khi mở từ "Tạo báo giá từ tour này" (UC-AI-01, spec BE-AIR §6.5):
 * `?tourRequestId&partnerId&startDate&paying&foc&segmentId&markup&children`. Giá trị sai bị bỏ qua (saler tự nhập).
 */
export interface QuotePrefill {
  tourRequestId: number | null;
  partnerId: number | undefined;
  startDate: string;
  paying: number | null;
  foc: number | null;
  segmentId: number | null;
  /** Markup tối thiểu của phân khúc — cùng giả định khi BE ước tính giá gợi ý. */
  markup: number | null;
  /** Số trẻ em của yêu cầu — không vào `paying` (giá trẻ em tính theo % giá đoàn). */
  children: number | null;
}

const positive = (v: string | null) => {
  const n = Number(v);
  return v && Number.isInteger(n) && n > 0 ? n : null;
};
const nonNegative = (v: string | null) => {
  const n = Number(v);
  return v !== null && v !== '' && Number.isInteger(n) && n >= 0 && n <= 10000 ? n : null;
};

export function readQuotePrefill(params: URLSearchParams): QuotePrefill {
  const date = params.get('startDate') ?? '';
  const markup = Number(params.get('markup'));
  return {
    tourRequestId: positive(params.get('tourRequestId')),
    partnerId: positive(params.get('partnerId')) ?? undefined,
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : '',
    paying: nonNegative(params.get('paying')),
    foc: nonNegative(params.get('foc')),
    segmentId: positive(params.get('segmentId')),
    markup: params.get('markup') && Number.isFinite(markup) && markup >= 0 && markup <= 1000 ? markup : null,
    children: positive(params.get('children')),
  };
}
