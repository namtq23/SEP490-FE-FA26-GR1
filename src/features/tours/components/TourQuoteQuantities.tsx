import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SERVICE_CATEGORIES } from '../services/tours.types';
import { suggestQuantity } from '../utils/suggest-quantity';
import type { QuantityErrors, QuantityRow, QuantityRows, QuoteService } from '../utils/quote-rows';
import { suggestRows } from '../utils/quote-rows';
import { UNIT_OPTIONS } from '../utils/tour-items';
import { TourNotice } from './TourUi';
import type { PricePreviewRow } from '../services/tour-quotation.api';
import { previewLabel, previewSummary } from '../utils/price-preview';
import s from './TourQuoteQuantities.module.css';

export function TourQuoteQuantities({
  services,
  rows,
  setRows,
  guests,
  errors,
  preview,
}: {
  services: QuoteService[];
  rows: QuantityRows;
  setRows: (rows: QuantityRows) => void;
  guests: number;
  errors: QuantityErrors;
  /** Xem trước giá: null khi chưa chọn ngày đi + phân khúc. */
  preview: { rows: PricePreviewRow[] | undefined; loading: boolean; error: Error | null } | null;
}) {
  const byItem = new Map(preview?.rows?.map((r) => [r.tourItemId, r]));
  const summary = preview?.rows ? previewSummary(preview.rows) : null;
  const patch = (id: number, value: Partial<QuantityRow>) =>
    setRows({ ...rows, [id]: { ...rows[id]!, ...value } });
  const manualCount = services.filter((i) => rows[i.id]?.manual).length;
  const transport = services.filter((i) => i.serviceCategory === 'TRANSPORT').length;
  return (
    <>
      <div className={s.toolbar}>
        <TourNotice>
          Số lượng được gợi ý theo <strong>{guests} khách</strong> (trả tiền + FOC): phòng = khách ÷ 2 làm
          tròn lên, suất ăn / vé / visa = số khách, bàn = khách ÷ 10. Ô bạn sửa tay được giữ nguyên khi đổi số
          khách.
        </TourNotice>
        <Button
          type="button"
          variant="outline"
          disabled={!services.length}
          onClick={() => setRows(suggestRows(services, guests, rows, true))}
        >
          <RotateCcw aria-hidden />
          Tính lại theo số khách{manualCount ? ` (bỏ ${manualCount} ô sửa tay)` : ''}
        </Button>
      </div>
      {transport > 0 && (
        <p role="note" className={s.warning}>
          {transport} dòng xe giữ số lượng theo tour mẫu — kiểm tra loại xe đủ chỗ cho {guests} khách + hướng
          dẫn viên.
        </p>
      )}
      <p role="status" className={s.previewBar}>
        {!preview
          ? 'Chọn ngày khởi hành và phân khúc để xem trước dịch vụ nào tự có giá.'
          : preview.loading
            ? 'Đang kiểm tra giá…'
            : preview.error
              ? `Không xem trước được giá: ${preview.error.message}`
              : summary && (
                  <>
                    <strong className={s.ok}>{summary.priced}</strong>/{summary.total} dịch vụ tự có giá
                    {summary.pending > 0 && (
                      <>
                        {' · '}
                        <strong className={s.warnText}>{summary.pending}</strong> dòng sẽ chờ giá — vẫn tạo
                        được báo giá, nhưng phải có giá trước khi gửi khách.
                      </>
                    )}
                  </>
                )}
      </p>
      <div className={s.scroll}>
        <table>
          <thead>
            <tr>
              <th>Ngày / dịch vụ</th>
              <th>Số lượng</th>
              <th>Đơn vị</th>
              <th>Số lần / đêm</th>
              <th>Giá (xem trước)</th>
            </tr>
          </thead>
          <tbody>
            {services.map((item) => {
              const row = rows[item.id];
              if (!row) return null;
              const hint = suggestQuantity(
                { serviceCategory: item.serviceCategory, unit: row.unit, quantity: item.quantity },
                guests,
              );
              const units = item.serviceCategory ? UNIT_OPTIONS[item.serviceCategory] : [];
              const legacy = row.unit && !units.some((u) => u.value === row.unit) ? row.unit : null;
              const error = errors[item.id];
              return (
                <tr key={item.id}>
                  <td>
                    <div>
                      Ngày {item.day} · {item.description}
                    </div>
                    <small className={s.meta}>
                      {item.serviceCategory ? SERVICE_CATEGORIES[item.serviceCategory] : 'Chưa phân loại'} ·{' '}
                      {row.manual ? (
                        <span className={s.manual}>Đã sửa tay (gợi ý: {hint.quantity})</span>
                      ) : (
                        <span className={hint.auto ? s.auto : s.kept}>{hint.reason}</span>
                      )}
                    </small>
                    {error && (
                      <p role="alert" className={s.error}>
                        {error}
                      </p>
                    )}
                  </td>
                  <td>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      aria-invalid={!!error}
                      aria-label={`Số lượng ${item.description}`}
                      value={row.quantity ?? ''}
                      onChange={(e) =>
                        patch(item.id, {
                          quantity: e.target.value === '' ? null : Number(e.target.value),
                          manual: true,
                        })
                      }
                    />
                  </td>
                  <td>
                    {units.length ? (
                      <select
                        className={s.select}
                        aria-label={`Đơn vị ${item.description}`}
                        value={row.unit ?? ''}
                        onChange={(e) => {
                          const unit = e.target.value || null;
                          const next = { ...row, unit };
                          // Đổi đơn vị (vd suất ↔ bàn) thì gợi ý lại nếu chưa sửa tay.
                          if (!row.manual)
                            next.quantity = suggestQuantity(
                              { serviceCategory: item.serviceCategory, unit, quantity: item.quantity },
                              guests,
                            ).quantity;
                          setRows({ ...rows, [item.id]: next });
                        }}
                      >
                        {!row.unit && <option value="">Chọn đơn vị…</option>}
                        {legacy && <option value={legacy}>{legacy} (cũ)</option>}
                        {units.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        maxLength={50}
                        aria-label={`Đơn vị ${item.description}`}
                        value={row.unit ?? ''}
                        onChange={(e) => patch(item.id, { unit: e.target.value || null })}
                      />
                    )}
                  </td>
                  <td>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      aria-label={`Số lần ${item.description}`}
                      value={row.times ?? ''}
                      onChange={(e) =>
                        patch(item.id, { times: e.target.value === '' ? null : Number(e.target.value) })
                      }
                    />
                  </td>
                  <td>
                    <PriceCell row={byItem.get(item.id)} ready={!!preview?.rows} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function PriceCell({ row, ready }: { row: PricePreviewRow | undefined; ready: boolean }) {
  if (!ready || !row) return <span className={s.meta}>—</span>;
  const label = previewLabel(row);
  return (
    <div>
      <span className={label.tone === 'ok' ? s.ok : label.tone === 'warn' ? s.warnText : s.waitText}>
        {label.tone === 'ok' ? '✓ ' : '⚠ '}
        {label.text}
      </span>
      {label.hint && <small className={s.meta}>{label.hint}</small>}
    </div>
  );
}
