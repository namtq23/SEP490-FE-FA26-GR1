import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { HttpError } from './http-client';

/** Một lỗi theo trường trong `details` của BE (400 VALIDATION_ERROR, 409 trùng mã…). */
interface ServerFieldError {
  path: string;
  message: string;
}

function fieldErrorsOf(error: unknown): ServerFieldError[] {
  if (!(error instanceof HttpError) || !Array.isArray(error.details)) return [];
  return error.details.filter(
    (d): d is ServerFieldError =>
      !!d && typeof d === 'object' && typeof d.path === 'string' && typeof d.message === 'string',
  );
}

/** Lỗi có `details` theo trường (form gắn được vào ô) — khi đó không cần toast chung. */
export const hasFieldErrors = (error: unknown) => fieldErrorsOf(error).length > 0;

/**
 * Gắn lỗi của BE vào đúng ô trong form (react-hook-form). `fieldMap` đổi tên trường BE → tên trong form
 * khi hai bên khác nhau (vd `{ chineseName: 'nameZh' }`). Trả `true` nếu đã gắn được ít nhất một lỗi —
 * khi đó không cần toast chung.
 */
export function applyServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: unknown,
  fieldMap: Record<string, string> = {},
): boolean {
  const errors = fieldErrorsOf(error);
  let applied = false;
  for (const { path, message } of errors) {
    const field = fieldMap[path] ?? path;
    setError(field as Path<T>, { type: 'server', message }, { shouldFocus: !applied });
    applied = true;
  }
  return applied;
}
