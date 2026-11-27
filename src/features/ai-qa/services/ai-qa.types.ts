/**
 * Hỏi đáp tài liệu có trích nguồn (UC-AI-02, BE-AQA): kiểu dữ liệu theo hợp đồng API
 * `POST /ai/ask`, `GET /ai/conversations/:id`, `POST /ai/messages/:id/rating`, `GET /ai/sources/:type/:id/open`.
 */

export type AskIntent = 'POLICY' | 'PRICE_FACT' | 'VISA' | 'QUALITY' | 'OUT_OF_SCOPE';

/** Phạm vi câu hỏi; không gửi gì = toàn kho người dùng được xem. */
export interface AskScope {
  quotationId?: number;
  quotationItemId?: number;
  supplierId?: number;
  /** Ngày sử dụng dịch vụ (YYYY-MM-DD). */
  date?: string;
  includeExpired?: boolean;
}

export type CitationOpen =
  | { kind: 'DOCUMENT'; sourceType: string; sourceId: number; page: number | null }
  | { kind: 'PRICE'; servicePriceId: number }
  | { kind: 'RULE'; ruleId: number }
  | { kind: 'RECORD'; sourceType: string; sourceId: number };

export interface AskCitation {
  n: number;
  /** Loại nguồn nhúng (CONTRACT_DOC…) hoặc PRICE_REPOSITORY / PRICING_RULE (Kho giá, quy tắc giá). */
  sourceType: string;
  sourceId: number;
  chunkId: number | null;
  tool: string | null;
  title: string;
  page: number | null;
  quote: string;
  validTo: string | null;
  /** Đoạn đọc từ bản scan (OCR). */
  ocr: boolean;
  open: CitationOpen;
}

export interface AskResult {
  conversationId: number;
  messageId: number;
  intent: AskIntent;
  answer: string;
  notFound: boolean;
  confidence: number | null;
  citations: AskCitation[];
  /** `mayBeIncomplete` (hỏi chéo nhiều NCC), `unverifiedNumbers` (số tiền chưa đối chiếu được với nguồn),
   * `outsideValidity` (có nguồn hiệu lực ở khoảng khác ngày sử dụng). */
  warnings: string[];
  followUps: string[];
  suggestContact: { departmentCode: string; departmentName: string } | null;
  searched: { chunks: number; sources: Record<string, number> };
}

export interface AskInput {
  question: string;
  conversationId?: number | null;
  scope?: AskScope | null;
}

export type Rating = 1 | -1;

export interface OpenedSource {
  /** File gốc (HĐ / phụ lục / bảng giá); null với nguồn nằm trong app. */
  url: string | null;
  /** Màn hình tương ứng trong app, vd `/suppliers/3`. */
  path: string;
  page: number | null;
  mime: string | null;
}

/** Loại nguồn mở được qua `/ai/sources/:type/:id/open`; Kho giá / quy tắc mở bằng màn có sẵn. */
export const OPENABLE_SOURCE_TYPES = [
  'CONTRACT_DOC',
  'ADDENDUM_DOC',
  'PRICE_SHEET_DOC',
  'SERVICE_CONDITION',
  'SURVEY_NOTE',
  'FEEDBACK_COMMENT',
  'VISA_NOTE',
] as const;

export interface AiQaService {
  ask(input: AskInput): Promise<AskResult>;
  rate(messageId: number, body: { rating: Rating; comment?: string | null }): Promise<void>;
  openSource(sourceType: string, sourceId: number, page?: number | null): Promise<OpenedSource>;
}
