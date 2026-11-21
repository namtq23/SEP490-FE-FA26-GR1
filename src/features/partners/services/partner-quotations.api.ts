import { httpClient } from '@/lib/http-client';
import type { BackendQuotationHeader } from '@/features/quotes/services/quotation-list.api';

export type PartnerQuotationHeader = BackendQuotationHeader & {
  partnerAgentId: number;
  deletedAt: string | null;
  archivedAt: string | null;
};

export interface PartnerQuotationGroup {
  quotation: PartnerQuotationHeader;
  versions: PartnerQuotationHeader[];
  isApplied: boolean;
}

/** All linked versions, grouped by code; only deleted records are excluded. */
export async function partnerQuotations(partnerId: number, ownerId?: string) {
  const headers: PartnerQuotationHeader[] = [];
  for (let page = 1; ; page++) {
    const result = await httpClient.get<{
      data: PartnerQuotationHeader[];
      meta: { totalPages: number };
    }>('/quotations', {
      partnerAgentId: partnerId,
      createdBy: ownerId,
      page,
      pageSize: 100,
    });
    if (!Array.isArray(result?.data) || !Number.isInteger(result.meta?.totalPages))
      throw new Error('Dữ liệu báo giá liên kết trả về không đúng định dạng.');
    headers.push(...result.data);
    if (page >= result.meta.totalPages) break;
  }
  const families = new Map<string, PartnerQuotationHeader[]>();
  for (const q of headers) {
    if (
      q.partnerAgentId !== partnerId ||
      q.deletedAt ||
      (ownerId !== undefined && String(q.createdBy) !== ownerId)
    )
      continue;
    const versions = families.get(q.quotationNumber) ?? [];
    if (!versions.some((v) => v.id === q.id)) versions.push(q);
    families.set(q.quotationNumber, versions);
  }
  return [...families.values()]
    .map((versions): PartnerQuotationGroup => {
      versions.sort((a, b) => b.versionNumber - a.versionNumber);
      const latest = versions[0]!;
      const applied = versions.find(
        (v) => v.id === latest.appliedVersionId && v.status === 'CONFIRMED' && !v.archivedAt,
      );
      return { quotation: applied ?? latest, versions, isApplied: !!applied };
    })
    .sort((a, b) =>
      (b.quotation.confirmedAt ?? b.quotation.createdAt).localeCompare(
        a.quotation.confirmedAt ?? a.quotation.createdAt,
      ),
    );
}
