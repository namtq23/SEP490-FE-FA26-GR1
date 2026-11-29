import type { ReactNode } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import type { RowMenuItem } from '@/components/common/RowMenu';
import { cn } from '@/lib/utils';
import type { Id } from '@/types/common';
import type { QuotationItemPatch } from '../../services/quotation.service';
import type { QuotationDay, QuotationItem } from '../../services/quotation.types';
import type { AdjustmentLine, ItemCalc } from '../../utils/pricing.types';
import { InlineNumberCell } from './InlineNumberCell';
import { itemNames, lineCostUsd } from './item-meta';
import { LineNotesCell } from './LineNotesCell';
import { Pencil, TriangleAlert } from 'lucide-react';
import styles from './ItineraryRow.module.css';
import { RowMenu } from './RowMenu';
import { VISA_MOVED_HINT } from '@/features/tours/services/tours.types';
import { SwapPopover } from '../swap/SwapPopover';

export interface RowHandlers {
  onEdit: (itemId: Id, patch: QuotationItemPatch) => void;
  onSelectOption: (item: QuotationItem) => void;
  onToggleRule: (item: QuotationItem, adjustment: AdjustmentLine, enabled: boolean) => void;
  onMove: (itemId: Id, dayNo: number) => void;
  onDuplicate: (itemId: Id) => void;
  onRemove: (itemId: Id) => void;
  onPeek: (item: QuotationItem) => void;
  onDetail?: (item: QuotationItem) => void;
  /** #176: nhãn phạm vi phương án sau tên dịch vụ (Chung / Riêng B). */
  rowTag?: (item: QuotationItem) => ReactNode;
  /** #176: thao tác theo phương án trong menu ⋯ (tách riêng, bỏ khỏi phương án, dùng chung). */
  rowActions?: (item: QuotationItem) => RowMenuItem[];
}

interface ItineraryRowProps extends RowHandlers {
  item: QuotationItem;
  calc: ItemCalc;
  days: QuotationDay[];
  editable: boolean;
  /** Dòng trong khối phương án (KS hoặc dịch vụ khác): ô chữ cái A/B/C thay icon. */
  asOption?: boolean;
  highlighted?: boolean;
}

/**
 * Dòng lịch trình (itinerary-row, 32px): icon loại · dịch vụ/NCC + cờ · SL · FOC NCC · Vốn/đv (chỉ đọc)
 * · Bán/đv · Thành tiền · ⋯. Dòng KS không thuộc phương án đang chọn: thành tiền trong ngoặc, mờ.
 */
export function ItineraryRow(props: ItineraryRowProps) {
  const { item, calc, days, editable: canEdit, asOption, highlighted } = props;
  // UC-D09: dòng visa cũ chỉ còn xem hoặc xoá — visa xử lý ở bước đoàn khách.
  const legacyVisa = item.serviceType === 'visa';
  const editable = canEdit && !legacyVisa;
  const { primary, secondary } = itemNames(item);
  const isHotel = item.serviceType === 'hotel';
  const selected = asOption && calc.included;
  const name = `${primary}${secondary ? ` · ${secondary}` : ''}`;
  const markup =
    item.quotedUnitUsd !== null && calc.adjustedCostUnitUsd > 0
      ? (calc.quotedUnitUsd / calc.adjustedCostUnitUsd - 1) * 100
      : calc.markupPct;

  return (
    <>
      <tr
        data-item-id={item.id}
        tabIndex={-1}
        className={cn(
          styles.row,
          'itinerary-row group/row h-row border-b border-rule text-table outline-none hover:bg-sheet-2',
          selected &&
            'bg-primary-wash outline-[1.5px] -outline-offset-[1.5px] outline-primary hover:bg-primary-wash',
          highlighted && 'bg-gold-wash outline-2 -outline-offset-2 outline-gold',
        )}
      >
        <td className={styles.service}>
          <div className={styles.serviceName}>
            {asOption ? (
              <button
                type="button"
                className={styles.optionLetter}
                data-selected={selected ? '' : undefined}
                disabled={!editable || selected}
                onClick={() => props.onSelectOption(item)}
                aria-label={`Phương án ${calc.option}${selected ? ' — đang chọn vào tổng' : ': chọn vào tổng'}`}
              >
                {calc.option}
              </button>
            ) : null}
            {editable && props.onDetail ? (
              // #112: bấm tên dịch vụ mở "Chi tiết dịch vụ" — không phải vào menu ⋯.
              <button
                type="button"
                onClick={() => props.onDetail?.(item)}
                title={`Sửa chi tiết: ${name}`}
                className="group/name inline-flex min-w-0 items-center gap-1 rounded-sm text-left hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 truncate underline-offset-2 group-hover/name:underline">
                  <span className={calc.flags.length ? 'text-gold-ink' : undefined}>{primary}</span>
                  {secondary && <span> · {secondary}</span>}
                </span>
                <Pencil
                  aria-hidden
                  className="size-3 shrink-0 text-ink-3 opacity-0 group-hover/row:opacity-100 group-focus-visible/name:opacity-100"
                />
              </button>
            ) : (
              <span className="min-w-0 truncate" title={name}>
                <span className={calc.flags.length ? 'text-gold-ink' : undefined}>{primary}</span>
                {secondary && <span> · {secondary}</span>}
              </span>
            )}
            {props.rowTag?.(item)}
            {item.alternatives?.length ? (
              <span
                className="shrink-0 rounded border border-rule px-1 text-caption text-ink-3"
                title={`Hoặc tương đương: ${item.alternatives.join(', ')}`}
              >
                +{item.alternatives.length} tương đương
              </span>
            ) : null}
            {legacyVisa && (
              <span className="shrink-0 rounded bg-sheet-2 px-1 text-caption text-ink-3">
                {VISA_MOVED_HINT}
              </span>
            )}
            {calc.flags.length > 0 && (
              <TriangleAlert aria-label="Có cảnh báo" className="size-3 shrink-0 text-gold" />
            )}
          </div>
          {editable && (
            <SwapPopover
              item={item}
              className="absolute top-1/2 right-1 -translate-y-1/2 bg-sheet-2 opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 data-open:opacity-100"
            />
          )}
        </td>
        <td className="px-2">
          <InlineNumberCell
            value={isHotel ? (item.rooms ?? item.quantity) : item.quantity}
            display={
              item.apiOccurrenceCount && item.apiOccurrenceCount !== 1
                ? `${item.quantity} × ${item.apiOccurrenceCount}`
                : item.quantity
            }
            editable={editable}
            outlined
            label={`${isHotel ? 'Số phòng' : 'Số lượng'} của ${primary}`}
            onCommit={(v) =>
              v !== null && v > 0 && props.onEdit(item.id, isHotel ? { rooms: v } : { quantity: v })
            }
          />
        </td>
        <td className="px-2">
          <InlineNumberCell
            value={calc.focQty}
            display={calc.focQty > 0 ? calc.focQty : <span className="text-ink-3">—</span>}
            editable={editable}
            allowEmpty
            outlined
            label={`FOC NCC của ${primary} (để trống = ${item.apiItemId ? '0' : 'theo chính sách NCC'})`}
            onCommit={(v) => props.onEdit(item.id, { focQty: v })}
          />
        </td>
        <td className="px-2">
          <InlineNumberCell
            value={markup}
            display={`${markup.toFixed(2)} %`}
            editable={editable}
            decimals={2}
            allowEmpty
            outlined
            label={`Markup (%) của ${primary} (để trống = theo mặc định)`}
            onCommit={(value) => props.onEdit(item.id, { markupPct: value, quotedUnitUsd: null })}
          />
        </td>
        <td className="px-2 text-right">
          <MoneyText value={calc.adjustedCostUnitUsd} currency="USD" hideSymbol className="text-ink-2" />
        </td>
        <td className="px-2 text-right">
          {asOption && !calc.included ? (
            <span className="num text-ink-3">
              (<MoneyText value={lineCostUsd(calc)} currency="USD" hideSymbol />)
            </span>
          ) : (
            <MoneyText value={lineCostUsd(calc)} currency="USD" hideSymbol className="text-ink-2" />
          )}
        </td>
        <td className="px-2">
          <InlineNumberCell
            value={calc.quotedUnitUsd}
            display={<MoneyText value={calc.quotedUnitUsd} currency="USD" hideSymbol />}
            editable={editable}
            decimals={2}
            allowEmpty
            outlined
            label={`Bán/đv của ${primary} (để trống = theo markup)`}
            onCommit={(v) => props.onEdit(item.id, { quotedUnitUsd: v })}
          />
        </td>
        <td className="px-2 text-right font-semibold">
          {asOption && !calc.included ? (
            <span className="num font-normal text-ink-3">
              (<MoneyText value={calc.subtotalUsd} currency="USD" hideSymbol />)
            </span>
          ) : (
            <MoneyText value={calc.subtotalUsd} currency="USD" hideSymbol />
          )}
        </td>
        <LineNotesCell
          item={item}
          calc={calc}
          editable={editable}
          onEdit={props.onEdit}
          onToggleRule={props.onToggleRule}
        />
        <td className="pr-2 text-center">
          <RowMenu
            item={item}
            days={days}
            editable={editable}
            removable={canEdit}
            onMove={(dayNo) => props.onMove(item.id, dayNo)}
            onDuplicate={() => props.onDuplicate(item.id)}
            onRemove={() => props.onRemove(item.id)}
            onPeek={() => props.onPeek(item)}
            onDetail={props.onDetail ? () => props.onDetail?.(item) : undefined}
            extra={canEdit ? props.rowActions?.(item) : undefined}
          />
        </td>
      </tr>
    </>
  );
}
