import { useSyncExternalStore } from 'react';
import { USE_MOCK } from '@/lib/config';
import { mockStore } from '@/mocks/store';

/** Lỗi lưu kho mock (bộ nhớ trình duyệt đầy) — hiện banner-danger toàn cục. */
export function useStorageHealth(): string | null {
  return useSyncExternalStore(
    (onChange) => (USE_MOCK ? mockStore.subscribe(onChange) : () => undefined),
    () => (USE_MOCK ? mockStore.getPersistError() : null),
  );
}
