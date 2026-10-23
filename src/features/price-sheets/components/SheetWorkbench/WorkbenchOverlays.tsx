import { useNavigate } from 'react-router';
import { ServiceItemSheet } from '@/features/suppliers/components/services/ServiceItemSheet';
import { ROW_HEADER_LABELS } from '../../utils/cell-display';
import { netPrice } from '../../utils/cell-price';
import { CellDetailSheet } from '../CellDetailSheet';
import { CopySeasonDialog } from '../CopySeasonDialog';
import { DiffDialog } from '../DiffDialog';
import { VersionHistorySheet } from '../VersionHistory';
import type { Workbench } from './use-workbench';

/** Hộp thoại (sao chép mùa, diff) và Sheet (chi tiết ô, lịch sử phiên bản, thêm mục dịch vụ) — 1 tầng, 1 Sheet. */
export function WorkbenchOverlays({ wb }: { wb: Workbench }) {
  const navigate = useNavigate();
  const { detail, ctrl, draft, dialog, columns, visibleItems } = wb;
  const { sheet, previous } = detail;
  const pos = ctrl.grid.active;
  const item = visibleItems[pos.row];
  // Chi tiết ô là của cả ô (cả GC lẫn Offer) nên chỉ cần phân khúc của cột đang chọn.
  const segment = columns[pos.col]?.segment;
  const prevCell =
    item && segment
      ? previous?.cells.find((c) => c.serviceItemId === item.id && c.segmentId === segment.id)
      : undefined;

  return (
    <>
      <CellDetailSheet
        open={wb.panel === 'detail'}
        onOpenChange={(open) => {
          wb.setPanel(open ? 'detail' : null);
          if (!open) ctrl.jumpTo(pos);
        }}
        item={item}
        segment={segment}
        cell={item && segment ? draft.cellAt(item.id, segment.id) : undefined}
        currency={sheet.currency}
        previous={previous ? { seasonName: previous.season.name, net: netPrice(prevCell) } : undefined}
        readOnly={!wb.editable}
        onSave={(patch, next) => {
          draft.edit([patch]);
          if (next) ctrl.dispatch({ type: 'tab' });
          else {
            wb.setPanel(null);
            ctrl.jumpTo(pos);
          }
        }}
      />
      <VersionHistorySheet
        open={wb.panel === 'versions'}
        onOpenChange={(open) => wb.setPanel(open ? 'versions' : null)}
        supplierId={sheet.supplierId}
        supplierName={detail.supplier.name}
        currentSheetId={sheet.id}
        onOpenSheet={(id) => {
          wb.setPanel(null);
          navigate(`/price-sheets/${id}`);
        }}
      />
      {wb.canAddItem && (
        <ServiceItemSheet
          open={wb.panel === 'new-item'}
          onOpenChange={(open) => wb.setPanel(open ? 'new-item' : null)}
          supplierId={sheet.supplierId}
          supplierName={detail.supplier.name}
          type={sheet.serviceType}
          nextSortOrder={wb.nextSortOrder}
        />
      )}
      {wb.editable && (
        <CopySeasonDialog
          open={dialog?.kind === 'copy'}
          onOpenChange={(open) => wb.setDialog(open ? { kind: 'copy' } : null)}
          sheetId={sheet.id}
          currency={sheet.currency}
          defaultSeasonId={previous?.season.id}
          supplierName={detail.supplier.name}
          labelOf={(i, s) => {
            const l = wb.labelOf(i, s);
            return `${l.service} × ${l.segment}`;
          }}
          onConfirm={wb.actions.copyConfirm}
        />
      )}
      {dialog?.kind === 'diff' && (
        <DiffDialog
          key={dialog.title + dialog.rows.length}
          open
          onOpenChange={(open) => !open && wb.setDialog(null)}
          title={dialog.title}
          subtitle={dialog.subtitle}
          rows={dialog.rows}
          currency={sheet.currency}
          serviceLabel={ROW_HEADER_LABELS[sheet.serviceType]}
          busy={wb.bulk.busy}
          onApply={(patches) => void wb.actions.applyDiff(patches)}
        />
      )}
    </>
  );
}
