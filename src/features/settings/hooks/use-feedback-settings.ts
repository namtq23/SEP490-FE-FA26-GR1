import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { FeedbackSource } from '@/features/quotes/services/quotation-feedback.api';
import {
  feedbackSettingsApi,
  type FeedbackCriterionInput,
  type FeedbackCriterionPatch,
  type FeedbackFormInput,
} from '../services/feedback-settings.api';

export const feedbackSettingsKeys = {
  criteria: ['feedback-criteria'] as const,
  forms: ['feedback-forms'] as const,
};

/** Đổi tiêu chí làm đổi bộ câu hỏi form và tổng hợp điểm; đổi link làm đổi link riêng từng báo giá. */
const afterCriteria = [feedbackSettingsKeys.criteria, ['feedback-questions'], ['quotation-feedback']];
const afterForms = [feedbackSettingsKeys.forms, ['quotation-feedback-links']];

export const useFeedbackCriteria = () =>
  useQuery({ queryKey: feedbackSettingsKeys.criteria, queryFn: feedbackSettingsApi.listCriteria });

export const useFeedbackForms = () =>
  useQuery({ queryKey: feedbackSettingsKeys.forms, queryFn: feedbackSettingsApi.listForms });

export const useCreateFeedbackCriterion = () =>
  useServiceMutation((input: FeedbackCriterionInput) => feedbackSettingsApi.createCriterion(input), {
    invalidate: afterCriteria,
    successMessage: (c) => `Đã thêm tiêu chí ${c.code}`,
    fieldErrorsInForm: true,
  });

export const useUpdateFeedbackCriterion = () =>
  useServiceMutation(
    ({ id, patch }: { id: number; patch: FeedbackCriterionPatch }) => feedbackSettingsApi.updateCriterion(id, patch),
    { invalidate: afterCriteria, successMessage: (c) => `Đã lưu tiêu chí ${c.code}` },
  );

export const useReorderFeedbackCriteria = () =>
  useServiceMutation((ids: number[]) => feedbackSettingsApi.reorderCriteria(ids), {
    invalidate: afterCriteria,
    successMessage: 'Đã đổi thứ tự tiêu chí',
  });

export const useSaveFeedbackForm = () =>
  useServiceMutation(
    ({ source, input }: { source: FeedbackSource; input: FeedbackFormInput }) =>
      feedbackSettingsApi.saveForm(source, input),
    { invalidate: afterForms, successMessage: 'Đã lưu link form' },
  );

export const useRemoveFeedbackForm = () =>
  useServiceMutation((source: FeedbackSource) => feedbackSettingsApi.removeForm(source), {
    invalidate: afterForms,
    successMessage: 'Đã gỡ link form',
  });
