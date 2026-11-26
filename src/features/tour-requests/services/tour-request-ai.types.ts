/**
 * UC-AI-01 "Trợ lý tạo chuyến" — hợp đồng BE-AIR (`/ai/tour-requests/parse`, `/tour-requests/:id/ai/suggestions`).
 * Mọi kết quả chỉ là gợi ý: saler duyệt rồi lưu qua API yêu cầu tour / báo giá có sẵn.
 */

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

/** Kết quả đọc file PDF đối tác: như parse + chữ đã đọc và các trang AI đã dùng. */
export interface ParseFileResult extends ParseResult {
  /** Chữ lấy từ PDF — lưu làm sourceText của yêu cầu. */
  text: string;
  source: {
    fileName: string;
    pages: number;
    textPages: number[];
    /** Trang scan AI đọc từ ảnh. */
    imagePages: number[];
    /** Trang chỉ có ảnh bị bỏ qua. */
    skippedPages: number[];
    truncated: boolean;
  };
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
  scoreParts: Record<ScorePart, number>;
  estimate: SuggestionEstimate | null;
  estimateError?: string | null;
  /** null khi model lỗi / hết hạn mức — thứ hạng và giá vẫn đúng. */
  reason: string | null;
  differences: string[];
  confirmedCount: number;
}

export interface SuggestionsResult {
  requestId: number;
  computedAt: string;
  candidates: SuggestionCandidate[];
  excluded: { tooFewMatches: boolean; note: string | null };
}

export interface TourRequestAiService {
  parse: (input: { text: string; partnerAgentId?: number | null }) => Promise<ParseResult>;
  /** File PDF ≤ 10 MB gửi base64; BE lấy chữ, PDF scan thì AI đọc ảnh vài trang đầu. */
  parseFile: (input: {
    fileName: string;
    contentBase64: string;
    partnerAgentId?: number | null;
  }) => Promise<ParseFileResult>;
  /** Tính (hoặc dùng bản lưu nếu `refresh` = false và yêu cầu chưa sửa). Cần quyền lập báo giá. */
  suggest: (requestId: number, body?: { refresh?: boolean; limit?: number }) => Promise<SuggestionsResult>;
  /** Chỉ đọc bản đã lưu, không gọi model. */
  saved: (requestId: number) => Promise<SuggestionsResult>;
  accept: (requestId: number, tourId: number) => Promise<void>;
}
