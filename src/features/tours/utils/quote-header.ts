/** Kiểm tra phần đầu form "Tạo báo giá cho đoàn" (khớp giới hạn BE + DB, báo lỗi tiếng Việt). */
export type QuoteHeaderField =
  | 'partner'
  | 'segment'
  | 'startDate'
  | 'paying'
  | 'foc'
  | 'exchangeRate'
  | 'markupPercent'
  | 'singleRoomSupplement'
  | 'validUntil';
export type QuoteHeaderErrors = Partial<Record<QuoteHeaderField, string>>;

export interface QuoteHeaderInput {
  partnerId?: number;
  segmentId: number | null;
  startDate: string;
  paying: number | null;
  foc: number | null;
  exchangeRate: string;
  markupPercent: string;
  singleRoomSupplement: string;
  validUntil: string;
  /** Hôm nay (YYYY-MM-DD) — truyền vào để test được. */
  today: string;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAX_GUESTS = 10000;

/** Đọc số người dùng gõ: bỏ khoảng trắng, chấp nhận dấu phẩy thập phân; không phải số → NaN. */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;

export function validateQuoteHeader(v: QuoteHeaderInput): QuoteHeaderErrors {
  const e: QuoteHeaderErrors = {};
  if (!v.partnerId) e.partner = 'Chọn đối tác.';
  if (!v.segmentId) e.segment = 'Chọn thị trường khách.';
  if (!ISO.test(v.startDate)) e.startDate = 'Chọn ngày khởi hành.';
  else if (v.startDate < v.today) e.startDate = 'Ngày khởi hành phải từ hôm nay trở đi.';

  if (v.paying === null) e.paying = 'Nhập số khách trả tiền.';
  else if (!Number.isInteger(v.paying) || v.paying < 1) e.paying = 'Tối thiểu 1 khách trả tiền.';
  else if (v.paying > MAX_GUESTS) e.paying = `Tối đa ${MAX_GUESTS} khách.`;
  if (v.foc === null) e.foc = 'Nhập số FOC (0 nếu không có).';
  else if (!Number.isInteger(v.foc) || v.foc < 0) e.foc = 'FOC là số nguyên từ 0.';
  else if (v.foc > MAX_GUESTS) e.foc = `Tối đa ${MAX_GUESTS} khách.`;

  const rate = parseDecimal(v.exchangeRate);
  if (rate === null) e.exchangeRate = 'Nhập tỷ giá VND / USD.';
  else if (Number.isNaN(rate)) e.exchangeRate = 'Tỷ giá phải là số (vd 25400).';
  else if (rate <= 0) e.exchangeRate = 'Tỷ giá phải lớn hơn 0.';
  else if (rate < 1000)
    e.exchangeRate =
      'Tỷ giá quá nhỏ — 1 USD khoảng 25.000 VND; gõ số liền, không dùng dấu chấm phân cách nghìn.';
  else if (rate > 1_000_000) e.exchangeRate = 'Tỷ giá quá lớn — kiểm tra lại.';

  const markup = parseDecimal(v.markupPercent);
  if (markup === null) e.markupPercent = 'Nhập markup (%).';
  else if (Number.isNaN(markup)) e.markupPercent = 'Markup phải là số.';
  else if (markup < 0 || markup > 999) e.markupPercent = 'Markup từ 0 đến 999%.';

  const single = parseDecimal(v.singleRoomSupplement);
  if (single !== null) {
    if (Number.isNaN(single))
      e.singleRoomSupplement = 'Phụ thu phải là số (vd 45 hoặc 45.5), để trống nếu không có.';
    else if (single < 0) e.singleRoomSupplement = 'Phụ thu không được âm.';
    else if (decimals(single) > 2) e.singleRoomSupplement = 'Tối đa 2 chữ số thập phân.';
    else if (single > 100_000) e.singleRoomSupplement = 'Phụ thu quá lớn (tối đa 100.000 USD/khách).';
  }

  if (!ISO.test(v.validUntil)) e.validUntil = 'Chọn ngày hết hiệu lực.';
  else if (v.validUntil < v.today) e.validUntil = 'Hiệu lực phải từ hôm nay trở đi.';
  return e;
}
