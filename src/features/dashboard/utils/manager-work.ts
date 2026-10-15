import { formatDate, formatNumber } from '@/lib/format';
import type { Id, ISODate, ISODateTime } from '@/types/common';
import { formatWaiting } from '@/features/approvals/utils/review';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { PeriodRange } from '@/features/reports/utils/report-metrics';
import type { SharedRule } from '@/features/rules/services/rule.types';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ContractStatus } from '@/features/suppliers/services/contract.types';
import type { ExpiringContractRow, MarkupAlert, SharedRuleRow, TaskItem } from '../services/dashboard.types';
import { whenText } from './task-helpers';

/** Cửa sổ xét markup thực tế (báo giá xác nhận trong 90 ngày qua). */
export const MARKUP_WINDOW_DAYS = 90;

/** Chờ duyệt quá số ngày này → thẻ đỏ. */
export const APPROVAL_OVERDUE_DAYS = 2;

export interface PendingSheetFact {
  id: Id;
  supplierName: string;
  seasonName: string;
  cellTotal: number;
  submitterName: string;
  submittedAt?: ISODateTime;
  conflictCount: number;
  /** Ô lệch đầu tiên: "Ocean Suite × Âu–Mỹ–Úc" + "+24% so với Thu–Đông 2025". */
  firstConflict?: { label: string; text: string };
}

/** Hàng đợi duyệt (lâu nhất trước) với thời gian chờ và cờ ô lệch. */
export function approvalQueueItems(pending: PendingSheetFact[], day: ISODate, nowMs: number): TaskItem[] {
  return [...pending]
    .sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''))
    .map((s) => {
      const waitedMs = s.submittedAt ? nowMs - new Date(s.submittedAt).getTime() : 0;
      const overdue = waitedMs >= APPROVAL_OVERDUE_DAYS * 86_400_000;
      const warning =
        s.conflictCount === 1 && s.firstConflict
          ? `1 ô lệch ${s.firstConflict.text} (${s.firstConflict.label})`
          : s.conflictCount > 1
            ? `${s.conflictCount} ô lệch > 20% hoặc offer cao hơn giá chung`
            : undefined;
      return {
        id: `appr-${s.id}`,
        kind: 'approval_pending' as const,
        title: `${s.supplierName} — ${s.seasonName} · ${s.cellTotal} ô`,
        status: { entity: 'priceSheet' as const, status: 'pending' as const },
        reason: `${s.submitterName} gửi ${s.submittedAt ? whenText(s.submittedAt, day) : ''} · chờ ${formatWaiting(s.submittedAt, nowMs)}`,
        warning,
        urgency: overdue ? ('danger' as const) : ('warning' as const),
        action: { label: 'Mở duyệt', to: `/approvals/${s.id}` },
        at: s.submittedAt,
      };
    });
}

export interface SurveyReviewFact {
  id: Id;
  supplierId: Id;
  supplierName: string;
  surveyorName: string;
  submittedAt?: ISODateTime;
  score: number | null;
  verdictLabel: string | null;
}

/** Phiếu khảo sát Đã nộp chờ Quản lý nhận xét. */
export function surveyReviewItems(facts: SurveyReviewFact[], day: ISODate): TaskItem[] {
  return facts.map((s) => ({
    id: `rv-${s.id}`,
    kind: 'survey_to_review',
    title: `Phiếu khảo sát ${s.supplierName}`,
    status: { entity: 'survey', status: 'submitted' },
    reason: `${s.surveyorName} nộp ${s.submittedAt ? whenText(s.submittedAt, day) : ''}${
      s.score !== null ? ` · ${formatNumber(s.score, 2)} — ${s.verdictLabel}` : ''
    }`,
    urgency: 'warning',
    action: { label: 'Nhận xét', to: `/suppliers/${s.supplierId}/surveys/${s.id}` },
    at: s.submittedAt,
  }));
}

export interface ContractExpiryFact {
  id: Id;
  supplierId: Id;
  supplierName: string;
  code: string;
  status: ContractStatus;
  validTo: ISODate;
  daysLeft: number;
}

/** HĐ Sắp hết hạn (≤ 30 ngày), gần hết trước — "Gia hạn HĐ" mở tab Hợp đồng của NCC. */
export function expiringContracts(contracts: ContractExpiryFact[]): ExpiringContractRow[] {
  return contracts
    .filter((c) => c.status === 'expiring')
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .map((c) => ({
      id: c.id,
      supplierName: c.supplierName,
      code: c.code,
      validTo: c.validTo,
      daysLeft: c.daysLeft,
      link: `/suppliers/${c.supplierId}?tab=contracts`,
    }));
}

/** Đề xuất dùng chung của Quản lý chưa được duyệt (nháp, chờ duyệt, bị từ chối). */
export function sharedRuleRows(
  rules: Pick<SharedRule, 'id' | 'name' | 'status' | 'proposedAt' | 'rejectReason'>[],
): SharedRuleRow[] {
  return rules
    .filter((r) => r.status !== 'approved')
    .map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      note:
        r.status === 'pending'
          ? `Bạn đề xuất ${formatDate(r.proposedAt)} · đang chờ Tổng quản duyệt`
          : r.status === 'rejected'
            ? `Bị từ chối: ${r.rejectReason ?? ''}`
            : 'Nháp — chưa gửi đề xuất',
      link: `/rules/shared?rule=${r.id}`,
    }));
}

/**
 * Cảnh báo markup: phân khúc có markup thực tế (báo giá Đã xác nhận trong kỳ, (doanh thu − vốn) / vốn)
 * thấp hơn khoảng gợi ý.
 */
export function markupAlerts(
  quotes: Pick<Quotation, 'segmentId' | 'status' | 'confirmedAt' | 'supersededById' | 'totalsSnapshot'>[],
  segments: Pick<MarketSegment, 'id' | 'name' | 'markupMinPct' | 'markupMaxPct' | 'sortOrder'>[],
  range: Pick<PeriodRange, 'from' | 'to'>,
): MarkupAlert[] {
  const inRange = (at?: string) => !!at && at.slice(0, 10) >= range.from && at.slice(0, 10) <= range.to;
  return [...segments]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .flatMap((seg) => {
      const qs = quotes.filter(
        (q) =>
          q.segmentId === seg.id &&
          q.status === 'confirmed' &&
          !q.supersededById &&
          q.totalsSnapshot &&
          inRange(q.confirmedAt),
      );
      const cost = qs.reduce((s, q) => s + (q.totalsSnapshot?.totalCostUsd ?? 0), 0);
      const revenue = qs.reduce((s, q) => s + (q.totalsSnapshot?.totalRevenueUsd ?? 0), 0);
      if (cost <= 0) return [];
      const actualPct = ((revenue - cost) / cost) * 100;
      return actualPct < seg.markupMinPct
        ? [
            {
              segmentId: seg.id,
              segmentName: seg.name,
              actualPct,
              minPct: seg.markupMinPct,
              maxPct: seg.markupMaxPct,
              quotesCount: qs.length,
            },
          ]
        : [];
    });
}
