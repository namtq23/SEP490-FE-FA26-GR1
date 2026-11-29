import { BadgePercent } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { Checkbox } from '@/components/ui/checkbox';
import type { AdjustmentLine } from '../../utils/pricing.types';

interface AdjustmentRowProps {
  adjustment: AdjustmentLine;
  unit: string;
  editable: boolean;
  /** Bật lại ngay; bỏ áp → hỏi lý do (bắt buộc). */
  onToggle: (enabled: boolean) => void;
}

/**
 * Dòng điều chỉnh quy tắc ngay dưới dòng bị áp (adjustment-row): thụt 24px, nền sheet-2,
 * "Phụ thu cuối tuần +15% (4–5★) — đêm Thứ Bảy 12/12" · "140,00 → 161,00 /phòng".
 * Bỏ áp: chữ ink-3 gạch ngang + "Bỏ áp: {lý do}".
 */
export function AdjustmentRow({ adjustment: a, unit, editable, onToggle }: AdjustmentRowProps) {
  const off = !a.enabled;
  return (
    <tr className="adjustment-row" data-off={off ? '' : undefined}>
      <td />
      <td colSpan={4} className="py-1 pl-6">
        <div className="flex min-w-0 items-center gap-1.5">
          <BadgePercent aria-hidden className="size-3.5 shrink-0 text-ink-3" strokeWidth={1.5} />
          <span className="min-w-0 truncate" title={`${a.ruleName} — ${a.basis}`}>
            {a.ruleName} — {a.basis}
            {off && (
              <span className="ml-2 inline-block text-ink-3 no-underline">
                · Bỏ áp{a.disabledReason ? `: ${a.disabledReason}` : ''}
              </span>
            )}
          </span>
        </div>
      </td>
      <td colSpan={2} className="pr-2 text-right whitespace-nowrap">
        <MoneyText value={a.unitBeforeUsd} currency="USD" hideSymbol /> →{' '}
        <MoneyText value={a.unitAfterUsd} currency="USD" hideSymbol className="font-semibold" />
        <span className="ml-0.5 text-ink-3">{unit}</span>
      </td>
      <td className="text-center">
        <Checkbox
          checked={a.enabled}
          disabled={!editable}
          onCheckedChange={(v) => onToggle(v === true)}
          aria-label={`${a.enabled ? 'Bỏ áp' : 'Áp lại'} quy tắc ${a.ruleName}`}
        />
      </td>
    </tr>
  );
}
