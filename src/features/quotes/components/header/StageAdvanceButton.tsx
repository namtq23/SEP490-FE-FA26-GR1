import { ArrowRightCircle, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { useAdvanceQuotationStage } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { NEXT_STAGE, STAGE_ACTION_LABEL } from '../../utils/fulfilment-stage';
import { ReasonDialog } from '../dialogs/ReasonDialog';
import { CompleteQuotationDialog } from './CompleteQuotationDialog';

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

  if (currentStage === 'DONE') {
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} disabled={stage.isPending}>
          <RotateCcw aria-hidden /> Mở lại chờ feedback
        </Button>
        <ReasonDialog
          open={open}
          onOpenChange={setOpen}
          title={`Mở lại chờ feedback cho ${quote.code}?`}
          description="Mở lại bản đã Hoàn tất để chờ thêm feedback khách."
          label="Lý do mở lại"
          placeholder="Vd: Khách báo thiếu feedback trưởng đoàn"
          confirmLabel="Mở lại"
          onConfirm={async (reason) => {
            await stage.mutateAsync({ id: quote.id, to: 'AWAITING_FEEDBACK', reason });
          }}
        />
      </>
    );
  }

  if (!nextStage) return null;

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} disabled={stage.isPending}>
        <ArrowRightCircle aria-hidden /> {STAGE_ACTION_LABEL[nextStage]}
      </Button>
      {nextStage === 'DONE' ? (
        <CompleteQuotationDialog
          open={open}
          onOpenChange={setOpen}
          quote={quote}
          pending={stage.isPending}
          onConfirm={(reason) => stage.mutateAsync({ id: quote.id, to: nextStage, reason })}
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
