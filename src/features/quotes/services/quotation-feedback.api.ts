import { httpClient } from '@/lib/http-client';

/** UC-D04/D06: feedback của khách sau tour (BE: /feedback-questions, /quotations/:id/feedback…). */

/** Nguồn phản hồi: form của hệ thống, hoặc CSV Google Form / 问卷星 đã nhập trước đây. */
export type FeedbackSource = 'WEB_FORM' | 'GOOGLE_FORM' | 'WENJUANXING';

export interface FeedbackLabel {
  vi: string;
  en: string;
  zh: string;
}

export interface FeedbackQuestion {
  code: string;
  kind: 'rating' | 'field';
  label: FeedbackLabel;
  title: string;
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

/** Link form feedback của đoàn (token) — gửi khách / in QR cho HDV; `open` = đoàn đang nhận phản hồi. */
export interface GroupFeedbackForm {
  token: string;
  open: boolean;
  groupStatus: string;
}

export const getGroupFeedbackForm = (quotationId: string | number) =>
  httpClient.get<GroupFeedbackForm>(`/quotations/${quotationId}/feedback-form`);
