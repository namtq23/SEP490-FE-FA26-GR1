import { ArrowRightCircle, CheckCheck, Copy, Hourglass, PencilLine, Save, Send } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatMoney, formatPercent } from '@/lib/format';
import {
  useAdvanceQuotationStage,
  useCancelQuotation,
  useConfirmQuotation,
  useDuplicateQuotation,
  useMarkQuotationSent,
  useMarkQuotationUnderReview,
  useReopenQuotation,
} from '../../hooks/use-quotes';
import type { FulfilmentStage, Quotation } from '../../services/quotation.types';
import { NEXT_STAGE, STAGE_ACTION_LABEL, isReopenToAwaitingFeedback } from '../../utils/fulfilment-stage';
import { nextRevisionNumber } from '../../utils/revision';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { ReasonDialog } from '../dialogs/ReasonDialog';
import { PrintLinks } from './PrintLinks';
import { QuoteMoreMenu } from './QuoteMoreMenu';

type DialogKind = 'send' | 'review' | 'confirm' | 'reopen' | 'cancel' | 'stage' | 'stage-reopen' | null;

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
  const review = useMarkQuotationUnderReview();
  const confirm = useConfirmQuotation();
  const reopen = useReopenQuotation();
  const cancel = useCancelQuotation();
  const duplicate = useDuplicateQuotation();
  const stage = useAdvanceQuotationStage();
  const live = !quote.supersededById;
  const isDraft = quote.status === 'draft' && live && canAct;
  const isSent = quote.status === 'sent' && live && canAct;
  const isUnderReview = quote.status === 'under_review' && live && canAct;
  /** Đã gửi hoặc đang xem xét: vẫn xác nhận / huỷ / mở lại được. */
  const awaitingPartner = isSent || isUnderReview;
  const closed = (quote.status === 'confirmed' || quote.status === 'cancelled') && canAct;
  const close = (open: boolean) => !open && setDialog(null);

  /** UC-D01: bước vận hành sau xác nhận — chỉ hiện khi báo giá Đã xác nhận còn hiệu lực. */
  const currentStage = quote.status === 'confirmed' && live && canAct ? quote.fulfilmentStage : undefined;
  const nextStage = currentStage ? NEXT_STAGE[currentStage] : undefined;
  const stageTo: FulfilmentStage | undefined =
    dialog === 'stage' ? nextStage : dialog === 'stage-reopen' ? 'AWAITING_FEEDBACK' : undefined;
  const onAdvanceStage = (reason?: string) =>
    stageTo ? stage.mutateAsync({ id: quote.id, to: stageTo, reason }) : Promise.resolve();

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
      {awaitingPartner && (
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
        <Button variant="outline" onClick={() => setDialog('review')} disabled={review.isPending}>
          <Hourglass aria-hidden /> Đối tác đang xem xét
        </Button>
      )}
      {awaitingPartner && (
        <Button onClick={() => setDialog('confirm')} disabled={confirm.isPending}>
          <CheckCheck aria-hidden /> Xác nhận
        </Button>
      )}
      {nextStage && (
        <Button onClick={() => setDialog('stage')} disabled={stage.isPending}>
          <ArrowRightCircle aria-hidden /> {STAGE_ACTION_LABEL[nextStage]}
        </Button>
      )}
      <QuoteMoreMenu
        quote={quote}
        onDuplicate={isDraft || awaitingPartner ? onDuplicate : undefined}
        onCancel={isDraft || awaitingPartner ? () => setDialog('cancel') : undefined}
        onReopenStage={currentStage === 'DONE' ? () => setDialog('stage-reopen') : undefined}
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
          if (await flush()) send.mutate({ id: quote.id });
        }}
      />
      <ReasonDialog
        open={dialog === 'review'}
        onOpenChange={close}
        title={`Đánh dấu ${quote.code} đang được xem xét?`}
        description={`${quote.partnerName} đã nhận báo giá nhưng chưa chốt. Ghi lý do để cả nhóm biết đang chờ gì.`}
        label="Lý do đang xem xét"
        placeholder="Vd: Đối tác so sánh vối 2 nhà cung cấp khác, hạn trả lỡi 25/11"
        confirmLabel="Đánh dấu đang xem xét"
        onConfirm={async (reason) => {
          await review.mutateAsync({ id: quote.id, reason });
        }}
      />
      <ReasonDialog
        open={dialog === 'confirm'}
        onOpenChange={close}
        title={`Xác nhận ${quote.code}?`}
        description={`${quote.partnerName} đã đồng ý. Báo giá chuyển sang Đã xác nhận, chỉ đọc; chỉ còn Nhân bản và Xem bản in.`}
        label="Căn cứ xác nhận"
        placeholder="Vd: Đối tác đồng ý phương án A qua email ngày 20/11"
        confirmLabel="Xác nhận"
        onConfirm={async (reason) => {
          await confirm.mutateAsync({ id: quote.id, reason });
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
      {stageTo && !isReopenToAwaitingFeedback(currentStage, stageTo) && stageTo !== 'DONE' && (
        <ConfirmDialog
          open={dialog === 'stage'}
          onOpenChange={close}
          title={`${STAGE_ACTION_LABEL[stageTo]} cho ${quote.code}?`}
          description={`Báo giá chuyển bước vận hành sang "${STAGE_ACTION_LABEL[stageTo]}".`}
          confirmLabel={STAGE_ACTION_LABEL[stageTo] ?? 'Chuyển bước'}
          pending={stage.isPending}
          onConfirm={async () => {
            try {
              await onAdvanceStage();
              setDialog(null);
            } catch {
              // Lỗi đã báo bằng toast; giữ hộp thoại để thử lại.
            }
          }}
        />
      )}
      {stageTo === 'DONE' && (
        <ReasonDialog
          open={dialog === 'stage'}
          onOpenChange={close}
          title={`Hoàn tất ${quote.code}?`}
          description="Đánh dấu đã nhập feedback và kết thúc vận hành đoàn."
          label="Căn cứ hoàn tất"
          placeholder="Vd: Đã nhập feedback khách ngày 20/11"
          confirmLabel="Hoàn tất"
          onConfirm={async (reason) => {
            await onAdvanceStage(reason);
          }}
        />
      )}
      <ReasonDialog
        open={dialog === 'stage-reopen'}
        onOpenChange={close}
        title={`Mở lại chờ feedback cho ${quote.code}?`}
        description="Mở lại bản đã Hoàn tất để chờ thêm feedback khách."
        label="Lý do mở lại"
        placeholder="Vd: Khách báo thiếu feedback trưởng đoàn"
        confirmLabel="Mở lại"
        onConfirm={async (reason) => {
          await onAdvanceStage(reason);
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
