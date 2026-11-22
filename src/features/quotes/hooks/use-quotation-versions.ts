import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';

export interface QuotationVersion {
  versionReason?: string | null;
  id: number;
  versionNumber: number;
  status: string;
  confirmedAt: string | null;
  createdAt: string;
  createdByName: string;
  totalAmount: number;
  currencyCode: string;
}
interface QuotationHistory {
  latestVersionId: number | null;
  appliedVersionId: number | null;
  versions: QuotationVersion[];
}
export function useQuotationVersions(id: number) {
  return useQuery({
    queryKey: ['quotation-versions', id],
    queryFn: () => httpClient.get<QuotationHistory>(`/quotations/${id}/versions`),
  });
}
