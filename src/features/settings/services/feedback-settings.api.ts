import { httpClient } from '@/lib/http-client';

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

export const feedbackSettingsApi = {
  listCriteria: () => httpClient.get<FeedbackCriterion[]>('/feedback-criteria'),
  createCriterion: (input: FeedbackCriterionInput) =>
    httpClient.post<FeedbackCriterion>('/feedback-criteria', input),
  updateCriterion: (id: number, patch: FeedbackCriterionPatch) =>
    httpClient.patch<FeedbackCriterion>(`/feedback-criteria/${id}`, patch),
  reorderCriteria: (ids: number[]) =>
    httpClient.put<FeedbackCriterion[]>('/feedback-criteria/order', { ids }),
};
