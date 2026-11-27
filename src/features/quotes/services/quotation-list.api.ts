import { httpClient } from '@/lib/http-client';
import { diffDays } from '@/lib/dates';
import type { QuotationRow } from './quotation.service';
import type {
  GroupStatus,
  Quotation,
  QuotationApprovalStatus,
  QuotationFilter,
  QuotationStatus,
} from './quotation.types';

/** GET /quotations returns headers, rather than the builder's aggregate model. */
export interface BackendQuotationHeader {
  id: number;
  quotationNumber: string;
  versionNumber: number;
  appliedVersionId?: number | null;
  appliedVersionNumber?: number | null;
  status: 'DRAFT' | 'READY' | 'SENT' | 'UNDER_REVIEW' | 'CONFIRMED' | 'CANCELLED' | 'ARCHIVED';
  groupId?: number | null;
  groupStatus?: GroupStatus | null;
  /** Duyệt trước khi gửi (Sale không có quyền `quotation.send_direct`). Thiếu ở BE cũ = NONE. */
  approvalStatus?: QuotationApprovalStatus;

  tourName: string;
  partnerName: string;
  marketSegmentId: number;
  createdBy: number;
  /** Họ tên người tạo (Sale); BE cũ chưa có thì hiện "Sale #id". */
  createdByName?: string;
  startDate: string;
  endDate: string;
  payingGuestCount: number;
  focGuestCount: number;
  currencyCode: string;
  exchangeRateBaseCurrency: string;
  exchangeRate: number;
  markupPercent: number | null;
  isNoShopping: boolean;
  /** Có từ migration BE 0042; thiếu = false. */
  supplierFocToCustomer?: boolean;
  totalCostAmount: number;
  totalAmount: number;
  pricePerPerson: number;
  singleRoomSupplement: number | null;
  createdAt: string;
  sentAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  statusReason?: string | null;
}

interface QuotationPage {
  data: BackendQuotationHeader[];
  meta: { page: number; totalPages: number };
}

const statuses: Record<Exclude<BackendQuotationHeader['status'], 'ARCHIVED'>, QuotationStatus> = {
  DRAFT: 'draft',
  READY: 'draft',
  SENT: 'sent',
  UNDER_REVIEW: 'under_review',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
};

/** Only a list summary; detail items must be loaded separately by the builder. */
export function toQuotationRow(q: BackendQuotationHeader): QuotationRow {
  if (q.status === 'ARCHIVED') throw new Error('Báo giá này đã được lưu trữ.');
  const usd = (amount: number) => {
    if (q.currencyCode === 'USD') return amount;
    if (q.exchangeRateBaseCurrency === 'USD') return amount * q.exchangeRate;
    throw new Error(`Chưa có tỷ giá USD cho báo giá ${q.quotationNumber} (${q.currencyCode}).`);
  };
  const cost = usd(q.totalCostAmount);
  const revenue = usd(q.totalAmount);
  const marginPct = revenue > 0 ? ((revenue - cost) / revenue) * 100 : 0;
  const days = diffDays(q.startDate, q.endDate) + 1;
  const quote: Quotation = {
    id: String(q.id),
    code: q.quotationNumber,
    revision: Math.max(0, q.versionNumber - 1),
    partnerName: q.partnerName,
    tourName: q.tourName,
    segmentId: String(q.marketSegmentId),
    departureDate: q.startDate,
    days,
    nights: days - 1,
    pax: q.payingGuestCount,
    groupFoc: q.focGuestCount,
    exchangeRate: q.exchangeRate,
    noShopping: q.isNoShopping,
    supplierFocToCustomer: q.supplierFocToCustomer ?? false,
    markupPct: q.markupPercent ?? 0,
    status: statuses[q.status],
    options: [],
    selectedOption: 'A',
    itinerary: [],
    items: [],
    ruleDecisions: [],
    ownerId: String(q.createdBy),
    createdAt: q.createdAt,
    // Header endpoint has no updatedAt; use the most recent recorded lifecycle event.
    updatedAt: q.cancelledAt ?? q.confirmedAt ?? q.sentAt ?? q.createdAt,
    sentAt: q.sentAt ?? undefined,
    confirmedAt: q.confirmedAt ?? undefined,
    cancelledAt: q.cancelledAt ?? undefined,
    cancelReason: q.cancelReason ?? undefined,
    statusReason: q.statusReason ?? undefined,
    groupId: q.groupId != null ? String(q.groupId) : undefined,
    groupStatus: q.groupStatus ?? undefined,
    approvalStatus: q.approvalStatus ?? 'NONE',

    totalsSnapshot: {
      totalCostUsd: cost,
      totalRevenueUsd: revenue,
      grossMarginUsd: revenue - cost,
      marginPct,
      pricePerPaxUsd: usd(q.pricePerPerson),
      singleSupplementPerPaxUsd: usd(q.singleRoomSupplement ?? 0),
      capturedAt: q.sentAt ?? q.createdAt,
    },
  };
  return {
    quote,
    ownerName: q.createdByName?.trim() || `Sale #${q.createdBy}`,
    segmentName: `#${q.marketSegmentId}`,
    pricePerPaxUsd: usd(q.pricePerPerson),
    marginPct,
  };
}

export async function listQuotationRows(filter: QuotationFilter = {}): Promise<QuotationRow[]> {
  const headers: BackendQuotationHeader[] = [];
  // The UI filters and counts locally, so fetch every page, not just the first 20 records.
  for (let page = 1; ; page++) {
    const result = await httpClient.get<QuotationPage>('/quotations', {
      page,
      pageSize: 100,
      createdBy: filter.ownerId,
      access: filter.mine ? 'mine' : undefined,
    });
    if (!Array.isArray(result?.data) || !result.meta || !Number.isInteger(result.meta.totalPages)) {
      throw new Error('Dữ liệu danh sách báo giá trả về không đúng định dạng.');
    }
    headers.push(...result.data);
    if (page >= result.meta.totalPages) break;
  }
  const latest = new Map<string, BackendQuotationHeader>();
  for (const q of headers) {
    if ((latest.get(q.quotationNumber)?.versionNumber ?? 0) < q.versionNumber)
      latest.set(q.quotationNumber, q);
  }
  const search = filter.search?.trim().toLocaleLowerCase();
  return [...latest.values()]
    .map((q) => {
      const family = headers.filter((v) => v.quotationNumber === q.quotationNumber);
      const applied = family.find((v) => v.id === q.appliedVersionId && v.status === 'CONFIRMED');
      const displayed = applied ?? q;
      // An active approval represents the quotation; a later draft remains a separate link.
      if (displayed.status === 'ARCHIVED') return null;
      return {
        ...toQuotationRow(displayed),
        versionInfo: {
          count: family.length,
          appliedId: applied?.id,
          appliedNumber: applied?.versionNumber,
          latestId: q.id,
          latestNumber: q.versionNumber,
          latestStatus: q.status,
        },
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .filter(({ quote: q }) => !filter.ownerId || q.ownerId === filter.ownerId)
    .filter(({ quote: q }) => !filter.status || q.status === filter.status)
    .filter(({ quote: q }) => !filter.segmentId || q.segmentId === filter.segmentId)
    .filter(
      ({ quote: q }) =>
        !search || `${q.code} ${q.partnerName} ${q.tourName}`.toLocaleLowerCase().includes(search),
    );
}
