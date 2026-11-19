import { useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SERVICE_CATEGORIES } from '../services/tours.types';
import { suggestQuantity } from '../utils/suggest-quantity';
import type { QuantityErrors, QuantityRow, QuantityRows, QuoteService } from '../utils/quote-rows';
import { suggestRows } from '../utils/quote-rows';
import { UNIT_OPTIONS, unitLabel } from '../utils/tour-items';
import { TourNotice } from './TourUi';
import type { PricePreviewRow } from '../services/tour-quotation.api';
import { previewLabel, previewSummary } from '../utils/price-preview';
import { QuotePriceChooser } from './QuotePriceChooser';
import { addDays } from '@/lib/dates';
import s from './TourQuoteQuantities.module.css';

export function TourQuoteQuantities({
  services,
  rows,
  setRows,
  guests,
  errors,
  preview,
  pricing,
}: {
  services: QuoteService[];
  rows: QuantityRows;
  setRows: (rows: QuantityRows) => void;
  guests: number;
  errors: QuantityErrors;
  /** Xem trước giá: null khi chưa chọn ngày đi + phân khúc. */
  preview: { rows: PricePreviewRow[] | undefined; loading: boolean; error: Error | null } | null;
  /** Ngày đi + phân khúc để chọn giá trong Kho giá cho từng dòng. */
  pricing: { startDate: string; segmentId: number | null };
}) {
  // Giữ chữ người dùng gõ sai (vd "2a") để hiện lại trong ô, số thì lưu vào rows.
  const [rawQty, setRawQty] = useState<Record<number, string>>({});
  const [rawTimes, setRawTimes] = useState<Record<number, string>>({});
  const byItem = new Map(preview?.rows?.map((r) => [r.tourItemId, r]));
  // Dòng đã chọn giá tay tính như có giá.
  const summary = preview?.rows
    ? previewSummary(
        preview.rows.map((r) => (rows[r.tourItemId]?.price ? { ...r, status: 'PRICED' as const } : r)),
      )
    : null;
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
          {transport} dòng xe để mặc định 1 — nhập số xe / chuyến đủ chỗ cho {guests} khách + hướng dẫn viên.
        </p>
      )}
      <p role="status" className={s.previewBar}>
        {!preview
          ? 'Chọn ngày khởi hành và thị trường khách để xem trước dịch vụ nào tự có giá.'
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
              <th>
                <abbr title="Số lần dùng dịch vụ trong ngày (vd 2 bữa, 2 lượt xe). Lưu trú luôn 1 đêm cho mỗi ngày.">
                  Số lần
                </abbr>
              </th>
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
              const error = errors[item.id] ?? {};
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
                  </td>
                  <td>
                    <Input
                      inputMode="numeric"
                      autoComplete="off"
                      aria-invalid={!!error.quantity || undefined}
                      aria-label={`Số lượng ${item.description}`}
                      value={Number.isNaN(row.quantity) ? (rawQty[item.id] ?? '') : (row.quantity ?? '')}
                      onChange={(e) => {
                        setRawQty({ ...rawQty, [item.id]: e.target.value });
                        patch(item.id, { quantity: parseCount(e.target.value), manual: true });
                      }}
                    />
                    <CellError message={error.quantity} />
                  </td>
                  <td>
                    {row.price ? (
                      // Đã chọn giá: đơn vị phải theo giá (giá 20 USD/khách mà đổi sang "bàn" là sai tiền) — bỏ chọn giá để đổi.
                      <div
                        className={s.fixedUnit}
                        title="Đơn vị theo giá đã chọn — bỏ chọn giá để đổi đơn vị"
                      >
                        <span>{unitLabel(row.unit ?? '')}</span>
                        <small className={s.meta}>theo giá đã chọn</small>
                      </div>
                    ) : units.length ? (
                      <select
                        className={s.select}
                        aria-label={`Đơn vị ${item.description}`}
                        aria-invalid={!!error.unit || undefined}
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
                        {legacy && (
                          <option value={legacy}>
                            {unitLabel(legacy)}
                            {' (cũ)'}
                          </option>
                        )}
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
                    <CellError message={error.unit} />
                  </td>
                  <td>
                    {item.serviceCategory === 'ACCOMMODATION' ? (
                      <div
                        className={s.fixedUnit}
                        title="Mỗi dòng lưu trú là 1 đêm của đúng ngày đó; ở nhiều đêm thì tour có dòng lưu trú ở từng ngày."
                      >
                        <span>1 đêm</span>
                        <small className={s.meta}>theo ngày</small>
                      </div>
                    ) : (
                      <>
                        <Input
                          inputMode="numeric"
                          autoComplete="off"
                          aria-invalid={!!error.times || undefined}
                          aria-label={`Số lần ${item.description}`}
                          value={Number.isNaN(row.times) ? (rawTimes[item.id] ?? '') : (row.times ?? '')}
                          onChange={(e) => {
                            setRawTimes({ ...rawTimes, [item.id]: e.target.value });
                            patch(item.id, { times: parseCount(e.target.value) });
                          }}
                        />
                        <CellError message={error.times} />
                      </>
                    )}
                  </td>
                  <td>
                    <PriceCell
                      row={byItem.get(item.id)}
                      ready={!!preview?.rows}
                      chosen={row.price}
                      onClear={() => patch(item.id, { price: null })}
                      chooser={(label) => (
                        <QuotePriceChooser
                          category={item.serviceCategory}
                          date={
                            /^\d{4}-\d{2}-\d{2}$/.test(pricing.startDate)
                              ? addDays(pricing.startDate, item.day - 1)
                              : null
                          }
                          segmentId={pricing.segmentId}
                          current={row.price}
                          label={label}
                          // Dòng báo giá dùng đúng đơn vị của giá (BE từ chối nếu khác đơn vị).
                          onChoose={(price) => patch(item.id, { price, unit: price.unit })}
                        />
                      )}
                    />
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

function PriceCell({
  row,
  ready,
  chosen,
  onClear,
  chooser,
}: {
  row: PricePreviewRow | undefined;
  ready: boolean;
  chosen: QuantityRow['price'];
  onClear: () => void;
  chooser: (label: string) => ReactNode;
}) {
  if (chosen)
    return (
      <div className={s.priceCell}>
        <span className={s.ok}>✓ {chosen.label}</span>
        <small className={s.meta}>
          Chọn tay · {chosen.supplier}
          {chosen.service ? ` · ${chosen.service}` : ''}
        </small>
        <div className={s.priceActions}>
          {chooser('Đổi')}
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Bỏ chọn
          </Button>
        </div>
      </div>
    );
  if (!ready || !row)
    return (
      <div className={s.priceCell}>
        <span className={s.meta}>—</span>
        {chooser('Chọn NCC & giá')}
      </div>
    );
  const label = previewLabel(row);
  return (
    <div className={s.priceCell}>
      <span className={label.tone === 'ok' ? s.ok : label.tone === 'warn' ? s.warnText : s.waitText}>
        {label.tone === 'ok' ? '✓ ' : '⚠ '}
        {label.text}
      </span>
      {label.hint && <small className={s.meta}>{label.hint}</small>}
      {chooser(label.tone === 'ok' ? 'Đổi giá' : 'Chọn NCC & giá')}
    </div>
  );
}

/** Số nguyên người dùng gõ: trống → null, có ký tự lạ → NaN (để báo lỗi thay vì âm thầm bỏ qua). */
function parseCount(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  return /^\d+$/.test(t) ? Number(t) : Number.NaN;
}

function CellError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={s.error}>
      {message}
    </p>
  );
}
