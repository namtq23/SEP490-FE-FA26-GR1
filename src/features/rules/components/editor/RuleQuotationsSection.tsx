import { Link } from 'react-router';
import { formatDate } from '@/lib/format';
import type { Id } from '@/types/common';
import { useRuleQuotations } from '../../hooks/use-rules';
import type { RuleQuotation } from '../../services/rule.types';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Nháp',
  SENT: 'Đã gửi',
  UNDER_REVIEW: 'Đang xem xét',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Đã lưu trữ',
};

const signed = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}`;

function QuotationRow({ q }: { q: RuleQuotation }) {
  return (
    <li className="flex items-baseline justify-between gap-3 py-2">
      <div className="min-w-0">
        <Link to={`/quotes/${q.id}`} className="font-medium text-ink hover:underline">
          {q.tourName ?? `${q.quotationNumber} · v${q.versionNumber}`}
        </Link>
        <span className="text-caption text-ink-3"> · {STATUS_LABELS[q.status] ?? q.status}</span>
        <div className="truncate text-caption text-ink-3">
          {q.tourName && `${q.quotationNumber} · v${q.versionNumber} · `}
          {q.partnerName} · {formatDate(q.startDate)} → {formatDate(q.endDate)} · {q.itemCount} dòng
          {!q.enabled && ' · đã tắt trên báo giá'}
        </div>
      </div>
      {q.totalDelta !== null && q.totalDelta !== 0 && (
        <span className="shrink-0 text-table text-ink-2 tabular-nums">
          {signed(q.totalDelta)} {q.currencyCode}
        </span>
      )}
    </li>
  );
}

/** Báo giá đang có dòng điều chỉnh sinh từ quy tắc (theo lần tính giá gần nhất của từng báo giá). */
export function RuleQuotationsSection({ variant, ruleId }: { variant: 'rule' | 'exception'; ruleId: Id }) {
  const { data, isLoading, error } = useRuleQuotations(variant, ruleId);
  const current = (data?.quotations.length ?? 0) + (data?.hiddenDrafts ?? 0);
  const inactive = data?.inactive ?? 0;
  return (
    <section className="grid gap-1.5" aria-labelledby="rule-quotations-title">
      <h3 id="rule-quotations-title" className="text-label text-ink-3 uppercase">
        Báo giá đang dùng quy tắc{current > 0 && ` (${current})`}
      </h3>
      {isLoading ? (
        <p className="text-caption text-ink-3">Đang tải…</p>
      ) : error ? (
        <p className="text-caption text-danger">Chưa tải được danh sách báo giá.</p>
      ) : current === 0 && inactive === 0 ? (
        <p className="text-caption text-ink-3">Chưa áp vào báo giá nào.</p>
      ) : (
        <>
          {data!.quotations.length > 0 && (
            <ul className="divide-y divide-rule rounded-md border border-rule px-3">
              {data!.quotations.map((q) => (
                <QuotationRow key={q.id} q={q} />
              ))}
            </ul>
          )}
          {data!.hiddenDrafts > 0 && (
            <p className="text-caption text-ink-3">
              + {data!.hiddenDrafts} báo giá nháp của Sale khác (chỉ người tạo xem được chi tiết).
            </p>
          )}
          {current === 0 && <p className="text-caption text-ink-3">Không có báo giá hiện hành nào.</p>}
          {inactive > 0 && (
            <p className="text-caption text-ink-3">
              + {inactive} báo giá đã huỷ / lưu trữ hoặc phiên bản cũ — giữ lại để báo giá cũ còn truy được
              nguồn, nên quy tắc không xoá được (hãy Tạm tắt).
            </p>
          )}
        </>
      )}
    </section>
  );
}
