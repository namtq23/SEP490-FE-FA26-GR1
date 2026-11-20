import { Banner, type BannerVariant } from '@/components/common/Banner';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import { formatLocalDate } from '../../utils/local-date';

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

/**
 * Banner trạng thái + lý do của trạng thái hiện tại (bản mock có QuoteStateBanner riêng).
 * Lịch sử đầy đủ nằm ở tab “Lịch sử trạng thái” cuối trang, không lặp ở đây.
 */
export function ApiStatusBanner({ quote, detail }: { quote: Quotation; detail: BackendQuotationDetail }) {
  const config = bannerConfig(quote, detail);
  const reason = quote.statusReason ?? detail.statusReason ?? undefined;

  if (!config) return null;

  return (
    <Banner
      variant={config.variant}
      title={config.title}
      detail={reason ? `Lý do: ${reason}` : config.fallback}
    />
  );
}
