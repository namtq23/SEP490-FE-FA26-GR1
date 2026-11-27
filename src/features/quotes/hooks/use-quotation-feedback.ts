import { useQuery } from '@tanstack/react-query';
import {
  getGroupFeedbackForm,
  getQuotationFeedback,
  listFeedbackQuestions,
} from '../services/quotation-feedback.api';

const feedbackKeys = {
  questions: ['feedback-questions'] as const,
  summary: (id: string) => ['quotation-feedback', id] as const,
};

/** Bộ câu hỏi chuẩn (UC-D04): ít đổi; sửa tiêu chí ở Cấu hình › Feedback sẽ làm mới query này. */
export function useFeedbackQuestions() {
  return useQuery({ queryKey: feedbackKeys.questions, queryFn: listFeedbackQuestions, staleTime: Infinity });
}

/** Link form feedback của đoàn gắn với báo giá (token); báo giá chưa có đoàn thì lỗi 422. */
export function useGroupFeedbackForm(quotationId: string) {
  return useQuery({
    queryKey: ['group-feedback-form', quotationId],
    queryFn: () => getGroupFeedbackForm(quotationId),
    enabled: !!quotationId,
    retry: false,
  });
}

/** Phản hồi khách gửi qua form → làm mới mỗi 30 giây khi màn đang mở. */
export function useQuotationFeedback(id: string) {
  return useQuery({
    queryKey: feedbackKeys.summary(id),
    queryFn: () => getQuotationFeedback(id),
    refetchInterval: 30_000,
  });
}
