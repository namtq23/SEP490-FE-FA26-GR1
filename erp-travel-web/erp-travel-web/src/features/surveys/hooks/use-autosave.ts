import { useCallback, useEffect, useRef, useState } from 'react';
import type { SaveState } from '@/components/common/SaveIndicator';

/** Tự lưu sau 2 giây ngừng gõ; lỗi thì thử lại mỗi 10 giây (EXPERIENCE › SaveIndicator, State Patterns). */
export const AUTOSAVE_DELAY_MS = 2_000;
export const AUTOSAVE_RETRY_MS = 10_000;

interface AutosaveOptions<T> {
  value: T;
  /** Có thay đổi chưa lưu. */
  dirty: boolean;
  enabled: boolean;
  /** Lưu `value`; trả về khi xong (ném lỗi nếu thất bại). */
  save: (value: T) => Promise<void>;
  /** Lần lưu gần nhất đã biết (bản ghi tải từ máy chủ) → "Đã lưu lúc …" ngay khi mở. */
  initialSavedAt?: string;
}

/**
 * Hẹn lưu khi `value` đổi và còn `dirty`; `saveNow` lưu ngay (Ctrl+S, "Lưu nháp", rời trang).
 * Trình duyệt hỏi xác nhận khi đóng tab lúc còn thay đổi chưa lưu.
 */
export function useAutosave<T>({ value, dirty, enabled, save, initialSavedAt }: AutosaveOptions<T>) {
  const [status, setStatus] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState<string | undefined>(initialSavedAt);
  const latest = useRef({ value, save, dirty, enabled });
  latest.current = { value, save, dirty, enabled };
  const running = useRef<Promise<void> | null>(null);

  const saveNow = useCallback(async () => {
    if (running.current) await running.current.catch(() => undefined);
    if (!latest.current.enabled) return;
    setStatus('saving');
    const task = latest.current.save(latest.current.value);
    running.current = task;
    try {
      await task;
      setStatus('saved');
      setSavedAt(new Date().toISOString());
    } catch {
      setStatus('error');
    } finally {
      running.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled || !dirty) return;
    const timer = setTimeout(
      () => void saveNow(),
      status === 'error' ? AUTOSAVE_RETRY_MS : AUTOSAVE_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [value, dirty, enabled, status, saveNow]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (latest.current.dirty && latest.current.enabled) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      // Rời màn khi còn thay đổi: lưu nốt (không chờ).
      if (latest.current.dirty && latest.current.enabled)
        void latest.current.save(latest.current.value).catch(() => undefined);
    };
  }, []);

  return { status, savedAt, saveNow };
}
