import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { statusMeta } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatLocalDate } from '../../utils/local-date';
import { useQuotation } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { latestRevision, revisionLabel } from '../../utils/revision';

interface QuoteStateBannerProps {
  quote: Quotation;
  revisions: Quotation[];
  canAct: boolean;
  ownerName: string;
}

function LinkAction({ to, children }: { to: string; children: string }) {
  return (
    <Button variant="outline" size="sm" asChild>
      <Link to={to}>{children}</Link>
    </Button>
  );
}

/** Một banner mỗi trang theo trạng thái (EXPERIENCE › State Patterns › Báo giá). */
export function QuoteStateBanner({ quote, revisions, canAct, ownerName }: QuoteStateBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const { data: source } = useQuotation(quote.status === 'draft' ? quote.clonedFromId : undefined);

  if (quote.status === 'cancelled') {
    return (
      <Banner
        variant="danger"
        title={`Đã huỷ ${formatLocalDate(quote.cancelledAt)}${quote.cancelReason ? ` — ${quote.cancelReason}` : ''}`}
        detail="Chỉ đọc. Có thể nhân bản cho đoàn khác."
      />
    );
  }
  if (quote.supersededById) {
    const latest = latestRevision(revisions, quote.code);
    return (
      <Banner
        variant="info"
        title={`Bản đã gửi ${formatLocalDate(quote.sentAt)} — giữ để đối chiếu, chỉ đọc`}
        detail={
          latest
            ? `Đã có ${revisionLabel(latest.revision)} (${latest.status === 'draft' ? 'Nháp' : 'đã gửi lại'}).`
            : undefined
        }
        action={
          latest && (
            <LinkAction to={`/quotes/${latest.id}`}>{`Mở ${revisionLabel(latest.revision)}`}</LinkAction>
          )
        }
      />
    );
  }
  if (quote.status === 'sent') {
    return (
      <Banner
        variant="warning"
        title={`Đã gửi ${formatLocalDate(quote.sentAt)} — chờ ${quote.partnerName} phản hồi`}
        detail="Chỉ đọc. Đối tác đổi yêu cầu → “Mở lại chỉnh sửa” để tạo bản sửa."
      />
    );
  }
  if (quote.status === 'under_review') {
    return (
      <Banner
        variant="warning"
        title={`${quote.partnerName} đang xem xét bản gửi ${formatLocalDate(quote.sentAt)}`}
        detail={
          quote.statusReason
            ? `Lý do: ${quote.statusReason}`
            : 'Chỉ đọc. Chốt được thì “Xác nhận”; đối tác đổi yêu cầu thì “Mở lại chỉnh sửa”.'
        }
      />
    );
  }
  if (quote.status === 'confirmed') {
    const stageLabel = quote.fulfilmentStage
      ? statusMeta('quotationStage', quote.fulfilmentStage).label
      : undefined;
    return (
      <Banner
        variant="success"
        title={`Đã xác nhận ngày ${formatLocalDate(quote.confirmedAt)}${stageLabel ? ` — ${stageLabel}` : ''}`}
        detail={
          quote.statusReason
            ? `${quote.statusReason} — chỉ đọc, tổng đã chốt dùng cho báo cáo.`
            : 'Chỉ đọc. Tổng đã chốt dùng cho báo cáo.'
        }
      />
    );
  }
  if (quote.revision > 0 && quote.previousRevisionId) {
    const previous = revisions.find((r) => r.id === quote.previousRevisionId);
    return (
      <Banner
        variant="info"
        title={`${revisionLabel(quote.revision)} của bản đã gửi${previous?.sentAt ? ` ${formatLocalDate(previous.sentAt).slice(0, 5)}` : ''}`}
        detail="Sửa xong thì “Ghi nhận đã gửi” lại."
        action={<LinkAction to={`/quotes/${quote.previousRevisionId}`}>Xem bản đã gửi</LinkAction>}
      />
    );
  }
  if (!canAct) {
    return <Banner variant="info" title={`Báo giá của ${ownerName} — chỉ xem`} />;
  }
  if (quote.clonedFromId && !dismissed) {
    return (
      <Banner
        variant="info"
        title={`Nhân bản từ ${source?.code ?? 'báo giá khác'}`}
        detail="Dòng giữ giá vốn đã chụp; dòng đã hết hiệu lực trước ngày dùng bị gắn cờ."
        action={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Đóng thông báo"
            onClick={() => setDismissed(true)}
          >
            <X aria-hidden />
          </Button>
        }
      />
    );
  }
  return null;
}
