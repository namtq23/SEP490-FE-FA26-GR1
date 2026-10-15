import { CheckCheck, Copy, PencilLine, Save, Send } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatMoney, formatPercent } from '@/lib/format';
import {
  useCancelQuotation,
  useConfirmQuotation,
  useDuplicateQuotation,
  useMarkQuotationSent,
  useReopenQuotation,
} from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { nextRevisionNumber } from '../../utils/revision';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { ReasonDialog } from '../dialogs/ReasonDialog';
import { PrintLinks } from './PrintLinks';
import { QuoteMoreMenu } from './QuoteMoreMenu';

type DialogKind = 'send' | 'confirm' | 'reopen' | 'cancel' | null;

interface QuoteActionsProps {
  quote: Quotation;
  calculation: QuotationCalculation | undefined;
  /** Có quyền thao tác (Sale chủ báo giá). */
  canAct: boolean;
  /** Lưu phần đang chờ trước khi chuyển trạng thái. */
  flush: () => Promise<boolean>;
  revisions: Pick<Quotation, 'code' | 'revision'>[];
}

/**
 * Hành động đầu trang theo trạng thái (state-machines + PM uỷ quyền): Nháp → Lưu nháp · Xem bản in ·
 * Ghi nhận đã gửi; Đã gửi → Mở lại chỉnh sửa · Xem bản in · Xác nhận; Đã xác nhận/Huỷ → Nhân bản · Xem bản in.
 */
export function QuoteActions({ quote, calculation, canAct, flush, revisions }: QuoteActionsProps) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const send = useMarkQuotationSent();
  const confirm = useConfirmQuotation();
  const reopen = useReopenQuotation();
  const cancel = useCancelQuotation();
  const duplicate = useDuplicateQuotation();
  const live = !quote.supersededById;
  const isDraft = quote.status === 'draft' && live && canAct;
  const isSent = quote.status === 'sent' && live && canAct;
  const closed = (quote.status === 'confirmed' || quote.status === 'cancelled') && canAct;
  const close = (open: boolean) => !open && setDialog(null);

  const onDuplicate = () =>
    duplicate.mutate(quote.id, { onSuccess: (copy) => navigate(`/quotes/${copy.id}`) });
  const blockers = calculation?.blockers ?? [];
  const t = calculation?.totals;

  const sendButton = (
    <Button disabled={!calculation?.canSend || send.isPending} onClick={() => setDialog('send')}>
      <Send aria-hidden /> Ghi nhận đã gửi
    </Button>
  );

  return (
    <>
      {isDraft && (
        <Button variant="outline" onClick={async () => (await flush()) && toast.success('Đã lưu nháp')}>
          <Save aria-hidden /> Lưu nháp
        </Button>
      )}
      {isSent && (
        <Button variant="outline" onClick={() => setDialog('reopen')}>
          <PencilLine aria-hidden /> Mở lại chỉnh sửa
        </Button>
      )}
      {closed && (
        <Button variant="outline" onClick={onDuplicate} disabled={duplicate.isPending}>
          <Copy aria-hidden /> Nhân bản
        </Button>
      )}
      <PrintLinks quoteId={quote.id} />
      {isDraft &&
        (blockers.length > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="rounded-md focus-visible:outline-2 focus-visible:outline-ring">
                {sendButton}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-72">
              Chưa gửi được: {blockers.map((b) => b.message).join(' · ')}
            </TooltipContent>
          </Tooltip>
        ) : (
          sendButton
        ))}
      {isSent && (
        <Button onClick={() => setDialog('confirm')} disabled={confirm.isPending}>
          <CheckCheck aria-hidden /> Xác nhận
        </Button>
      )}
      <QuoteMoreMenu
        quote={quote}
        onDuplicate={isDraft || isSent ? onDuplicate : undefined}
        onCancel={isDraft || isSent ? () => setDialog('cancel') : undefined}
      />

      <ConfirmDialog
        open={dialog === 'send'}
        onOpenChange={close}
        title={`Ghi nhận đã gửi ${quote.code}?`}
        description={
          <>
            <p>
              Báo giá chuyển sang Đã gửi và chỉ đọc; tổng được chốt
              {t
                ? ` ở ${formatMoney(t.pricePerPaxUsd, 'USD')}/pax · lãi gộp ${formatPercent(t.marginPct, 2)}`
                : ''}
              .
            </p>
            {!!calculation?.warnings.length && (
              <p className="mt-2 text-gold-ink">
                Còn {calculation.warnings.length} cảnh báo — không chặn gửi.
              </p>
            )}
          </>
        }
        confirmLabel="Ghi nhận đã gửi"
        onConfirm={async () => {
          setDialog(null);
          if (await flush()) send.mutate(quote.id);
        }}
      />
      <ConfirmDialog
        open={dialog === 'confirm'}
        onOpenChange={close}
        title={`Xác nhận ${quote.code}?`}
        description={`${quote.partnerName} đã đồng ý. Báo giá chuyển sang Đã xác nhận, chỉ đọc; chỉ còn Nhân bản và Xem bản in.`}
        confirmLabel="Xác nhận"
        onConfirm={() => {
          setDialog(null);
          confirm.mutate(quote.id);
        }}
      />
      <ConfirmDialog
        open={dialog === 'reopen'}
        onOpenChange={close}
        title={`Tạo Bản sửa ${nextRevisionNumber(revisions, quote.code)}?`}
        description="Bản đã gửi được giữ để đối chiếu (chỉ đọc). Bản sửa là Nháp, sửa được và gửi lại."
        confirmLabel="Mở lại chỉnh sửa"
        onConfirm={() => {
          setDialog(null);
          reopen.mutate(quote.id, { onSuccess: (q) => navigate(`/quotes/${q.id}`) });
        }}
      />
      <ReasonDialog
        open={dialog === 'cancel'}
        onOpenChange={close}
        title={`Huỷ báo giá ${quote.code}?`}
        description="Báo giá chuyển sang Huỷ, chỉ đọc. Vẫn nhân bản được cho đoàn khác."
        label="Lý do huỷ"
        placeholder="Vd: Đối tác chọn công ty khác"
        confirmLabel="Huỷ báo giá"
        destructive
        onConfirm={async (reason) => {
          await flush();
          await cancel.mutateAsync({ id: quote.id, reason });
        }}
      />
    </>
  );
}
