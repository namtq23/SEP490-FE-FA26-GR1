import { useEffect, useState } from 'react';
import type { Paginated } from '@/types/common';
import { quotationService } from '../services/quotation.service';
import type { Quotation, QuotationQuery, QuoteStatus } from '../services/quotation.types';

export function useQuotations() {
  const [query, setQuery] = useState<QuotationQuery>({ page: 1, pageSize: 10, search: '', status: 'all' });
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<Paginated<Quotation>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    quotationService.list(query).then((result) => {
      if (active) setData(result);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : 'Không thể tải danh sách báo giá.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, revision]);

  return {
    data, loading, error, query,
    reload: () => setRevision((previous) => previous + 1),
    setSearch: (search: string) => setQuery((previous) => ({ ...previous, search, page: 1 })),
    setStatus: (status: QuoteStatus | 'all') => setQuery((previous) => ({ ...previous, status, page: 1 })),
    setPage: (page: number) => setQuery((previous) => ({ ...previous, page })),
  };
}
