import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { QuotationItem } from '../../services/quotation.types';
import type { ItemCalc } from '../../utils/pricing.types';
import type { RowHandlers } from './ItineraryRow';
import styles from './LineNotesCell.module.css';

interface Props {
  item: QuotationItem;
  calc: ItemCalc;
  editable: boolean;
  onEdit: RowHandlers['onEdit'];
  onToggleRule: RowHandlers['onToggleRule'];
}

/** Ghi chú riêng và cảnh báo/quy tắc của đúng dịch vụ, không tách thành hàng phụ. */
export function LineNotesCell({ item, calc, editable, onEdit, onToggleRule }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.note ?? '');
  const commit = () => {
    if (draft.trim() !== (item.note ?? '')) onEdit(item.id, { note: draft.trim() });
    setEditing(false);
  };
  const single = calc.singleSupplement;
  const hasDetails =
    calc.flags.length > 0 || calc.adjustments.length > 0 || calc.focQty > 0 || single !== undefined;

  return (
    <td
      className={cn(
        styles.notes,
        calc.flags.length > 0 && styles.warningNotes,
        !!item.option && item.serviceType === 'hotel' && styles.optionNotes,
      )}
    >
      {calc.flags.map((flag) => (
        <p
          key={flag.code}
          className={cn(styles.flag, flag.tone === 'danger' ? 'text-danger' : 'text-gold-ink')}
        >
          <TriangleAlert aria-hidden className="size-3 shrink-0" />
          <span>{flag.detail ?? flag.label}</span>
        </p>
      ))}
      {calc.focQty > 0 && (
        <p className="text-success">
          Áp dụng FOC NCC: {calc.focQty} {item.serviceType === 'hotel' ? 'phòng' : 'khách'}.
        </p>
      )}
      {single?.manual && (
        <p className="text-ink-2">
          Phụ thu phòng đơn (nhập tay): <strong>{formatNumber(single.totalUsd, 2)}</strong> (cộng vào tổng)
        </p>
      )}
      {single && !single.manual && (
        <p className="text-ink-2">
          Phụ thu phòng đơn: {formatNumber(single.rooms)} phòng × {formatNumber(single.nights)} đêm ×{' '}
          {formatNumber(single.unitUsd, 2)} = <strong>{formatNumber(single.totalUsd, 2)}</strong> (cộng vào
          tổng)
        </p>
      )}
      {calc.adjustments.map((adjustment) => (
        <label key={adjustment.ruleId} className={styles.rule}>
          <Checkbox
            checked={adjustment.enabled}
            disabled={!editable}
            onCheckedChange={(checked) => onToggleRule(item, adjustment, checked === true)}
            aria-label={`${adjustment.enabled ? 'Bỏ áp' : 'Áp lại'} quy tắc ${adjustment.ruleName}`}
          />
          <span className={cn(!adjustment.enabled && 'text-ink-3 line-through')}>
            {adjustment.ruleName}
            {adjustment.disabledReason && ` · Bỏ áp: ${adjustment.disabledReason}`}
          </span>
        </label>
      ))}
      {editing ? (
        <textarea
          autoFocus
          aria-label={`Ghi chú của ${item.serviceName}`}
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setEditing(false);
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commit();
            }
          }}
          className={styles.noteInput}
        />
      ) : editable ? (
        <button
          type="button"
          aria-label={`Sửa ghi chú của ${item.serviceName}`}
          className={cn(styles.noteButton, hasDetails && !item.note && styles.emptyNote)}
          onClick={() => {
            setDraft(item.note ?? '');
            setEditing(true);
          }}
        >
          {item.note || (hasDetails ? '+ Ghi chú' : '—')}
        </button>
      ) : item.note ? (
        <p>{item.note}</p>
      ) : !hasDetails ? (
        '—'
      ) : null}
    </td>
  );
}
