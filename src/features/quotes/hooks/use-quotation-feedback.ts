import { useMutation, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import {
  getQuotationFeedback,
  getQuotationFeedbackLinks,
  importFeedback,
  listFeedbackQuestions,
  previewFeedbackImport,
  type FeedbackImportInput,
} from '../services/quotation-feedback.api';

const feedbackKeys = {
  questions: ['feedback-questions'] as const,
  summary: (id: string) => ['quotation-feedback', id] as const,
};

/** Bộ câu hỏi chuẩn (UC-D04): ít đổi; sửa tiêu chí ở Cấu hình › Feedback sẽ làm mới query này. */
export function useFeedbackQuestions() {
  return useQuery({ queryKey: feedbackKeys.questions, queryFn: listFeedbackQuestions, staleTime: Infinity });
}

/** Link form riêng của báo giá (đã điền sẵn mã tour), cấu hình ở Cấu hình › Feedback. */
export function useQuotationFeedbackLinks(id: string) {
  return useQuery({ queryKey: ['quotation-feedback-links', id], queryFn: () => getQuotationFeedbackLinks(id) });
}

export function useQuotationFeedback(id: string) {
  return useQuery({ queryKey: feedbackKeys.summary(id), queryFn: () => getQuotationFeedback(id) });
}

/** Xem trước không ghi gì nên không làm mới cache; lỗi hiện ngay trong khung import. */
export function usePreviewFeedback(id: string) {
  return useMutation({
    mutationFn: (input: Omit<FeedbackImportInput, 'assignRowNumbers'>) => previewFeedbackImport(id, input),
  });
}

export function useImportFeedback(id: string) {
  return useServiceMutation((input: FeedbackImportInput) => importFeedback(id, input), {
    invalidate: [feedbackKeys.summary(id)],
    successMessage: (r) => `Đã nhập ${r.imported} phản hồi${r.skipped ? `, bỏ qua ${r.skipped} dòng` : ''}`,
  });
}
