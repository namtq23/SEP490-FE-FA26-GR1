/**
 * UC-AI-01 "Trợ lý tạo chuyến" — hợp đồng BE-AIR (`/ai/tour-requests/parse`, `/tour-requests/:id/ai/suggestions`).
 * Mọi kết quả chỉ là gợi ý: saler duyệt rồi lưu qua API yêu cầu tour / báo giá có sẵn.
 */

import type { RequestItineraryDay } from '../utils/request-itinerary';

/** Trường của kết quả tách có độ tin cậy (0–1) do model tự đánh giá. */
export type ConfidenceField =
  'partner' | 'dates' | 'guests' | 'destinations' | 'hotelStars' | 'budget' | 'market';

export interface TourRequestExtraction {
  language: string;
  partner: { nameMention: string | null; confidence: number };
  dates: {
    startDate: string | null;
    endDate: string | null;
    flexibleDays: number | null;
    evidence: string | null;
  };
  durationDays: number | null;
  nights: number | null;
  guests: { adults: number | null; children: number | null; guides: number | null; evidence: string | null };
  destinations: { mention: string; province: string | null; evidence: string | null }[];
  hotelStars: number | null;
  /** Lịch trình từng ngày khách gửi; BE cũ không có. */
  itinerary?: RequestItineraryDay[];
  budget: { amountPerPerson: number | null; currency: string | null; evidence: string | null };
  market: string | null;
  dietary: { type: string; count: number | null; note: string | null }[];
  noShopping: boolean | null;
  visaNeeded: boolean | null;
  otherRequests: string[];
  missing: string[];
  fieldConfidence: Partial<Record<ConfidenceField, number | null>>;
}

/** Dữ liệu điền form "Yêu cầu tour" (BE đã map tên → id bằng SQL, model không chọn id). */
export interface TourRequestDraft {
  partnerAgentId: number | null;
  startDate: string | null;
  endDate: string | null;
  nights: number | null;
  adultCount: number | null;
  childCount: number | null;
  guideCount: number | null;
  areaIds: number[];
  starTierId: number | null;
  marketSegmentId: number | null;
  budgetPerPerson: number | null;
  budgetCurrency: string | null;
  requirements: string | null;
  /** Lịch trình đã làm sạch (BE cũ không có — khi đó đọc từ extraction). */
  itinerary?: RequestItineraryDay[];
}

export interface ParseResult {
  extraction: TourRequestExtraction;
  mapped: {
    partnerCandidates: { id: number; code: string; name: string }[];
    areas: { mention: string; administrativeAreaId: number | null; name: string | null }[];
    marketSegmentId: number | null;
    starTierId: number | null;
  };
  draft: TourRequestDraft;
  warnings: string[];
}

/** File đối tác (PDF/Word) đọc thành Markdown (bước 1 của tải file) — saler xem/sửa rồi gửi parse. */
export interface DocumentMarkdownResult {
  fileName: string;
  /** Loại file BE nhận theo nội dung. */
  kind: 'PDF' | 'DOC' | 'DOCX';
  /** Mỗi trang một mục "## Trang n"; trang ảnh ghi "(đọc từ ảnh)". */
  markdown: string;
  pages: number;
  textPages: number[];
  /** Trang ảnh AI đọc ra chữ. */
  ocrPages: number[];
  /** Trang ảnh không có chữ có nghĩa (ảnh phong cảnh…). */
  emptyPages: number[];
  /** Trang ảnh chưa đọc (quá số trang, lỗi, hết hạn mức). */
  skippedPages: number[];
  warnings: string[];
  /** Lấy lại kết quả đọc trước đó, không tốn AI. */
  cached: boolean;
}

export type ScorePart = 'area' | 'days' | 'stars' | 'market' | 'semantic';

export interface SuggestionEstimate {
  pricePerPerson: number;
  currency: string;
  paying: number | null;
  foc: number | null;
  missingPriceCount: number;
  /** null = không so được (chưa có ngân sách hoặc khác tiền tệ). */
  withinBudget: boolean | null;
  budgetGap: number | null;
}

export interface SuggestionCandidate {
  tourId: number;
  name: string;
  kind: 'TEMPLATE' | 'CONFIRMED_PROGRAM';
  rank: number;
  score: number;
  scoreParts: Record<ScorePart, number> & { feedback?: number };
  estimate: SuggestionEstimate | null;
  estimateError?: string | null;
  /** null khi model lỗi / hết hạn mức — thứ hạng và giá vẫn đúng. */
  reason: string | null;
  differences: string[];
  confirmedCount: number;
  marketFit?: {
    value: number;
    normalized: number;
    confidence: 'STRONG' | 'MODERATE' | 'WEAK';
    groupCount: number;
    marketSegment?: { id: number; name: string } | null;
  };
  marketNote?: string | null;
  risks?: {
    target: { name: string };
    aspect: string;
    score: number;
    groupCount: number;
    feedbackIds: number[];
    quotes?: { feedbackId: number; quotationId: number; quote: string; quoteVi: string | null }[];
  }[];
  strengths?: {
    target: { name: string };
    aspect: string;
    score: number;
    groupCount: number;
    feedbackIds: number[];
    quotes?: { feedbackId: number; quotationId: number; quote: string; quoteVi: string | null }[];
  }[];
  crossMarket?: { marketSegment: { id: number; name: string }; normalized: number; groupCount: number }[];
  /** Thao tác SWAP_RESOURCE BE gắn sẵn cho rủi ro thay được (§8.2); có thì hiện "Xem bản đã chỉnh". */
  fixes?: {
    op: string;
    day: number;
    from: { type: string; id: number; name?: string };
    to: { type: string; id: number; name?: string; tags?: string[] };
    meals?: string[];
    reason: string;
    feedbackIds: number[];
  }[];
  recommendFixed?: boolean;
  scoreIfFixed?: number;
}

export interface SuggestionsResult {
  requestId: number;
  computedAt: string;
  candidates: SuggestionCandidate[];
  excluded: { tooFewMatches: boolean; note: string | null };
}

export interface TourRequestAiService {
  parse: (input: { text: string; partnerAgentId?: number | null }) => Promise<ParseResult>;
  /** File PDF/Word ≤ 30 MB gửi base64 → Markdown: PDF trang chữ lấy thẳng, trang ảnh AI đọc; Word lấy chữ + bảng. */
  documentToMarkdown: (input: { fileName: string; contentBase64: string }) => Promise<DocumentMarkdownResult>;
  /** Tính (hoặc dùng bản lưu nếu `refresh` = false và yêu cầu chưa sửa). Cần quyền lập báo giá. */
  suggest: (requestId: number, body?: { refresh?: boolean; limit?: number }) => Promise<SuggestionsResult>;
  /** Chỉ đọc bản đã lưu, không gọi model. */
  saved: (requestId: number) => Promise<SuggestionsResult>;
  accept: (requestId: number, tourId: number) => Promise<void>;
}
