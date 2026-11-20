import { useSearchParams } from 'react-router';
/** Giữ `?fromQuote` khi đi tiếp trong tour mẫu (chi tiết → sửa ngày) để lời nhắc không mất. */
export function useFromQuoteSuffix(): string {
  const [params] = useSearchParams();
  const quoteId = params.get('fromQuote');
  return quoteId && /^\d+$/.test(quoteId) ? `?fromQuote=${quoteId}` : '';
}
