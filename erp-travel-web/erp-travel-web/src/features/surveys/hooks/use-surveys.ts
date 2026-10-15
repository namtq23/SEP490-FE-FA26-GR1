import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { surveyService } from '../services/survey.service';
import type { SurveyInput } from '../services/survey.types';

export const surveyKeys = {
  all: ['surveys'] as const,
  bySupplier: (supplierId: Id) => [...surveyKeys.all, 'supplier', supplierId] as const,
  detail: (id: Id) => [...surveyKeys.all, 'detail', id] as const,
  prepare: (supplierId: Id) => [...surveyKeys.all, 'prepare', supplierId] as const,
};

export const useSupplierSurveys = (supplierId: Id | undefined) =>
  useQuery({
    queryKey: surveyKeys.bySupplier(supplierId ?? ''),
    queryFn: () => surveyService.listBySupplier(supplierId ?? ''),
    enabled: !!supplierId,
  });
export const useSurvey = (id: Id | undefined) =>
  useQuery({
    queryKey: surveyKeys.detail(id ?? ''),
    queryFn: () => surveyService.get(id ?? ''),
    enabled: !!id,
  });
export const useSurveyTemplate = (supplierId: Id | undefined) =>
  useQuery({
    queryKey: surveyKeys.prepare(supplierId ?? ''),
    queryFn: () => surveyService.prepare(supplierId ?? ''),
    enabled: !!supplierId,
  });

const invalidate = [surveyKeys.all, ['suppliers'], ['dashboard'], ['notifications']];

export const useCreateSurvey = () =>
  useServiceMutation((input: SurveyInput) => surveyService.create(input), { invalidate });
/** Lưu nháp bằng nút — có toast "Đã lưu". */
export const useUpdateSurvey = () =>
  useServiceMutation(
    ({ id, input }: { id: Id; input: Partial<SurveyInput> }) => surveyService.update(id, input),
    { invalidate: [surveyKeys.all, ['dashboard']], successMessage: 'Đã lưu nháp' },
  );

/**
 * Tự lưu nháp (2 giây sau lần gõ cuối): tạo phiếu ở lần lưu đầu, sau đó cập nhật. Không toast —
 * SaveIndicator hiện "Đang lưu…" / "Đã lưu lúc …" / "Chưa lưu được — Thử lại".
 */
export function useSurveyAutosaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: Id; input: SurveyInput }) =>
      id ? surveyService.update(id, input) : surveyService.create(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: surveyKeys.all });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useSubmitSurvey = () =>
  useServiceMutation(surveyService.submit, {
    invalidate,
    successMessage: 'Đã nộp phiếu — chờ Quản lý nhận xét',
  });
export const useReviewSurvey = () =>
  useServiceMutation(({ id, comment }: { id: Id; comment: string }) => surveyService.review(id, comment), {
    invalidate,
    successMessage: 'Đã lưu nhận xét',
  });
