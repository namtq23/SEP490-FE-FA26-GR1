import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useMatrixController } from '@/features/price-sheets/hooks/use-matrix-controller';
import { usePdfPanel } from '@/features/price-sheets/hooks/use-pdf-panel';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import type { ReturnReason } from '@/features/price-sheets/services/price-sheet.types';
import { buildCellFlags } from '@/features/price-sheets/utils/cell-flags';
import { cellKey } from '@/features/price-sheets/utils/draft-overlay';
import {
  hiddenCount,
  hideColumn,
  hideRow,
  hideSegment,
  matrixColumns,
  NO_HIDDEN,
  type HiddenMatrix,
  type MatrixColumn,
} from '@/features/price-sheets/utils/matrix-columns';
import { matrixComfortWidth } from '@/features/price-sheets/utils/matrix-size';
import type { GridPos } from '@/features/price-sheets/utils/grid-nav';
import { sheetProgress } from '@/features/price-sheets/utils/sheet-progress';
import type { Id } from '@/types/common';
import { conflictItems, defaultEffectiveRange } from '../utils/review';
import { useApproveSheet, useReturnSheet } from './use-approvals';
import type { ApproveInput } from '../services/approval.service';

/** Trạng thái Màn duyệt: ma trận chỉ đọc + cờ lệch, panel PDF ⇄ panel trả về, duyệt. */
export function useReview(detail: PriceSheetDetail) {
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const { sheet, items, segments, cells, previous } = detail;
  const inScope = can('approvals.approve', { serviceType: sheet.serviceType });
  const canAct = inScope && sheet.status === 'pending';
  const flags = useMemo(
    () =>
      buildCellFlags(
        cells,
        previous?.cells ?? [],
        sheet.status === 'returned' ? sheet.returnInfo?.flaggedCellIds : [],
      ),
    [cells, previous?.cells, sheet.status, sheet.returnInfo],
  );
  /** Cột con / hàng người duyệt bỏ khỏi khung nhìn — chỉ đổi cách xem, không đụng dữ liệu. */
  const [hidden, setHidden] = useState<HiddenMatrix>(NO_HIDDEN);
  const visibleItems = useMemo(() => items.filter((i) => !hidden.rows.has(i.id)), [items, hidden.rows]);
  const columns = useMemo(() => matrixColumns(segments, hidden), [segments, hidden]);
  const conflicts = useMemo(
    () => conflictItems({ items: visibleItems, previous }, columns, flags),
    [visibleItems, previous, columns, flags],
  );
  const byKey = useMemo(() => new Map(cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c])), [cells]);
  const cellAt = useCallback((i: Id, s: Id) => byKey.get(cellKey(i, s)), [byKey]);
  const progress = useMemo(
    () =>
      sheetProgress(
        cells,
        items.map((i) => i.id),
        segments.map((s) => s.id),
      ),
    [cells, items, segments],
  );

  const [mode, setMode] = useState<'view' | 'return'>('view');
  const [approveOpen, setApproveOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [note, setNote] = useState('');
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [showErrors, setShowErrors] = useState(false);
  const approve = useApproveSheet();
  const giveBack = useReturnSheet();
  const pdf = usePdfPanel(user?.id, matrixComfortWidth(segments.length));

  const keyAt = (p: GridPos) =>
    visibleItems[p.row] && columns[p.col]
      ? cellKey(visibleItems[p.row].id, columns[p.col].segment.id)
      : '';
  const toggle = (keys: string[]) =>
    setFlagged((prev) => {
      const next = new Set(prev);
      const allOn = keys.every((k) => next.has(k));
      keys.filter(Boolean).forEach((k) => (allOn ? next.delete(k) : next.add(k)));
      return next;
    });

  const ctrl = useMatrixController({
    items: visibleItems,
    columns,
    currency: sheet.currency,
    cellAt,
    editable: false,
    onDetail: () => setDetailOpen(true),
    onToggleFlag: mode === 'return' ? (positions) => toggle(positions.map(keyAt)) : undefined,
  });

  const flaggedList = items.flatMap((item) =>
    segments
      .filter((seg) => flagged.has(cellKey(item.id, seg.id)))
      .map((seg) => ({ key: cellKey(item.id, seg.id), label: `${item.name} × ${seg.name}` })),
  );

  const actions = {
    startReturn: () => {
      setMode('return');
      setShowErrors(false);
      setApproveOpen(false);
    },
    cancelReturn: () => {
      setMode('view');
      setFlagged(new Set());
      setShowErrors(false);
    },
    toggleKey: (key: string) => toggle([key]),
    submitReturn: () => {
      if (!reason || !note.trim()) return setShowErrors(true);
      const flaggedCellIds = [...flagged].map((k) => byKey.get(k)?.id).filter((id): id is Id => !!id);
      giveBack.mutate(
        { sheetId: sheet.id, input: { reason, note: note.trim(), flaggedCellIds } },
        { onSuccess: () => navigate('/approvals') },
      );
    },
    confirmApprove: (input: ApproveInput) =>
      approve.mutate(
        { sheetId: sheet.id, input },
        {
          onSuccess: () => {
            toast.success(`Đã trả lại — ${progress.filled} ô vào Kho giá`);
            navigate('/approvals');
          },
        },
      ),
    hideColumn: (col: MatrixColumn) => setHidden((h) => hideColumn(h, col, columns.length)),
    hideSegment: (segmentId: Id) => setHidden((h) => hideSegment(h, segmentId, columns)),
    hideRow: (itemId: Id) => setHidden((h) => hideRow(h, itemId, visibleItems.length)),
    resetHidden: () => setHidden(NO_HIDDEN),
    nextConflict: () => {
      const { row, col } = ctrl.grid.active;
      const next = conflicts.find((c) => c.row * 1000 + c.col > row * 1000 + col) ?? conflicts[0];
      if (next) ctrl.jumpTo({ row: next.row, col: next.col });
    },
  };

  return {
    detail,
    flags,
    conflicts,
    visibleItems,
    columns,
    hiddenCount: hiddenCount(hidden),
    cellAt,
    progress,
    ctrl,
    pdf,
    canAct,
    outOfDepartment: !inScope && can('approvals.approve'),
    bounds: defaultEffectiveRange(detail),
    mode,
    approveOpen,
    setApproveOpen,
    detailOpen,
    setDetailOpen,
    returnState: { reason, setReason, note, setNote, flagged, flaggedList, showErrors },
    approving: approve.isPending,
    returning: giveBack.isPending,
    actions,
  };
}

export type Review = ReturnType<typeof useReview>;
