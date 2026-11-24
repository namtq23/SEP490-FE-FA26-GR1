import { ArrowRightCircle } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuotationFeedback } from '../../hooks/use-quotation-feedback';
import { useAdvanceQuotationStage } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { NEXT_STAGE, STAGE_ACTION_LABEL } from '../../utils/fulfilment-stage';
import { ReasonDialog } from '../dialogs/ReasonDialog';

/**
 * UC-D01: nút chuyển bước vận hành kế tiếp (Chuẩn bị đoàn/Đang chạy/Chờ feedback/Hoàn tất).
 * Dùng chung cho cả trang Nháp (QuoteActions) và trang báo giá Đã xác nhận (ApiBuilderHeader).
 * Bước Hoàn tất bị chặn khi chưa có feedback khách thật (UC-D04/D06) — các bước khác chưa có
 * dữ liệu thật để chặn (UC-D02/D03/D05 chưa làm) nên luôn cho phép.
 */
export function StageAdvanceButton({ quote, canAct }: { quote: Quotation; canAct: boolean }) {
  const [open, setOpen] = useState(false);
  const stage = useAdvanceQuotationStage();
  const live = !quote.supersededById;
  const currentStage = quote.status === 'confirmed' && live && canAct ? quote.fulfilmentStage : undefined;
  const nextStage = currentStage ? NEXT_STAGE[currentStage] : undefined;

  const feedback = useQuotationFeedback(quote.id);
  const stageBlockedReason =
    nextStage === 'DONE' && (feedback.data?.count ?? 0) === 0
      ? 'Chưa có feedback khách hàng — nhập feedback trước khi Hoàn tất.'
      : undefined;

  if (!nextStage) return null;

  const advanceButton = (
    <Button
      size="sm"
      onClick={() => setOpen(true)}
      disabled={stage.isPending || !!stageBlockedReason}
    >
      <ArrowRightCircle aria-hidden /> {STAGE_ACTION_LABEL[nextStage]}
    </Button>
  );

  return (
    <>
      {stageBlockedReason ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="rounded-md focus-visible:outline-2 focus-visible:outline-ring">
              {advanceButton}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-72">{stageBlockedReason}</TooltipContent>
        </Tooltip>
      ) : (
        advanceButton
      )}
      {nextStage === 'DONE' ? (
        <ReasonDialog
          open={open}
          onOpenChange={setOpen}
          title={`Hoàn tất ${quote.code}?`}
          description="Đánh dấu đã nhập feedback và kết thúc vận hành đoàn."
          label="Căn cứ hoàn tất"
          placeholder="Vd: Đã nhập feedback khách ngày 20/11"
          confirmLabel="Hoàn tất"
          onConfirm={async (reason) => {
            await stage.mutateAsync({ id: quote.id, to: nextStage, reason });
          }}
        />
      ) : (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title={`${STAGE_ACTION_LABEL[nextStage]} cho ${quote.code}?`}
          description={`Báo giá chuyển bước vận hành sang "${STAGE_ACTION_LABEL[nextStage]}".`}
          confirmLabel={STAGE_ACTION_LABEL[nextStage] ?? 'Chuyển bước'}
          pending={stage.isPending}
          onConfirm={async () => {
            try {
              await stage.mutateAsync({ id: quote.id, to: nextStage });
              setOpen(false);
            } catch {
              // Lỗi đã báo bằng toast; giữ hộp thoại để thử lại.
            }
          }}
        />
      )}
    </>
  );
}
