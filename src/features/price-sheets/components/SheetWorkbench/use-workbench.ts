import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { formatSignedPercent } from '@/lib/format';
import type { Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useBulkApply } from '../../hooks/use-bulk-apply';
import { useMatrixController } from '../../hooks/use-matrix-controller';
import { usePdfPanel } from '../../hooks/use-pdf-panel';
import { useCopySources, useCreateNewVersion, useSubmitPriceSheet } from '../../hooks/use-price-sheets';
import { useSheetDraft } from '../../hooks/use-sheet-draft';
import type { SaveCellsMeta } from '../../services/price-sheet.service';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import type { PriceCellPatch } from '../../services/price-sheet.types';
import { buildCellFlags } from '../../utils/cell-flags';
import { netPrice } from '../../utils/cell-price';
import { matrixComfortWidth } from '../../utils/matrix-size';
import { diffPatches, type DiffRow } from '../../utils/sheet-diff';
import { nextEmptyPos, sheetProgress } from '../../utils/sheet-progress';
import { canSubmitSheet, isSheetEditable } from '../../utils/sheet-status';
import type { CopySeasonResult } from '../CopySeasonDialog';
import { useSheetExcel } from './use-excel';

export type WorkbenchDialog =
  | { kind: 'copy' }
  | {
      kind: 'diff';
      title: string;
      subtitle?: string;
      rows: DiffRow[];
      meta: SaveCellsMeta;
      message: (n: number) => string;
    };

const pctText = (pct: number) => formatSignedPercent(pct, pct % 1 ? 1 : 0);

/** Trạng thái + thao tác của Trình nhập bảng giá (ma trận, nháp tự lưu, hộp thoại, PDF). */
export function useWorkbench(detail: PriceSheetDetail) {
  const navigate = useNavigate();
  const { user, can } = usePermissions();
  const { sheet, contract, items, segments, previous } = detail;
  const draft = useSheetDraft(detail);
  const canEditType = can('price_sheets.edit', { serviceType: sheet.serviceType });
  const editable = canEditType && isSheetEditable(sheet.status);
  const [dialog, setDialog] = useState<WorkbenchDialog | null>(null);
  const [panel, setPanel] = useState<'detail' | 'versions' | null>(null);
  const bulk = useBulkApply(sheet.id, draft.cellAt, draft.flush);
  const pdf = usePdfPanel(user?.id, matrixComfortWidth(segments.length));
  const submit = useSubmitPriceSheet();
  const newVersion = useCreateNewVersion();
  const copySources = useCopySources(editable ? sheet.id : undefined);
  const excel = useSheetExcel(detail, draft.cells);

  const itemIds = useMemo(() => items.map((i) => i.id), [items]);
  const segmentIds = useMemo(() => segments.map((s) => s.id), [segments]);
  const progress = useMemo(
    () => sheetProgress(draft.cells, itemIds, segmentIds),
    [draft.cells, itemIds, segmentIds],
  );
  const submitCheck = canSubmitSheet(sheet, progress, contract.status, contract.code);
  const flaggedIds = useMemo(
    () => (sheet.status === 'returned' ? (sheet.returnInfo?.flaggedCellIds ?? []) : []),
    [sheet.status, sheet.returnInfo],
  );
  const flags = useMemo(
    () => buildCellFlags(draft.cells, previous?.cells ?? [], flaggedIds),
    [draft.cells, previous?.cells, flaggedIds],
  );
  const labelOf = useCallback(
    (itemId: Id, segId: Id) => ({
      service: items.find((i) => i.id === itemId)?.name ?? '',
      segment: segments.find((s) => s.id === segId)?.name ?? '',
    }),
    [items, segments],
  );

  const saveDraft = useCallback(async () => {
    if (await draft.flush()) toast.success('Đã lưu nháp');
  }, [draft]);

  const ctrl = useMatrixController({
    items,
    segments,
    currency: sheet.currency,
    cellAt: draft.cellAt,
    editable,
    onEdit: draft.edit,
    onDetail: () => {
      // <1280px: chi tiết ô thay chỗ Sheet PDF (không chồng hai Sheet).
      if (!pdf.docked) pdf.setCollapsed(true);
      setPanel('detail');
    },
    onSave: () => void saveDraft(),
    onPasteBlock: (rows) =>
      setDialog({
        kind: 'diff',
        title: 'Dán khối — xem trước thay đổi',
        subtitle: `${rows.length} ô từ clipboard`,
        rows,
        meta: { action: 'edited' },
        message: (n) => `Đã dán ${n} ô`,
      }),
  });

  const posOfCell = (cellId: Id) => {
    const cell = draft.cells.find((c) => c.id === cellId);
    const row = cell ? itemIds.indexOf(cell.serviceItemId) : -1;
    const col = cell ? segmentIds.indexOf(cell.segmentId) : -1;
    return row >= 0 && col >= 0 ? { row, col } : null;
  };

  const actions = {
    saveDraft,
    jumpNext: () => {
      const empty = (r: number, c: number) => netPrice(draft.cellAt(itemIds[r], segmentIds[c])) === null;
      const pos = nextEmptyPos(ctrl.grid.active, itemIds.length, segmentIds.length, empty);
      if (pos) ctrl.jumpTo(pos);
    },
    jumpFlagged: () => {
      const positions = flaggedIds.map(posOfCell).filter((p): p is { row: number; col: number } => !!p);
      const { row, col } = ctrl.grid.active;
      const next = positions.find((p) => p.row * 100 + p.col > row * 100 + col) ?? positions[0];
      if (next) ctrl.jumpTo(next);
    },
    copyConfirm: (r: CopySeasonResult) => {
      const meta: SaveCellsMeta = { action: 'copied', sourceSeasonId: r.sourceSeasonId, percent: r.percent };
      const message = (n: number) => `Đã điền ${n} ô từ ${r.seasonName} ${pctText(r.percent)}`;
      if (progress.filled === 0) {
        setDialog(null);
        void bulk.apply(r.patches, meta, message(r.patches.length));
        return;
      }
      const rows = diffPatches(draft.cells, r.patches, (i, s) => labelOf(i, s));
      setDialog({
        kind: 'diff',
        title: `Sao chép từ ${r.seasonName} ${pctText(r.percent)} — xem trước thay đổi`,
        rows,
        meta,
        message,
      });
    },
    importFile: async (file: File) => {
      const rows = await excel.readImport(file);
      if (rows)
        setDialog({
          kind: 'diff',
          title: 'Nhập Excel — xem trước thay đổi',
          subtitle: `${file.name} · ${rows.length} dòng`,
          rows,
          meta: { action: 'imported' },
          message: (n) => `Đã nhập ${n} ô từ Excel`,
        });
    },
    applyDiff: async (patches: PriceCellPatch[]) => {
      if (dialog?.kind !== 'diff') return;
      if (await bulk.apply(patches, dialog.meta, dialog.message(patches.length))) setDialog(null);
    },
    submit: async () => {
      if (await draft.flush()) submit.mutate(sheet.id);
    },
    newVersion: () => newVersion.mutate(sheet.id, { onSuccess: (s) => navigate(`/price-sheets/${s.id}`) }),
  };

  return {
    detail,
    draft,
    ctrl,
    pdf,
    flags,
    progress,
    submitCheck,
    editable,
    canEditType,
    outOfDepartment: !canEditType && can('price_sheets.edit'),
    /** Người duyệt được bộ phận của bảng này (Quản lý đúng bộ phận, Tổng quản). */
    canApprove: can('approvals.approve', { serviceType: sheet.serviceType }),
    dialog,
    setDialog,
    panel,
    setPanel,
    bulk,
    excel,
    labelOf,
    hasCopySource: (copySources.data?.length ?? 0) > 0,
    submitting: submit.isPending,
    creatingVersion: newVersion.isPending,
    actions,
  };
}

export type Workbench = ReturnType<typeof useWorkbench>;
