import { StatusBadge, statusMeta } from '@/components/common/StatusBadge';
import { formatDateTime } from '@/lib/format';
import { useQuotationStatusHistory } from '../../hooks/use-quotation-status-history';
import type { Quotation, QuotationStatus } from '../../services/quotation.types';

const FE_STATUS: Partial<Record<string, QuotationStatus>> = {
  DRAFT: 'draft',
  READY: 'draft',
  SENT: 'sent',
  UNDER_REVIEW: 'under_review',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
};

function label(raw: string): string {
  const key = FE_STATUS[raw];
  return key ? statusMeta('quotation', key).label : raw;
}

/** Dòng thời gian đổi trạng thái, mới nhất trước — nơi duy nhất xem lại lý do đã nhập. */
export function ApiStatusHistory({ quote }: { quote: Quotation }) {
  const { data, isLoading, error } = useQuotationStatusHistory(quote.id);
  const events = data ?? [];

  if (isLoading) return <p className="text-caption text-ink-3">Đang tải lịch sử trạng thái…</p>;
  if (error) return <p className="text-caption text-ink-3">Chưa tải được lịch sử trạng thái.</p>;
  if (events.length === 0)
    return <p className="text-caption text-ink-3">Chưa có lần đổi trạng thái nào.</p>;

  return (
    <ol className="ml-1 flex flex-col border-l border-rule">
      {events.map((event) => {
        const to = FE_STATUS[event.toStatus];
        return (
          <li key={event.id} className="relative flex flex-col gap-1 pb-4 pl-4 last:pb-0">
            <span
              aria-hidden
              className="absolute top-2 -left-[3.5px] size-1.5 rounded-full bg-ink-3"
            />
            <div className="flex flex-wrap items-center gap-2">
              {to ? (
                <StatusBadge entity="quotation" status={to} />
              ) : (
                <span className="text-body font-medium">{label(event.toStatus)}</span>
              )}
              {event.fromStatus && (
                <span className="text-caption text-ink-3">từ {label(event.fromStatus)}</span>
              )}
              <time className="ml-auto text-caption text-ink-3" dateTime={event.changedAt}>
                {formatDateTime(event.changedAt)}
              </time>
            </div>
            {event.reason && <p className="text-body">{event.reason}</p>}
            <p className="text-caption text-ink-3">{event.changedByName ?? 'Hệ thống'}</p>
          </li>
        );
      })}
    </ol>
  );
}
