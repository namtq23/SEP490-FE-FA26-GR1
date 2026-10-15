import { useState } from 'react';
import type { Id } from '@/types/common';
import type { BuilderActions } from '../hooks/use-builder-actions';
import type { Quotation, QuotationItem } from '../services/quotation.types';
import type { AdjustmentLine, QuotationCalculation } from '../utils/pricing.types';
import { ReasonDialog } from './dialogs/ReasonDialog';
import { itemNames } from './itinerary/item-meta';

interface PendingDisable {
  ruleId: Id;
  name: string;
  itemIds: Id[];
  scope: string;
}

/**
 * Bỏ áp / áp lại quy tắc (AdjustmentRow ở dòng hoặc checkbox ở panel tổng). Bỏ áp ở một trong hai nơi
 * → hỏi lý do (bắt buộc); dòng gạch ngang kèm lý do, tổng tính lại.
 */
export function useRuleToggle(
  quote: Quotation,
  calculation: QuotationCalculation | undefined,
  actions: BuilderActions,
) {
  const [pending, setPending] = useState<PendingDisable | null>(null);

  const itemsOfRule = (ruleId: Id): Id[] =>
    (calculation?.items ?? [])
      .filter((c) => c.adjustments.some((a) => a.ruleId === ruleId) || c.focFromRuleId === ruleId)
      .map((c) => c.itemId);

  const fromRow = (item: QuotationItem, adjustment: AdjustmentLine, enabled: boolean) => {
    if (enabled) return void actions.setRule(adjustment.ruleId, [item.id], true);
    setPending({
      ruleId: adjustment.ruleId,
      name: adjustment.ruleName,
      itemIds: [item.id],
      scope: `${itemNames(item).primary} · Ngày ${item.dayNo}`,
    });
  };

  const fromPanel = (ruleId: Id, enabled: boolean, name: string) => {
    if (enabled) {
      const off = quote.ruleDecisions.filter((d) => d.ruleId === ruleId && !d.enabled).map((d) => d.itemId);
      return void actions.setRule(ruleId, off, true);
    }
    const itemIds = itemsOfRule(ruleId);
    setPending({ ruleId, name, itemIds, scope: `${itemIds.length} dịch vụ` });
  };

  const dialog = (
    <ReasonDialog
      open={!!pending}
      onOpenChange={(open) => !open && setPending(null)}
      title={`Bỏ áp “${pending?.name ?? ''}”?`}
      description={`Áp dụng cho ${pending?.scope ?? ''}. Tổng tính lại ngay; dòng điều chỉnh gạch ngang kèm lý do.`}
      label="Lý do bỏ áp"
      placeholder="Vd: Đối tác đã chốt giá trọn gói với khách sạn"
      confirmLabel="Bỏ áp quy tắc"
      onConfirm={async (reason) => {
        if (!pending) return;
        const result = await actions.setRule(pending.ruleId, pending.itemIds, false, reason);
        if (!result) throw new Error('Chưa bỏ áp được');
      }}
    />
  );

  return { fromRow, fromPanel, dialog };
}
