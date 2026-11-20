import { Banner, type BannerVariant } from '@/components/common/Banner';
import { statusMeta } from '@/components/common/StatusBadge';
import { formatDateTime } from '@/lib/format';
import { useQuotationStatusHistory } from '../../hooks/use-quotation-status-history';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { QuotationStatusEvent } from '../../services/quotation-status-history.api';
import type { Quotation, QuotationStatus } from '../../services/quotation.types';
import { formatLocalDate } from '../../utils/local-date';

const FE_STATUS: Record<string, QuotationStatus> = {
  DRAFT: 'draft',
  READY: 'draft',
  SENT: 'sent',
  UNDER_REVIEW: 'under_review',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
};

function statusLabel(raw: string): string {
  const key = FE_STATUS[raw];
  return key ? statusMeta('quotation', key).label : raw;
}

interface Config {
  variant: BannerVariant;
  title: string;
  fallback: string;
}

function bannerConfig(quote: Quotation, detail: BackendQuotationDetail): Config | null {
  const sentAt = formatLocalDate(quote.sentAt ?? detail.sentAt ?? undefined);
  switch (quote.status) {
    case 'sent':
      return {
        variant: 'warning',
        title: `Đã gửi ${sentAt} — chờ ${quote.partnerName} phản hồi`,
        fallback: 'Chỉ đọc. Đối tác đổi yêu cầu → tạo bản sửa.',
      };
    case 'under_review':
      return {
        variant: 'warning',
        title: `${quote.partnerName} đang xem xét bản gửi ${sentAt}`,
        fallback: 'Chỉ đọc. Chốt được thì “Xác nhận”; đối tác đổi yêu cầu thì tạo bản sửa.',
      };
    case 'confirmed':
      return {
        variant: 'success',
        title: `Đã xác nhận ngày ${formatLocalDate(quote.confirmedAt ?? detail.confirmedAt ?? undefined)}`,
        fallback: 'Chỉ đọc. Tổng đã chốt dùng cho báo cáo.',
      };
    case 'cancelled':
      return {
        variant: 'danger',
        title: `Đã huỷ ${formatLocalDate(quote.cancelledAt ?? detail.cancelledAt ?? undefined)}`,
        fallback: 'Chỉ đọc. Có thể nhân bản cho đoàn khác.',
      };
    default:
      return null;
  }
}

function StatusHistory({ events }: { events: QuotationStatusEvent[] }) {
  if (events.length === 0) return null;
  return (
    <details className="text-caption">
      <summary className="cursor-pointer">Lịch sử trạng thái ({events.length})</summary>
      <ol className="mt-1 flex flex-col gap-1">
        {events.map((event) => (
          <li key={event.id}>
            <span>{formatDateTime(event.changedAt)}</span>
            {' · '}
            <span>
              {event.fromStatus
                ? `${statusLabel(event.fromStatus)} → ${statusLabel(event.toStatus)}`
                : `Tạo mới: ${statusLabel(event.toStatus)}`}
            </span>
            {event.changedByName && <> · {event.changedByName}</>}
            {event.reason && <> — {event.reason}</>}
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Banner trạng thái + lý do đã nhập cho báo giá lấy từ API (bản mock có QuoteStateBanner riêng). */
export function ApiStatusBanner({ quote, detail }: { quote: Quotation; detail: BackendQuotationDetail }) {
  const config = bannerConfig(quote, detail);
  const reason = quote.statusReason ?? detail.statusReason ?? undefined;
  const history = useQuotationStatusHistory(quote.id, config !== null);

  if (!config) return null;

  return (
    <div className="flex flex-col gap-1">
      <Banner
        variant={config.variant}
        title={config.title}
        detail={reason ? `Lý do: ${reason}` : config.fallback}
      />
      <StatusHistory events={history.data ?? []} />
    </div>
  );
}
