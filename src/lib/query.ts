import { useMutation, useQueryClient, type QueryKey, type UseMutationOptions } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MockError } from '@/mocks/mock-utils';
import { hasFieldErrors } from './form-errors';
import { HttpError } from './http-client';

/** Thông điệp lỗi hiển thị được (MockError/HttpError đã là tiếng Việt). */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Chưa lưu được — Thử lại';
}

/** Lỗi "không tìm thấy" (mock hoặc HTTP 404) → trang Không tìm thấy. */
export function isNotFound(error: unknown): boolean {
  return (
    (error instanceof MockError && error.code === 'not_found') ||
    (error instanceof HttpError && error.status === 404)
  );
}

interface ServiceMutationOptions<TData, TVars> extends Omit<
  UseMutationOptions<TData, Error, TVars>,
  'mutationFn'
> {
  /** Khoá query cần làm mới sau khi thành công (vd [supplierKeys.all]). */
  invalidate?: QueryKey[];
  /** Toast khi thành công; false = không toast. Mặc định "Đã lưu". */
  successMessage?: string | false | ((data: TData) => string);
  /** Form tự gắn lỗi theo trường của BE (`applyServerErrors`): khi lỗi có `details` theo trường thì không toast. */
  fieldErrorsInForm?: boolean;
}

/**
 * useMutation bọc service: làm mới query liên quan, toast "Đã lưu" / toast lỗi (giữ nguyên dữ liệu đã nhập).
 * Với kho mock, StoreQuerySync còn làm mới mọi query đang hiển thị khi kho đổi.
 */
export function useServiceMutation<TData, TVars>(
  mutationFn: (vars: TVars) => Promise<TData>,
  {
    invalidate = [],
    successMessage = 'Đã lưu',
    fieldErrorsInForm = false,
    onSuccess,
    onError,
    ...options
  }: ServiceMutationOptions<TData, TVars> = {},
) {
  const queryClient = useQueryClient();
  return useMutation<TData, Error, TVars>({
    mutationFn,
    ...options,
    onSuccess: async (data, vars, onMutateResult, context) => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage !== false) {
        toast.success(typeof successMessage === 'function' ? successMessage(data) : successMessage);
      }
      await onSuccess?.(data, vars, onMutateResult, context);
    },
    onError: (error, vars, onMutateResult, context) => {
      if (!(fieldErrorsInForm && hasFieldErrors(error))) toast.error(errorMessage(error));
      onError?.(error, vars, onMutateResult, context);
    },
  });
}
