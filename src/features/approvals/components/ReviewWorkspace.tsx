import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { ActivityLog } from '@/features/price-sheets/components/ActivityLog';
import { CellDetailSheet } from '@/features/price-sheets/components/CellDetailSheet';
import { ContractPdfPanel, PanelFrame } from '@/features/price-sheets/components/ContractPdfPanel';
import { PriceMatrix } from '@/features/price-sheets/components/PriceMatrix';
import { SigmaBar } from '@/features/price-sheets/components/SigmaBar';
import { netPrice } from '@/features/price-sheets/utils/cell-price';
import { moneyLabel } from '@/features/price-sheets/utils/cell-display';
import type { Review } from '../hooks/use-review';
import { ReturnPanel } from './ReturnPanel';

const VIEW_HINTS = [
  { keys: '↑↓←→', label: 'di chuyển' },
  { keys: 'Alt+P', label: 'thu gọn PDF' },
  { keys: 'Alt+←/→', label: 'đổi rộng' },
];
const RETURN_HINTS = [
  { keys: 'Space', label: 'gắn ô' },
  { keys: 'Esc', label: 'huỷ' },
  { keys: '↑↓←→', label: 'di chuyển' },
];

/** Ma trận chỉ đọc + lịch sử thao tác ‖ khung PDF hoặc panel trả về; thanh Σ đáy (S15/S15b). */
export function ReviewWorkspace({ review }: { review: Review }) {
  const seasons = useSeasons();
  const { detail, ctrl, returnState: rs } = review;
  const { sheet, supplier, contract, season, items, segments, previous } = detail;
  const { columns, visibleItems } = review;
  const item = visibleItems[ctrl.grid.active.row];
  const seg = columns[ctrl.grid.active.col]?.segment;
  const net = item && seg ? netPrice(review.cellAt(item.id, seg.id)) : null;
  const prevNet =
    item && seg
      ? netPrice(previous?.cells.find((c) => c.serviceItemId === item.id && c.segmentId === seg.id))
      : null;
  const history = (
    <ActivityLog
      history={detail.history}
      people={detail.people}
      seasonName={(id) => seasons.data?.find((s) => s.id === id)?.name ?? ''}
      context={{ contractCode: contract.code, seasonName: season.name }}
    />
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-rule bg-sheet">
      <div ref={review.pdf.containerRef} className="flex min-h-0 flex-1">
        {/* Ma trận sát mép như Trình nhập (đủ chỗ 4 cột phân khúc khi PDF 35% ở 1440px); lịch sử có lề riêng. */}
        <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto bg-paper pb-3">
          <PriceMatrix
            label={`Ma trận giá ${supplier.name} — ${season.name} (chỉ đọc)`}
            items={visibleItems}
            columns={columns}
            serviceType={sheet.serviceType}
            currency={sheet.currency}
            cellAt={review.cellAt}
            flags={review.flags}
            previousSeasonName={previous?.season.name}
            ctrl={ctrl}
            locked
            hide={{
              onHideColumn: review.actions.hideColumn,
              onHideSegment: review.actions.hideSegment,
              onHideRow: review.actions.hideRow,
            }}
            returnMode={
              review.mode === 'return'
                ? { flagged: rs.flagged, onToggle: review.actions.toggleKey }
                : undefined
            }
            className="shrink-0 border-x-0 border-t-0"
          />
          <section aria-labelledby="activity-title" className="flex flex-col gap-2 px-3">
            <h2 id="activity-title" className="font-serif text-section text-ink">
              Lịch sử thao tác
            </h2>
            {history}
          </section>
        </div>
        {review.mode === 'return' ? (
          <PanelFrame
            panel={review.pdf}
            collapsedLabel="Trả về"
            forceOpen
            onClose={review.actions.cancelReturn}
          >
            <ReturnPanel
              submitterName={detail.people[sheet.submittedBy ?? sheet.createdBy] ?? 'Người gửi'}
              reason={rs.reason}
              onReason={rs.setReason}
              note={rs.note}
              onNote={rs.setNote}
              flagged={rs.flaggedList}
              onUnflag={review.actions.toggleKey}
              showErrors={rs.showErrors}
              busy={review.returning}
              onCancel={review.actions.cancelReturn}
              onSubmit={review.actions.submitReturn}
            />
          </PanelFrame>
        ) : (
          <ContractPdfPanel
            panel={review.pdf}
            contract={contract}
            supplierName={supplier.name}
            season={season}
            items={items}
            segments={segments}
            cellAt={review.cellAt}
            activeRow={ctrl.grid.active.row}
            // Người duyệt chỉ đối chiếu với file NCC gửi về, không gắn/bỏ file.
            sheetFile={{ file: sheet.file, editable: false, saving: false, onSave: () => {} }}
            history={history}
          />
        )}
      </div>
      <SigmaBar
        locked
        progress={review.progress}
        currency={sheet.currency}
        sigma={null}
        extra={
          review.mode === 'return' ? (
            <span className="font-semibold text-danger">Đã gắn {rs.flagged.size} ô để trả về</span>
          ) : (
            review.conflicts.length > 0 && (
              <span className="font-semibold text-gold-ink">{review.conflicts.length} ô lệch</span>
            )
          )
        }
        activeLabel={
          item &&
          seg && (
            <>
              Ô chọn: {item.name} × {seg.name} ·{' '}
              {net === null ? 'chưa có giá' : moneyLabel(net, sheet.currency)}
              {prevNet !== null &&
                previous &&
                ` (${previous.season.name}: ${moneyLabel(prevNet, sheet.currency)})`}
            </>
          )
        }
        hints={review.mode === 'return' ? RETURN_HINTS : VIEW_HINTS}
      />
      <CellDetailSheet
        open={review.detailOpen}
        onOpenChange={review.setDetailOpen}
        item={item}
        segment={seg}
        cell={item && seg ? review.cellAt(item.id, seg.id) : undefined}
        currency={sheet.currency}
        previous={previous ? { seasonName: previous.season.name, net: prevNet } : undefined}
        readOnly
        onSave={() => review.setDetailOpen(false)}
      />
    </section>
  );
}
