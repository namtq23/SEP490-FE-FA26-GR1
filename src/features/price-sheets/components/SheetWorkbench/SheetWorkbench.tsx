import { useSeasons } from '@/features/settings/hooks/use-catalog';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import { moneyLabel } from '../../utils/cell-display';
import { netPrice } from '../../utils/cell-price';
import { rangeSize } from '../../utils/grid-nav';
import { rangeSigma } from '../../utils/sheet-progress';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import { ActivityLog } from '../ActivityLog';
import { ContractPdfPanel } from '../ContractPdfPanel';
import { PriceMatrix } from '../PriceMatrix';
import { SheetProgressBar } from '../SheetProgressBar';
import { SheetStatusBanner } from '../SheetStatusBanner';
import { SigmaBar, type KeyHint } from '../SigmaBar';
import { EditorHeader } from './EditorHeader';
import { EditorToolbar } from './EditorToolbar';
import { useWorkbench } from './use-workbench';
import { WorkbenchOverlays } from './WorkbenchOverlays';

const EDIT_HINTS: KeyHint[] = [
  { keys: '↑↓←→', label: 'di chuyển' },
  { keys: 'Enter', label: 'sửa' },
  { keys: 'Shift+Enter', label: 'chi tiết ô' },
  { keys: 'Ctrl+V', label: 'dán' },
];
const VIEW_HINTS: KeyHint[] = [
  { keys: '↑↓←→', label: 'di chuyển' },
  { keys: 'Shift+Enter', label: 'chi tiết ô' },
  { keys: 'Alt+P', label: 'thu gọn PDF' },
];

/** Trình nhập bảng giá (khuôn "Lưới + PDF"): đầu trang → tiến độ → banner → ma trận ‖ PDF → thanh Σ. */
export function SheetWorkbench({ detail }: { detail: PriceSheetDetail }) {
  const wb = useWorkbench(detail);
  const seasons = useSeasons();
  const { sheet, supplier, contract, season, items, segments, previous } = detail;
  const { ctrl, draft } = wb;
  const multi = rangeSize(ctrl.range) > 1;
  const activeItem = items[ctrl.grid.active.row];
  const activeSeg = segments[ctrl.grid.active.col];
  const activeNet = activeItem && activeSeg ? netPrice(draft.cellAt(activeItem.id, activeSeg.id)) : null;
  const flaggedLabels = (sheet.returnInfo?.flaggedCellIds ?? [])
    .map((id) => draft.cells.find((c) => c.id === id))
    .map((c) =>
      c
        ? `${wb.labelOf(c.serviceItemId, c.segmentId).service} × ${wb.labelOf(c.serviceItemId, c.segmentId).segment}`
        : '',
    )
    .filter(Boolean);
  const seasonName = (id: string) => seasons.data?.find((s) => s.id === id)?.name ?? '';

  return (
    <div className="flex h-[calc(100dvh-var(--size-topbar)-3rem)] min-h-[560px] flex-col gap-3">
      <EditorHeader
        detail={detail}
        editable={wb.editable}
        canEdit={wb.canEditType}
        save={{ state: draft.state, savedAt: draft.savedAt, onRetry: draft.retry }}
        submitCheck={wb.submitCheck}
        submitting={wb.submitting}
        creatingVersion={wb.creatingVersion}
        onSaveDraft={() => void wb.actions.saveDraft()}
        onSubmit={() => void wb.actions.submit()}
        onNewVersion={wb.actions.newVersion}
        onVersions={() => wb.setPanel('versions')}
        tools={
          <EditorToolbar
            editable={wb.editable}
            hasCopySource={wb.hasCopySource}
            busy={wb.bulk.busy}
            onCopy={() => wb.setDialog({ kind: 'copy' })}
            onImport={(f) => void wb.actions.importFile(f)}
            onExport={wb.excel.exportExcel}
          />
        }
      />
      <div className="border-y border-rule bg-sheet-2 px-3 py-2">
        <SheetProgressBar
          supplierName={supplier.name}
          contract={contract}
          seasonName={season.name}
          progress={wb.progress}
          submitted={!wb.editable && sheet.status !== 'draft' && sheet.status !== 'returned'}
          submitCheck={wb.submitCheck}
          onJumpNext={wb.actions.jumpNext}
        />
      </div>
      <SheetStatusBanner
        detail={detail}
        canEdit={wb.canEditType}
        canApprove={wb.canApprove}
        outOfDepartment={wb.outOfDepartment}
        flaggedLabels={flaggedLabels}
        onJumpFlagged={wb.actions.jumpFlagged}
        onNewVersion={wb.actions.newVersion}
        onOpenContract={() => wb.pdf.setCollapsed(false)}
        busy={wb.creatingVersion}
      />
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-rule bg-sheet">
        <div ref={wb.pdf.containerRef} className="flex min-h-0 flex-1">
          <PriceMatrix
            label={`Ma trận giá ${supplier.name} — ${season.name}`}
            className="min-w-0 flex-1 border-0"
            items={items}
            segments={segments}
            serviceType={sheet.serviceType}
            currency={sheet.currency}
            cellAt={draft.cellAt}
            flags={wb.flags}
            previousSeasonName={previous?.season.name}
            conflictDetail="short"
            ctrl={ctrl}
            locked={!wb.editable}
          />
          <ContractPdfPanel
            panel={wb.pdf}
            contract={contract}
            supplierName={supplier.name}
            season={season}
            items={items}
            segments={segments}
            cellAt={draft.cellAt}
            activeRow={ctrl.grid.active.row}
            history={
              <ActivityLog
                history={detail.history}
                people={detail.people}
                seasonName={seasonName}
                context={{ contractCode: contract.code, seasonName: season.name }}
              />
            }
          />
        </div>
        <SigmaBar
          progress={wb.progress}
          currency={sheet.currency}
          locked={!wb.editable}
          sigma={
            multi
              ? rangeSigma(
                  ctrl.range,
                  items.map((i) => i.id),
                  segments.map((s) => s.id),
                  draft.cellAt,
                )
              : null
          }
          activeLabel={
            activeItem &&
            activeSeg && (
              <>
                Ô đang chọn: {activeItem.name} × {activeSeg.name} ·{' '}
                <span className="font-semibold text-primary-ink">
                  {activeNet === null
                    ? 'chưa có giá'
                    : `${moneyLabel(activeNet, sheet.currency)}${SERVICE_UNIT_LABELS[sheet.serviceType]}`}
                </span>
              </>
            )
          }
          hints={wb.editable ? EDIT_HINTS : VIEW_HINTS}
        />
      </section>
      <WorkbenchOverlays wb={wb} />
    </div>
  );
}
