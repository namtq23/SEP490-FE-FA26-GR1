import { useMemo, type ReactNode } from 'react';
import { KeyboardHint } from '@/components/common/KeyboardHint';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/format';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import type { SupplierGroup } from '../../utils/rate-grouping';
import { extraColumns, type GroupedContext } from './grouped-types';
import { ItemRow } from './ItemRow';
import { SupplierRow } from './SupplierRow';
import { useTreeNav, type TreeRow } from './use-tree-nav';

interface SupplierGroupTableProps {
  groups: SupplierGroup[] | undefined;
  isLoading: boolean;
  ctx: GroupedContext;
  /** Chọn cả NCC → mục đại diện (rẻ nhất ở phân khúc tham chiếu). */
  onPickSupplier: (group: SupplierGroup) => void;
  empty: ReactNode;
}

/** Kho giá "Theo NCC" (CAP-20): 1 dòng / NCC, mở rộng tại chỗ ra các mục dịch vụ (treegrid). */
export function SupplierGroupTable({
  groups,
  isLoading,
  ctx,
  onPickSupplier,
  empty,
}: SupplierGroupTableProps) {
  const list = useMemo(() => groups ?? [], [groups]);
  const handlers = useMemo(
    () => ({
      onSelect: (row: TreeRow) =>
        row.kind === 'item' ? ctx.onToggle(row.item.primary) : onPickSupplier(row.group),
      onOpen: (row: TreeRow) =>
        ctx.onPeek({
          supplierId: row.group.supplierId,
          serviceItemId: row.kind === 'item' ? row.item.serviceItemId : undefined,
          segmentId: row.kind === 'item' ? row.item.primary.segmentId : undefined,
          useDate: ctx.useDate,
        }),
    }),
    [ctx, onPickSupplier],
  );
  const nav = useTreeNav(list, handlers);
  const cols = extraColumns(ctx.type);
  const unit = ctx.type ? SERVICE_UNIT_LABELS[ctx.type] : 'theo đơn vị của từng dịch vụ';
  const colCount = 4 + ctx.segments.length + (cols.extra ? 1 : 0) + (cols.foc ? 1 : 0);

  if (!isLoading && list.length === 0) return <>{empty}</>;
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-xl border border-rule bg-sheet shadow-card">
        <div className="overflow-x-auto">
          <table
            role="treegrid"
            aria-label="Kho giá theo nhà cung cấp"
            className="data-table w-full border-collapse"
            data-density="dense"
          >
            <thead>
              <tr>
                <th scope="col" className="w-16 px-3">
                  <span className="sr-only">Mở / chọn</span>
                </th>
                <th scope="col" className="pr-3 text-left">
                  {ctx.type === 'hotel'
                    ? 'NCC · hạng · khu vực'
                    : ctx.type
                      ? 'NCC · khu vực'
                      : 'NCC · loại · khu vực'}
                </th>
                <th scope="col" className="px-3 text-left">
                  Khảo sát
                </th>
                <th scope="col" className="px-3 text-left">
                  Hiệu lực / HĐ
                </th>
                {ctx.segments.map((s) => (
                  <th
                    key={s.id}
                    scope="col"
                    className="min-w-24 px-2 py-1 text-right leading-tight whitespace-normal"
                    title={`NET ${unit}`}
                  >
                    {s.name}
                  </th>
                ))}
                {cols.extra && (
                  <th scope="col" className="px-3 text-right">
                    {cols.extra}
                  </th>
                )}
                {cols.foc && (
                  <th scope="col" className="px-3 text-right">
                    FOC
                  </th>
                )}
              </tr>
            </thead>
            <tbody ref={nav.bodyRef}>
              {isLoading &&
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={`sk-${i}`}>
                    {Array.from({ length: colCount }, (_c, j) => (
                      <td key={j} className="px-3">
                        <Skeleton className="h-3.5 w-full max-w-32" />
                      </td>
                    ))}
                  </tr>
                ))}
              {!isLoading &&
                nav.rows.map((row) =>
                  row.kind === 'supplier' ? (
                    <SupplierRow
                      key={row.key}
                      rowKey={row.key}
                      group={row.group}
                      ctx={ctx}
                      expanded={nav.isExpanded(row.group.supplierId)}
                      active={nav.activeKey === row.key}
                      onPickSupplier={() => onPickSupplier(row.group)}
                      onToggleExpand={() => nav.toggle(row.group.supplierId)}
                      onKeyDown={nav.onKeyDown(row)}
                      onFocus={() => nav.setActiveKey(row.key)}
                    />
                  ) : (
                    <ItemRow
                      key={row.key}
                      rowKey={row.key}
                      item={row.item}
                      supplierName={row.group.supplierName}
                      ctx={ctx}
                      active={nav.activeKey === row.key}
                      onKeyDown={nav.onKeyDown(row)}
                      onFocus={() => nav.setActiveKey(row.key)}
                    />
                  ),
                )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-3">
        <span>
          Giá NET{unit} · ≈ quy đổi theo tỷ giá tham khảo {formatNumber(ctx.exchangeRate)} · bấm tên NCC hoặc
          giá để xem nhanh
        </span>
        <span className="inline-flex items-center gap-1">
          <KeyboardHint keys={['↑', '↓']} mode="any" /> dòng
        </span>
        <span className="inline-flex items-center gap-1">
          <KeyboardHint keys={['→', '←']} mode="any" /> mở / thu
        </span>
        <span className="inline-flex items-center gap-1">
          <KeyboardHint keys={['Space']} /> chọn so sánh
        </span>
        <span className="inline-flex items-center gap-1">
          <KeyboardHint keys={['Enter']} /> xem nhanh
        </span>
      </p>
    </div>
  );
}
