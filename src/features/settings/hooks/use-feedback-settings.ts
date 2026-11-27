import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import {
  feedbackSettingsApi,
  type FeedbackCriterionInput,
  type FeedbackCriterionPatch,
} from '../services/feedback-settings.api';

export const feedbackSettingsKeys = {
  criteria: ['feedback-criteria'] as const,
};

/** Đổi tiêu chí làm đổi bộ câu hỏi form và tổng hợp điểm. */
const afterCriteria = [feedbackSettingsKeys.criteria, ['feedback-questions'], ['quotation-feedback']];

export const useFeedbackCriteria = () =>
  useQuery({ queryKey: feedbackSettingsKeys.criteria, queryFn: feedbackSettingsApi.listCriteria });

export const useCreateFeedbackCriterion = () =>
  useServiceMutation((input: FeedbackCriterionInput) => feedbackSettingsApi.createCriterion(input), {
    invalidate: afterCriteria,
    successMessage: (c) => `Đã thêm tiêu chí ${c.code}`,
    fieldErrorsInForm: true,
  });

export const useUpdateFeedbackCriterion = () =>
  useServiceMutation(
    ({ id, patch }: { id: number; patch: FeedbackCriterionPatch }) =>
      feedbackSettingsApi.updateCriterion(id, patch),
    { invalidate: afterCriteria, successMessage: (c) => `Đã lưu tiêu chí ${c.code}` },
  );

export const useReorderFeedbackCriteria = () =>
  useServiceMutation((ids: number[]) => feedbackSettingsApi.reorderCriteria(ids), {
    invalidate: afterCriteria,
    successMessage: 'Đã đổi thứ tự tiêu chí',
  });
