import { httpClient } from '@/lib/http-client';
import type { FeedbackSource } from '@/features/quotes/services/quotation-feedback.api';

/** UC-D04: tiêu chí feedback và link form dùng chung (BE: /feedback-criteria, /feedback-forms). */

export interface FeedbackCriterion {
  id: number;
  code: string;
  nameVi: string;
  nameEn: string;
  nameZh: string;
  sortOrder: number;
  isActive: boolean;
}

export interface FeedbackCriterionInput {
  code: string;
  nameVi: string;
  nameEn: string;
  nameZh: string;
}

export type FeedbackCriterionPatch = Partial<Omit<FeedbackCriterionInput, 'code'> & { isActive: boolean }>;

export interface FeedbackForm {
  source: FeedbackSource;
  formUrl: string;
  /** Link điền sẵn có chữ MATOUR ở chỗ mã tour; null nếu nền tảng không hỗ trợ. */
  prefillUrl: string | null;
  updatedAt: string;
}

export interface FeedbackFormInput {
  formUrl: string;
  prefillUrl: string | null;
}

export const feedbackSettingsApi = {
  listCriteria: () => httpClient.get<FeedbackCriterion[]>('/feedback-criteria'),
  createCriterion: (input: FeedbackCriterionInput) =>
    httpClient.post<FeedbackCriterion>('/feedback-criteria', input),
  updateCriterion: (id: number, patch: FeedbackCriterionPatch) =>
    httpClient.patch<FeedbackCriterion>(`/feedback-criteria/${id}`, patch),
  reorderCriteria: (ids: number[]) => httpClient.put<FeedbackCriterion[]>('/feedback-criteria/order', { ids }),
  listForms: () => httpClient.get<FeedbackForm[]>('/feedback-forms'),
  saveForm: (source: FeedbackSource, input: FeedbackFormInput) =>
    httpClient.put<void>(`/feedback-forms/${source}`, input),
  removeForm: (source: FeedbackSource) => httpClient.delete<void>(`/feedback-forms/${source}`),
};
