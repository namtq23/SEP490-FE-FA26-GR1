import { useState } from 'react';
import { PriceTabs } from '../shared/PriceTabs';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSheetRules } from '@/features/rules/hooks/use-sheet-rules';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import { moneyLabel, ROW_HEADER_LABELS } from '../../utils/cell-display';
import { rangeSize } from '../../utils/grid-nav';
import { columnValue, fieldTitle } from '../../utils/matrix-columns';
import { rangeSigma } from '../../utils/sheet-progress';
import { usesMarketSegments } from '../../utils/all-markets';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import { ActivityLog } from '../ActivityLog';
import { ContractPdfPanel, defaultPanelTab, SheetRulesPane, type PanelTab } from '../ContractPdfPanel';
import { MenuSetsPanel } from '../MenuSets';
import { PriceMatrix } from '../PriceMatrix';
import { SheetProgressBar } from '../SheetProgressBar';
import { SheetStatusBanner } from '../SheetStatusBanner';
import { SigmaBar, type KeyHint } from '../SigmaBar';
import { EditorHeader } from './EditorHeader';
import { EditorToolbar } from './EditorToolbar';
import { useVehicleRowTypes } from './use-vehicle-row-types';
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
  // Nhà hàng: không có chiều phân khúc, nên bỏ nút "bỏ phân khúc" và nhãn "× {phân khúc}" ở thanh Σ.
  const bySegment = usesMarketSegments(detail.sheet.serviceType);
  const { sheet, supplier, contract, season, items, segments, previous } = detail;
  const { ctrl, draft, columns, visibleItems } = wb;
  const vehicleTypes = useVehicleRowTypes({
    serviceType: sheet.serviceType,
    cells: draft.cells,
    segmentIds: segments.map((s) => s.id),
    editable: wb.editable,
    edit: draft.edit,
  });
  const multi = rangeSize(ctrl.range) > 1;
  const activeItem = visibleItems[ctrl.grid.active.row];
  const activeCol = columns[ctrl.grid.active.col];
  const activeSeg = activeCol?.segment;
  const activeCell = activeItem && activeSeg ? draft.cellAt(activeItem.id, activeSeg.id) : undefined;
  // Giá của đúng cột con đang chọn (GC hay Offer), không phải NET của cả ô.
  const activeValue =
    activeItem && activeCol
      ? columnValue(draft.cellAt(activeItem.id, activeCol.segment.id), activeCol.field)
      : null;
  const flaggedLabels = (sheet.returnInfo?.flaggedCellIds ?? [])
    .map((id) => draft.cells.find((c) => c.id === id))
    .map((c) =>
      c
        ? `${wb.labelOf(c.serviceItemId, c.segmentId).service} × ${wb.labelOf(c.serviceItemId, c.segmentId).segment}`
        : '',
    )
    .filter(Boolean);
  const seasonName = (id: string) => seasons.data?.find((s) => s.id === id)?.name ?? '';
  // Tab "Quy tắc" (spec quy-tac-gia §7.2): nút trên thanh công cụ mở panel thẳng vào tab này.
  const canSeeRules = usePermissions().can('rules.view');
  const sheetRules = useSheetRules(sheet.id, canSeeRules);
  const [panelTab, setPanelTab] = useState<PanelTab>(
    defaultPanelTab(!!sheet.file?.url, !!(contract.file?.url || contract.documentUrl)),
  );
  const [restaurantTab, setRestaurantTab] = useState('matrix');
  const showRules = () => {
    setPanelTab('rules');
    wb.pdf.setCollapsed(false);
  };

  const matrixSection = (
    <section
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-md border border-rule bg-sheet',
        bySegment ? 'flex-1' : 'h-[clamp(480px,60dvh,720px)]',
      )}
    >
      <div ref={wb.pdf.containerRef} className="flex min-h-0 flex-1">
        <PriceMatrix
          label={`Ma trận giá ${supplier.name} — ${season.name}`}
          className="min-w-0 flex-1 border-0"
          items={visibleItems}
          columns={columns}
          serviceType={sheet.serviceType}
          currency={sheet.currency}
          cellAt={draft.cellAt}
          flags={wb.flags}
          previousSeasonName={previous?.season.name}
          conflictDetail="short"
          ctrl={ctrl}
          locked={!wb.editable}
          hide={{
            onHideColumn: bySegment ? wb.actions.hideColumn : undefined,
            onHideSegment: bySegment ? wb.actions.hideSegment : undefined,
            onHideRow: wb.actions.hideRow,
          }}
          deactivate={wb.canAddItem ? { onDeactivateRow: wb.actions.deactivateItem } : undefined}
          vehicleTypes={vehicleTypes}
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
          tab={panelTab}
          onTabChange={setPanelTab}
          rules={
            canSeeRules
              ? {
                  count: sheetRules.data?.rules.length,
                  content: (
                    <SheetRulesPane
                      sheetId={sheet.id}
                      currency={sheet.currency}
                      segments={segments}
                      active={{
                        segmentId: activeSeg?.id,
                        label: activeItem && activeSeg ? `${activeItem.name} × ${activeSeg.name}` : undefined,
                        commonPrice: activeCell?.commonPrice ?? null,
                        offerPrice: activeCell?.offerPrice ?? null,
                      }}
                    />
                  ),
                }
              : undefined
          }
          sheetFile={{
            file: sheet.file,
            editable: wb.editable,
            saving: wb.savingFile,
            onSave: wb.actions.saveSheetFile,
          }}
          contractFile={{ saving: wb.savingContractFile, onSave: wb.actions.saveContractFile }}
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
                visibleItems.map((i) => i.id),
                columns,
                draft.cellAt,
              )
            : null
        }
        activeLabel={
          activeItem &&
          activeCol && (
            <>
              Ô đang chọn: {activeItem.name}
              {bySegment && ` × ${activeSeg?.name ?? ''}`} ·{' '}
              <span className="font-semibold text-ink-2">{fieldTitle(activeCol.field)}</span> ·{' '}
              <span className="font-semibold text-primary-ink">
                {activeValue === null
                  ? 'chưa có giá'
                  : `${moneyLabel(activeValue, sheet.currency)}${SERVICE_UNIT_LABELS[sheet.serviceType]}`}
              </span>
            </>
          )
        }
        hints={wb.editable ? EDIT_HINTS : VIEW_HINTS}
      />
    </section>
  );

  return (
    <div
      className={
        // Nhà hàng có thêm bảng "suất ăn gồm gì" bên dưới nên trang cuộn theo nội dung thay vì
        // khoá chiều cao khung nhìn; ma trận vẫn được chừa tối thiểu 480px.
        bySegment
          ? 'flex h-[calc(100dvh-var(--size-topbar)-3rem)] min-h-[560px] flex-col gap-3'
          : 'flex min-h-[560px] flex-col gap-3'
      }
    >
      <EditorHeader
        detail={detail}
        editable={wb.editable}
        canEdit={wb.canEditType}
        save={{ state: draft.state, savedAt: draft.savedAt, onRetry: draft.retry }}
        submitCheck={wb.submitCheck}
        submitDirect={wb.submitDirect}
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
            hiddenCount={wb.hiddenCount}
            onResetHidden={wb.actions.resetHidden}
            addItemLabel={wb.canAddItem ? ROW_HEADER_LABELS[sheet.serviceType] : null}
            onAddItem={() => wb.setPanel('new-item')}
            onCopy={() => wb.setDialog({ kind: 'copy' })}
            onImport={(f) => void wb.actions.importFile(f)}
            onExport={wb.excel.exportExcel}
            onShowRules={canSeeRules ? showRules : undefined}
            rulesCount={sheetRules.data?.rules.length}
          />
        }
      />
      <div className="border-y border-rule bg-sheet-2 px-3 py-2">
        <SheetProgressBar
          supplierName={supplier.name}
          contract={contract}
          seasonName={season.name}
          progress={wb.progress}
          submitDirect={wb.submitDirect}
          submitted={!wb.editable && sheet.status !== 'draft' && sheet.status !== 'returned'}
          submitCheck={wb.submitCheck}
          onJumpNext={wb.actions.jumpNext}
        />
      </div>
      <SheetStatusBanner
        detail={detail}
        canEdit={wb.canEditType}
        canApprove={wb.canApprove}
        submitDirect={wb.submitDirect}
        outOfDepartment={wb.outOfDepartment}
        flaggedLabels={flaggedLabels}
        onJumpFlagged={wb.actions.jumpFlagged}
        onNewVersion={wb.actions.newVersion}
        onOpenContract={() => wb.pdf.setCollapsed(false)}
        busy={wb.creatingVersion}
      />
      {/* Nhà hàng: "suất ăn gồm gì" là tab riêng cạnh bảng giá để trang không phải cuộn; ma trận giữ nguyên
          trạng thái (ô đang chọn) khi chuyển tab. */}
      {bySegment ? (
        matrixSection
      ) : (
        <PriceTabs
          label="Bảng giá nhà hàng"
          value={restaurantTab}
          onValueChange={setRestaurantTab}
          tabs={[
            { value: 'matrix', label: 'Bảng giá', keepMounted: true, content: matrixSection },
            {
              value: 'menu',
              label: 'Suất ăn gồm gì',
              content: (
                <MenuSetsPanel
                  items={items}
                  currency={sheet.currency}
                  cellAt={draft.cellAt}
                  restaurantName={detail.supplier.name}
                  restaurantAddress={detail.restaurantAddress}
                />
              ),
            },
          ]}
        />
      )}
      <WorkbenchOverlays wb={wb} />
    </div>
  );
}
