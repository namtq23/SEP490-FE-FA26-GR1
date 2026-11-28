import { ChevronRight, TriangleAlert } from 'lucide-react';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { KeyboardEvent } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDayMonth, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SupplierGroup } from '../../utils/rate-grouping';
import { extraColumns, type GroupedContext } from './grouped-types';
import { PickBox } from './PickBox';
import { PriceButton } from './PriceButton';

interface SupplierRowProps {
  group: SupplierGroup;
  ctx: GroupedContext;
  rowKey: string;
  expanded: boolean;
  active: boolean;
  /** Mục đại diện khi chọn cả NCC (rẻ nhất ở phân khúc tham chiếu). */
  onPickSupplier: () => void;
  onToggleExpand: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => void;
  onFocus: () => void;
}

const ITEM_NOUN = {
  hotel: 'hạng phòng',
  vehicle: 'tuyến',
  restaurant: 'suất',
  attraction: 'vé',
  visa: 'dịch vụ',
};

/** Dòng NCC: tên (xem nhanh), hạng · khu vực, khảo sát, giá "từ" theo phân khúc, HĐ hiện hành. */
export function SupplierRow(p: SupplierRowProps) {
  const { group: g, ctx } = p;
  const summary = ctx.summaries.get(g.supplierId);
  const contract = summary?.currentContract;
  const survey = summary?.latestSurvey;
  const pickedHere = ctx.picked.filter((i) => i.supplierId === g.supplierId).length;
  const cols = extraColumns(ctx.type);
  const tier = g.serviceType === 'hotel' ? summary?.starTierName || ctx.starTierName(g.starTierId) : '';
  const peek = (serviceItemId?: string, segmentId?: string) =>
    ctx.onPeek({ supplierId: g.supplierId, serviceItemId, segmentId, useDate: ctx.useDate });
  return (
    <tr
      data-tree-row={p.rowKey}
      data-state={pickedHere ? 'selected' : undefined}
      tabIndex={p.active ? 0 : -1}
      aria-level={1}
      aria-expanded={p.expanded}
      onKeyDown={p.onKeyDown}
      onFocus={p.onFocus}
      className={cn(
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        !g.hasValid && 'text-ink-2',
      )}
    >
      <td className="px-3">
        <span className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={`${p.expanded ? 'Thu gọn' : 'Mở'} ${g.supplierName}`}
            onClick={p.onToggleExpand}
            className="rounded-sm p-0.5 text-ink-3 hover:bg-sheet-2 hover:text-ink"
          >
            <ChevronRight
              aria-hidden
              className={cn('size-4 transition-transform', p.expanded && 'rotate-90')}
            />
          </button>
          <PickBox
            checked={pickedHere > 0}
            full={ctx.picked.length >= ctx.max}
            max={ctx.max}
            label={`Chọn ${g.supplierName} để so sánh (mục rẻ nhất)`}
            onToggle={p.onPickSupplier}
          />
        </span>
      </td>
      <td className="py-1 pr-3">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => peek()}
          className="block max-w-80 min-w-56 text-left font-semibold text-pretty text-ink hover:text-primary-ink hover:underline"
          title={`Xem nhanh ${g.supplierName}`}
        >
          {g.supplierName}
        </button>
        <span className="block text-caption whitespace-nowrap text-ink-3">
          {[
            ctx.type ? '' : SERVICE_TYPE_LABELS[g.serviceType],
            tier,
            summary?.regionName || ctx.regionName(g.regionId),
            `${g.items.length} ${ITEM_NOUN[g.serviceType]}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </td>
      <td className="px-3 whitespace-nowrap">
        {survey?.score != null ? (
          <span className="flex flex-col items-start gap-0.5 py-0.5">
            <span className="num text-caption text-ink-2">
              <span className="text-table font-semibold text-ink">{formatNumber(survey.score, 2)}</span>/5
            </span>
            {survey.verdict && <StatusBadge entity="surveyVerdict" status={survey.verdict} />}
          </span>
        ) : (
          <span className="text-caption text-ink-3">Chưa khảo sát</span>
        )}
      </td>
      <td className="px-3 whitespace-nowrap">
        {!g.hasValid ? (
          <span className="line-flag">
            <TriangleAlert aria-hidden className="size-3" />
            Chưa có giá {formatDayMonth(ctx.useDate)}
          </span>
        ) : contract ? (
          <span className="flex flex-col items-start">
            <span className="font-mono text-caption text-ink-2">{contract.code}</span>
            {contract.status === 'active' ? (
              <span className="text-caption text-ink-3">HĐ đến {formatDate(contract.validTo)}</span>
            ) : (
              <StatusBadge entity="contract" status={contract.status} />
            )}
          </span>
        ) : (
          <span className="text-ink-3">—</span>
        )}
      </td>
      {ctx.segments.map((s) => {
        const low = g.lowest[s.id];
        return (
          <td key={s.id} className="px-2 text-right">
            {low ? (
              <PriceButton
                entry={low.entry}
                exchangeRate={ctx.exchangeRate}
                from={g.items.length > 1}
                muted={low.entry.validity !== 'valid'}
                label={`Xem nhanh ${g.supplierName} · ${s.name} từ ${formatNumber(low.entry.net)}`}
                onClick={() => peek(low.entry.serviceItemId, s.id)}
              />
            ) : (
              <span className="text-ink-3">—</span>
            )}
          </td>
        );
      })}
      {cols.extra && <td />}
      {cols.foc && <td />}
    </tr>
  );
}
