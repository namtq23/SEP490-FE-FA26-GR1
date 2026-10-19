import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { isStatusTab, type QuoteListFilter, type StatusTab } from '../utils/list-filters';

const KEYS: Record<keyof QuoteListFilter, string> = {
  search: 'q',
  partner: 'partner',
  from: 'from',
  to: 'to',
};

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

  const update = useCallback(
    (patch: Partial<QuoteListFilter> & { status?: StatusTab }) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            const name = key === 'status' ? 'status' : KEYS[key as keyof QuoteListFilter];
            if (!value || (key === 'status' && value === 'all')) next.delete(name);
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
  return { filter, tab, update, clear, isFiltered };
}
