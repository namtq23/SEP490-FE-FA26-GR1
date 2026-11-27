import { ChevronRight, ClipboardCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { canApproveQuotation } from '@/lib/permissions';
import { usePendingApprovalQuotations } from '../../hooks/use-quotation-approval';

const money = (n: number, currency: string) =>
  `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${currency}`;

/**
 * Báo giá chờ Tổng quản duyệt (duyệt báo giá tùy chọn). Chỉ hiện với người có quyền `quotation.approve`
 * và khi có báo giá đang chờ; bấm một dòng để mở báo giá và Duyệt / Trả về.
 */
export function QuoteApprovalQueue() {
  const { user, codes } = usePermissions();
  const enabled = canApproveQuotation(user, codes);
  const queue = usePendingApprovalQuotations(enabled);
  if (!enabled) return null;
  if (queue.isError)
    return <Banner variant="danger" title="Chưa tải được báo giá chờ duyệt" detail={queue.error.message} />;
  const rows = (queue.data ?? []).filter((q) => String(q.createdBy) !== String(user?.id));
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="quote-approval-queue" className="flex flex-col gap-2 rounded-lg border p-3">
      <h2 id="quote-approval-queue" className="flex items-center gap-2 text-body font-semibold">
        <ClipboardCheck aria-hidden className="size-4 text-gold-ink" />
        Báo giá chờ bạn duyệt ({rows.length})
      </h2>
      <ul className="flex flex-col divide-y">
        {rows.map((q) => (
          <li key={q.id}>
            <Link
              to={`/quotes/${q.id}`}
              className="flex items-center gap-3 py-2 text-table hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="min-w-0 flex-1 truncate font-semibold">
                {q.quotationNumber} v{q.versionNumber} · {q.tourName}
              </span>
              {q.createdByName && (
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sheet-2 px-2.5 py-0.5 font-semibold text-ink"
                  title="Người tạo báo giá"
                >
                  <UserRound aria-hidden className="size-4 text-gold-ink" />
                  {q.createdByName}
                </span>
              )}
              <span className="whitespace-nowrap tabular-nums">{money(q.totalAmount, q.currencyCode)}</span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
