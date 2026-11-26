import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HttpError } from '@/lib/http-client';
import { USE_MOCK } from '@/lib/config';
import { tourRequestAiService } from '../services/tour-request-ai.api';
import { documentFileProblem, fileToBase64 } from '../utils/document-file';
import { useTourRequestAccess } from './use-tour-requests';

const suggestionKey = (userId: number | string | undefined, requestId: number) =>
  ['tour-requests', userId, 'ai-suggestions', requestId] as const;

/** Tách văn bản đối tác → bản nháp yêu cầu tour (không ghi DB). */
export function useParseTourRequest() {
  return useMutation({ mutationFn: tourRequestAiService.parse });
}

/** Đọc file PDF/Word đối tác thành Markdown để saler xem/sửa (không ghi DB). Kiểm loại/dung lượng trước khi gửi. */
export function useDocumentToMarkdown() {
  return useMutation({
    mutationFn: async (file: File) => {
      const problem = documentFileProblem(file);
      if (problem) throw new Error(problem);
      return tourRequestAiService.documentToMarkdown({
        fileName: file.name,
        contentBase64: await fileToBase64(file),
      });
    },
  });
}

/**
 * Gợi ý đã lưu của yêu cầu (GET, không gọi model). BE trả danh sách rỗng khi chưa tính hoặc yêu cầu đã sửa;
 * 503 (AI tắt) coi như chưa có, không hiện lỗi.
 */
export function useSavedSuggestions(requestId: number) {
  const { user } = useTourRequestAccess();
  return useQuery({
    queryKey: suggestionKey(user?.id, requestId),
    queryFn: () => tourRequestAiService.saved(requestId),
    enabled: !!user && requestId > 0 && !USE_MOCK,
    retry: (count, error) => !(error instanceof HttpError && error.status < 500) && count < 1,
  });
}

/** Tính gợi ý (dùng lại bản lưu nếu yêu cầu chưa sửa, trừ khi `refresh`). */
export function useSuggestTours(requestId: number) {
  const cache = useQueryClient();
  const { user } = useTourRequestAccess();
  return useMutation({
    mutationFn: (refresh: boolean) => tourRequestAiService.suggest(requestId, { refresh, limit: 3 }),
    onSuccess: (result) => cache.setQueryData(suggestionKey(user?.id, requestId), result),
  });
}

/** Ghi nhận saler chọn tour gợi ý (đo chất lượng) — lỗi không chặn việc mở form báo giá. */
export function useAcceptSuggestion(requestId: number) {
  return useMutation({ mutationFn: (tourId: number) => tourRequestAiService.accept(requestId, tourId) });
}

/** Câu trạng thái chạy dần trong lúc chờ (spec §10): "Đang đọc yêu cầu… / Đang tìm chuyến… / Đang tính giá…". */
export function useProgressSteps(active: boolean, steps: readonly string[], everyMs = 2500) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setIndex((i) => Math.min(i + 1, steps.length - 1)), everyMs);
    return () => {
      clearInterval(timer);
      setIndex(0);
    };
  }, [active, steps.length, everyMs]);
  return active ? steps[index] : null;
}
