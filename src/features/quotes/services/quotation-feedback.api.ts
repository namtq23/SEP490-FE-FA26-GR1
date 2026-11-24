import { httpClient } from '@/lib/http-client';

/** UC-D04/D06: feedback của khách sau tour (BE: /feedback-questions, /quotations/:id/feedback…). */

export type FeedbackSource = 'GOOGLE_FORM' | 'WENJUANXING';
export type FeedbackRowStatus = 'ok' | 'duplicate' | 'no_tour_code' | 'other_tour' | 'invalid';

export interface FeedbackLabel {
  vi: string;
  en: string;
  zh: string;
}

export interface FeedbackQuestion {
  code: string;
  kind: 'rating' | 'field';
  label: FeedbackLabel;
  /** Tiêu đề đúng chuẩn để dán vào Google Form / 问卷星. */
  title: string;
}

export interface FeedbackPreviewRow {
  rowNumber: number;
  status: FeedbackRowStatus;
  errors: string[];
  tourCode: string | null;
  submittedAtText: string | null;
  respondentName: string | null;
  nationality: string | null;
  recommendScore: number | null;
  ratings: Record<string, number>;
}

export interface FeedbackPreview {
  rows: FeedbackPreviewRow[];
  /** Tiêu chí không có cột trong file (form dựng thiếu câu hỏi). */
  missingCriteria: string[];
  counts: { ok: number; duplicate: number; noTourCode: number; otherTour: number; invalid: number };
}

export interface FeedbackImportInput {
  source: FeedbackSource;
  csvText: string;
  assignRowNumbers: number[];
}

export interface FeedbackResponse {
  id: number;
  source: FeedbackSource;
  submittedAtText: string | null;
  respondentName: string | null;
  nationality: string | null;
  recommendScore: number | null;
  bestComment: string | null;
  improveComment: string | null;
  contactConsent: boolean | null;
  ratings: Record<string, number>;
  importedAt: string;
}

export interface FeedbackSummary {
  count: number;
  averages: Record<string, number | null>;
  averageRecommend: number | null;
  responses: FeedbackResponse[];
}

export const listFeedbackQuestions = () => httpClient.get<FeedbackQuestion[]>('/feedback-questions');

export const getQuotationFeedback = (id: string | number) =>
  httpClient.get<FeedbackSummary>(`/quotations/${id}/feedback`);

export const previewFeedbackImport = (id: string | number, input: Omit<FeedbackImportInput, 'assignRowNumbers'>) =>
  httpClient.post<FeedbackPreview>(`/quotations/${id}/feedback/preview`, input);

export const importFeedback = (id: string | number, input: FeedbackImportInput) =>
  httpClient.post<{ imported: number; skipped: number }>(`/quotations/${id}/feedback/import`, input);

export interface QuotationFeedbackLink {
  source: FeedbackSource;
  /** Link riêng của tour (MATOUR đã thay bằng số báo giá); không có link điền sẵn thì là link form chung. */
  url: string;
  prefilled: boolean;
  tourCode: string;
}

/** UC-D04: link form của một báo giá — dùng ở trang Feedback và cho QR trên PDF HDV (UC-D05). */
export const getQuotationFeedbackLinks = (id: string | number) =>
  httpClient.get<QuotationFeedbackLink[]>(`/quotations/${id}/feedback-links`);
