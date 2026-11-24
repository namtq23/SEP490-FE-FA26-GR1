import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { isStatusTab, type QuoteListFilter, type StatusTab } from '../utils/list-filters';
import type { QuoteListMode } from '../components/QuoteList/QuoteViewToggle';

const KEYS: Record<keyof QuoteListFilter, string> = {
  search: 'q',
  partner: 'partner',
  from: 'from',
  to: 'to',
};

function isQuoteListMode(v: string | null): v is QuoteListMode {
  return v === 'table' || v === 'board';
}

const MODE_STORAGE_KEY = 'bbk:quotes:view-mode';

function readStoredMode(): QuoteListMode {
  try {
    const v = localStorage.getItem(MODE_STORAGE_KEY);
    return isQuoteListMode(v) ? v : 'table';
  } catch {
    return 'table';
  }
}

function writeStoredMode(mode: QuoteListMode) {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

/**
 * Bộ lọc + tab của danh sách báo giá ghi lên URL. Cập nhật nhiều khoá trong MỘT lần
 * (setSearchParams dạng hàm không xếp hàng các lần gọi liền nhau).
 */
export function useQuoteListParams() {
  const [params, setParams] = useSearchParams();

  const filter = useMemo<QuoteListFilter>(
    () => ({
      search: params.get(KEYS.search) ?? '',
      partner: params.get(KEYS.partner) ?? '',
      from: params.get(KEYS.from) ?? '',
      to: params.get(KEYS.to) ?? '',
    }),
    [params],
  );
  const statusParam = params.get('status');
  const tab: StatusTab = isStatusTab(statusParam) ? statusParam : 'all';
  const modeParam = params.get('mode');
  const mode: QuoteListMode = isQuoteListMode(modeParam) ? modeParam : readStoredMode();

  const update = useCallback(
    (patch: Partial<QuoteListFilter> & { status?: StatusTab; mode?: QuoteListMode }) => {
      if (patch.mode) writeStoredMode(patch.mode);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            const name = key === 'status' || key === 'mode' ? key : KEYS[key as keyof QuoteListFilter];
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
