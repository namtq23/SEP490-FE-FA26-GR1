import { useEffect, useState } from 'react';
import { quotationService } from '../services/quotation.service';
import type { Quotation, QuotationDraft, QuoteStatus } from '../services/quotation.types';

export function useQuotation(id?: string) {
  const [data, setData] = useState<Quotation>();
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    quotationService.getById(id).then((quote) => {
      if (active) setData(quote);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : 'Không thể tải báo giá.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const save = async (draft: QuotationDraft) => {
    const quote = id ? await quotationService.update(id, draft) : await quotationService.create(draft);
    setData(quote);
    return quote;
  };

  const transition = async (quoteId: string, status: QuoteStatus) => {
    const quote = await quotationService.changeStatus(quoteId, status);
    setData(quote);
    return quote;
  };

  return { data, loading, error, save, transition };
}
