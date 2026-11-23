import { useState } from 'react';
import type { QuotationCommand } from '../../services/quotation-workspace.api';
import { ReasonDialog } from '../dialogs/ReasonDialog';

interface Pending {
  ruleId: number;
  itemId?: number;
  name: string;
  scope: string;
}

/**
 * Bật/tắt quy tắc giá trên báo giá thật. Bật lại gửi ngay; bỏ áp hỏi lý do (bắt buộc) rồi gửi.
 * `itemId` trống = áp cho mọi dòng của quy tắc.
 */
export function useApiRuleToggle(run: (command: QuotationCommand) => void) {
  const [pending, setPending] = useState<Pending | null>(null);
  const toggle = (ruleId: number, enabled: boolean, name: string, itemId?: number, scope = 'mọi dòng') => {
    if (enabled) run({ kind: 'rule', ruleId, itemId, enabled: true });
    else setPending({ ruleId, itemId, name, scope });
  };
  const dialog = (
    <ReasonDialog
      open={!!pending}
      onOpenChange={(open) => !open && setPending(null)}
      title={`Bỏ áp “${pending?.name ?? ''}”?`}
      description={`Áp dụng cho ${pending?.scope ?? ''}. Máy chủ tính lại giá vốn, giá bán và tổng ngay.`}
      label="Lý do bỏ áp"
      placeholder="Vd: Đối tác đã chốt giá trọn gói với khách sạn"
      confirmLabel="Bỏ áp quy tắc"
      onConfirm={(reason) => {
        if (pending)
          run({ kind: 'rule', ruleId: pending.ruleId, itemId: pending.itemId, enabled: false, reason });
        setPending(null);
      }}
    />
  );
  return { toggle, dialog };
}
