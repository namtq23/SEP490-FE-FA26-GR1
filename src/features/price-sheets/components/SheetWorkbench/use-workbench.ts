import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { formatSignedPercent } from '@/lib/format';
import type { Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { canSubmitPriceSheetDirect } from '@/lib/permissions';
import { useSaveServiceItem } from '@/features/suppliers/hooks/use-suppliers';
import type { ServiceItem, ServiceItemInput } from '@/features/suppliers/services/service-item.types';
import { useBulkApply } from '../../hooks/use-bulk-apply';
import { useMatrixController } from '../../hooks/use-matrix-controller';
import { usePdfPanel } from '../../hooks/use-pdf-panel';
import {
  useCopySources,
  useCreateNewVersion,
  useSaveSheetFile,
  useSaveContractFile,
  useSubmitPriceSheet,
} from '../../hooks/use-price-sheets';
import { useSheetDraft } from '../../hooks/use-sheet-draft';
import type { SaveCellsMeta } from '../../services/price-sheet.service';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import type { PriceCellPatch, SheetFile } from '../../services/price-sheet.types';
import { buildCellFlags } from '../../utils/cell-flags';
import { hasPrice, netPrice } from '../../utils/cell-price';
import {
  hiddenCount,
  hideColumn,
  hideRow,
  hideSegment,
  matrixColumns,
  netFieldOf,
  NO_HIDDEN,
  type HiddenMatrix,
  type MatrixColumn,
} from '../../utils/matrix-columns';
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
  const { user, can, codes } = usePermissions();
  const { sheet, contract, items, segments, previous } = detail;
  const draft = useSheetDraft(detail);
  const canEditType = can('price_sheets.edit', { serviceType: sheet.serviceType });
  const editable = canEditType && isSheetEditable(sheet.status);
  const [dialog, setDialog] = useState<WorkbenchDialog | null>(null);
  /**
   * Cột con / hàng đang bị bỏ khỏi khung nhìn cho đỡ rối. Chỉ đổi cách xem — giá đã nhập vẫn còn,
   * tiến độ và điều kiện gửi duyệt vẫn tính trên toàn bảng.
   */
  const [hidden, setHidden] = useState<HiddenMatrix>(NO_HIDDEN);
  const [panel, setPanel] = useState<'detail' | 'versions' | 'new-item' | null>(null);
  const bulk = useBulkApply(sheet.id, draft.cellAt, draft.flush);
  const pdf = usePdfPanel(user?.id, matrixComfortWidth(segments.length));
  const submit = useSubmitPriceSheet();
  const newVersion = useCreateNewVersion();
  const sheetFile = useSaveSheetFile();
  const contractFile = useSaveContractFile();
  const copySources = useCopySources(editable ? sheet.id : undefined);
  const excel = useSheetExcel(detail, draft.cells);
  const { mutate: saveServiceItem } = useSaveServiceItem();

  /**
   * Hạng phòng/dịch vụ đã ngừng dùng ở hồ sơ NCC: bỏ khỏi bảng giá luôn, trừ khi đã có giá nhập
   * sẵn (giữ lại để không mất dữ liệu cũ) — khi đó vẫn hiện, có gắn nhãn "Ngừng dịch vụ".
   */
  const relevantItems = useMemo(
    () =>
      items.filter(
        (i) => i.active || draft.cells.some((c) => c.serviceItemId === i.id && hasPrice(c)),
      ),
    [items, draft.cells],
  );
  const itemIds = useMemo(() => relevantItems.map((i) => i.id), [relevantItems]);
  const segmentIds = useMemo(() => segments.map((s) => s.id), [segments]);
  /** Hàng/cột còn hiện — ma trận vẽ theo đây, còn tiến độ vẫn theo bảng đầy đủ. */
  const visibleItems = useMemo(
    () => relevantItems.filter((i) => !hidden.rows.has(i.id)),
    [relevantItems, hidden.rows],
  );
  const columns = useMemo(() => matrixColumns(segments, hidden), [segments, hidden]);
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
    items: visibleItems,
    columns,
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

  /** Ô → vị trí trong lưới đang hiện; nhảy tới cột con đang giữ giá NET của ô đó. */
  const posOfCell = (cellId: Id) => {
    const cell = draft.cells.find((c) => c.id === cellId);
    if (!cell) return null;
    const row = visibleItems.findIndex((i) => i.id === cell.serviceItemId);
    const field = netFieldOf(cell);
    const exact = columns.findIndex((c) => c.segment.id === cell.segmentId && c.field === field);
    const col = exact >= 0 ? exact : columns.findIndex((c) => c.segment.id === cell.segmentId);
    return row >= 0 && col >= 0 ? { row, col } : null;
  };

  const actions = {
    saveDraft,
    jumpNext: () => {
      // Ô trống = chưa có giá nào; tính trên các hàng/cột đang hiện để khới nhảy vào chỗ không thấy.
      const empty = (r: number, c: number) =>
        netPrice(draft.cellAt(visibleItems[r].id, columns[c].segment.id)) === null;
      const pos = nextEmptyPos(ctrl.grid.active, visibleItems.length, columns.length, empty);
      if (pos) ctrl.jumpTo(pos);
    },
    hideColumn: (col: MatrixColumn) => setHidden((h) => hideColumn(h, col, columns.length)),
    hideSegment: (segmentId: Id) => setHidden((h) => hideSegment(h, segmentId, columns)),
    hideRow: (itemId: Id) => setHidden((h) => hideRow(h, itemId, visibleItems.length)),
    resetHidden: () => setHidden(NO_HIDDEN),
    /** Ngừng dịch vụ ngay trong Trình nhập — khỏi phải sang hồ sơ NCC (quyền như `canAddItem`). */
    deactivateItem: (item: ServiceItem) => {
      const { id, ...input }: { id: Id } & ServiceItemInput = item;
      saveServiceItem({ id, input: { ...input, active: false } });
    },
    jumpFlagged: () => {
      const positions = flaggedIds.map(posOfCell).filter((p): p is { row: number; col: number } => !!p);
      const { row, col } = ctrl.grid.active;
      const next = positions.find((p) => p.row * 100 + p.col > row * 100 + col) ?? positions[0];
      if (next) ctrl.jumpTo(next);
    },
    copyConfirm: (r: CopySeasonResult) => {
      const meta: SaveCellsMeta = {
        action: 'copied',
        sourceSheetId: r.sourceSheetId,
        sourceSeasonId: r.sourceSeasonId,
        percent: r.percent,
      };
      const source = `${r.contractCode} · ${r.seasonName}`;
      const message = (n: number) => `Đã điền ${n} ô từ ${source} ${pctText(r.percent)}`;
      if (progress.filled === 0) {
        setDialog(null);
        void bulk.apply(r.patches, meta, message(r.patches.length));
        return;
      }
      const rows = diffPatches(draft.cells, r.patches, (i, s) => labelOf(i, s));
      setDialog({
        kind: 'diff',
        title: `Sao chép từ ${source} ${pctText(r.percent)} — xem trước thay đổi`,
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
    /** Gắn/bỏ file bảng giá NCC gửi về; gắn xong thì mở khung xem ngay cạnh ma trận. */
    saveSheetFile: (file: SheetFile | null) =>
      sheetFile.mutate({ sheetId: sheet.id, file }, { onSuccess: () => file && pdf.setCollapsed(false) }),
    saveContractFile: (file: SheetFile | null) => contractFile.mutate({ sheetId: sheet.id, file }),
  };

  return {
    detail,
    draft,
    ctrl,
    /** Hàng/cột đang hiện của ma trận. */
    visibleItems,
    columns,
    hiddenCount: hiddenCount(hidden),
    pdf,
    flags,
    progress,
    submitCheck,
    editable,
    canEditType,
    outOfDepartment: !canEditType && can('price_sheets.edit'),
    /**
     * Thêm hạng phòng/dịch vụ ngay trong màn nhập giá — dùng quyền sửa NCC chứ không phải
     * quyền sửa bảng giá, vì mục mới thuộc hồ sơ NCC (hiện luôn ở tab Dịch vụ của NCC đó).
     */
    canAddItem: can('suppliers.edit', { serviceType: sheet.serviceType }),
    /** Mục mới xếp cuối ma trận. */
    nextSortOrder: Math.max(0, ...items.map((i) => i.sortOrder)) + 1,
    /** Người duyệt được bộ phận của bảng này (Quản lý đúng bộ phận, Tổng quản). */
    canApprove: can('approvals.approve', { serviceType: sheet.serviceType }),
    /** Gửi là có hiệu lực luôn (quyền price_sheet.submit_direct), không chờ Quản lý duyệt. */
    submitDirect: canSubmitPriceSheetDirect(user, codes),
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
    savingFile: sheetFile.isPending,
    savingContractFile: contractFile.isPending,
    actions,
  };
}

export type Workbench = ReturnType<typeof useWorkbench>;
