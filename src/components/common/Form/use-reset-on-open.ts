import { useEffect, useRef } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

/**
 * Đặt lại form mỗi lần Sheet mở (hoặc đổi bản ghi `key`), không đặt lại khi dữ liệu nền làm mới
 * trong lúc người dùng đang gõ.
 */
export function useResetOnOpen<T extends FieldValues>(
  form: UseFormReturn<T>,
  open: boolean,
  initial: T,
  key?: string,
  onReset?: () => void,
) {
  const latest = useRef({ initial, onReset });
  latest.current = { initial, onReset };
  useEffect(() => {
    if (!open) return;
    form.reset(latest.current.initial);
    latest.current.onReset?.();
  }, [open, key, form]);
}
