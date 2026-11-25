import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { QuoteListMode } from '@/features/quotes/components/QuoteList/QuoteViewToggle';
import { isGroupTab, type GroupListFilter, type GroupTab } from './group-list';

const KEYS: Record<keyof GroupListFilter, string> = {
  search: 'q',
  partner: 'partner',
  from: 'from',
  to: 'to',
};
const MODE_STORAGE_KEY = 'bbk:groups:view-mode';
const isMode = (v: string | null): v is QuoteListMode => v === 'table' || v === 'board';

function readStoredMode(): QuoteListMode {
  try {
    const v = localStorage.getItem(MODE_STORAGE_KEY);
    return isMode(v) ? v : 'table';
  } catch {
    return 'table';
  }
}
function writeStoredMode(mode: QuoteListMode) {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // Không lưu được (chế độ riêng tư) — vẫn dùng được qua URL.
  }
}

/**
 * Bộ lọc, tab trạng thái và chế độ xem danh sách đoàn ghi lên URL (giống danh sách báo giá).
 * Không đụng các khoá của trang chi tiết (`group`, `request`, `tab`).
 */
export function useGroupListParams() {
  const [params, setParams] = useSearchParams();
  const filter = useMemo<GroupListFilter>(
    () => ({
      search: params.get(KEYS.search) ?? '',
      partner: params.get(KEYS.partner) ?? '',
      from: params.get(KEYS.from) ?? '',
      to: params.get(KEYS.to) ?? '',
    }),
    [params],
  );
  const statusParam = params.get('status');
  const tab: GroupTab = isGroupTab(statusParam) ? statusParam : 'all';
  const modeParam = params.get('mode');
  const mode: QuoteListMode = isMode(modeParam) ? modeParam : readStoredMode();

  const update = useCallback(
    (patch: Partial<GroupListFilter> & { status?: GroupTab; mode?: QuoteListMode }) => {
      if (patch.mode) writeStoredMode(patch.mode);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            const name = key === 'status' || key === 'mode' ? key : KEYS[key as keyof GroupListFilter];
            const isDefault = (key === 'status' && value === 'all') || (key === 'mode' && value === 'table');
            if (!value || isDefault) next.delete(name);
            else next.set(name, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );
  const isFiltered = Object.values(filter).some(Boolean);
  const clear = useCallback(() => update({ search: '', partner: '', from: '', to: '' }), [update]);
  return { filter, tab, mode, update, clear, isFiltered };
}
