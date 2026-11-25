import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useApiQuotation } from '../../hooks/use-api-quotation';
import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../../services/quotation-detail.api';
import type { InlineDraft } from '../../utils/comparison-inline';
import { draftCostBasis, supplierChangePatch } from '../../utils/comparison-supplier';
import { QuotationSupplierPicker, type SupplierSelection } from './QuotationSupplierPicker';
import { SupplierChangeDiff } from './SupplierChangeDiff';
import styles from './QuotationComparison.module.css';

export function ComparisonSupplierChange({
  detail,
  item,
  draft,
  busy,
  setSaving,
  saved,
  close,
}: {
  detail: Detail;
  item: Item;
  draft: InlineDraft;
  busy: boolean;
  setSaving: (pending: boolean) => void;
  saved: () => void;
  close: () => void;
}) {
  const [selection, setSelection] = useState<SupplierSelection | null>(null);
  const [cost, setCost] = useState('');
  const [sale, setSale] = useState('');
  const defaultUnit =
    (
      {
        ACCOMMODATION: 'ROOM',
        DINING: 'MEAL',
        TRANSPORT: 'TRIP',
        ATTRACTION: 'TICKET',
        VISA: 'PERSON',
      } as Record<string, string>
    )[item.serviceCategory ?? ''] ?? 'PERSON';
  const [unit, setUnit] = useState(defaultUnit);
  const [error, setError] = useState<string | null>(null);
  const mutation = useApiQuotation(String(detail.id));
  return (
    <tr>
      <td colSpan={13}>
        <section
          className={styles.supplierPanel}
          aria-label={`Đổi NCC · v${detail.versionNumber} · ${item.name}`}
        >
          <strong>Đổi NCC / giá · v{detail.versionNumber}</strong>
          <p>
            Đang sửa: {item.name}. Giữ số lượng, FOC, số lần/đêm và phương án; thay dịch vụ, đơn vị và nguồn
            giá theo lựa chọn mới. Các ô chưa lưu của hàng này sẽ được lưu cùng.
          </p>
          <fieldset disabled={busy}>
            <QuotationSupplierPicker
              detail={detail}
              category={item.serviceCategory ?? ''}
              dayNumber={item.dayNumber ?? 1}
              activeOnly
              choose={(next) => {
                setSelection(next);
                setError(null);
                setCost('');
                setSale('');
                setUnit(defaultUnit);
                if (next?.price) {
                  const p = next.price;
                  const rate = p.currencyCode === detail.currencyCode ? 1 : 1 / detail.exchangeRate;
                  const amount = Math.round(p.netPrice * rate * 1e6) / 1e6;
                  setCost(String(amount));
                  setUnit(p.pricingUnit);
                  const markup =
                    item.costUnitPrice > 0
                      ? item.unitPrice / item.costUnitPrice
                      : 1 + (detail.markupPercent ?? 0) / 100;
                  setSale(String(Math.round(amount * markup * 100) / 100));
                }
              }}
            />
            {selection && (
              <div className={styles.supplierPrices}>
                <label>
                  Giá vốn mới ({detail.currencyCode})
                  <input
                    aria-label="Giá vốn NCC mới"
                    type="number"
                    min="0"
                    step="0.01"
                    value={cost}
                    readOnly={!!selection.price}
                    onChange={(e) => {
                      setCost(e.target.value);
                      const markup =
                        item.costUnitPrice > 0
                          ? item.unitPrice / item.costUnitPrice
                          : 1 + (detail.markupPercent ?? 0) / 100;
                      setSale(
                        e.target.value === ''
                          ? ''
                          : String(Math.round(Number(e.target.value) * markup * 100) / 100),
                      );
                    }}
                  />
                </label>
                <label>
                  Giá bán mới ({detail.currencyCode})
                  <input
                    aria-label="Giá bán NCC mới"
                    type="number"
                    min="0"
                    step="0.01"
                    value={sale}
                    onChange={(e) => setSale(e.target.value)}
                  />
                </label>
                <label>
                  Đơn vị mới
                  <input
                    aria-label="Đơn vị NCC mới"
                    value={unit}
                    readOnly={!!selection.price}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </label>
              </div>
            )}
            {selection && cost !== '' && Number.isFinite(Number(cost)) && (
              <SupplierChangeDiff
                item={item}
                newUnitCost={Number(cost)}
                currency={detail.currencyCode}
                basis={draftCostBasis(item, draft)}
                awaitingPrice={!!detail.unpricedItemIds?.includes(item.id)}
                autoFoc={item.focMode !== 'MANUAL' && draft.costQuantity === undefined}
              />
            )}
            {selection && !selection.price && (
              <p className={styles.note}>
                Giá NCC cũ đã được bỏ. Nhập giá mới đã kiểm tra; giá nhập tay được lưu là giá ước tính.
              </p>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <Button variant="outline" size="sm" disabled={busy} onClick={close}>
              Huỷ đổi NCC
            </Button>
            <Button
              size="sm"
              disabled={busy || !selection || cost === '' || sale === ''}
              onClick={async () => {
                try {
                  setError(null);
                  const input = supplierChangePatch(detail, item, draft, selection, cost, sale, unit);
                  setSaving(true);
                  await mutation.mutateAsync({ kind: 'item', itemId: item.id, input });
                  saved();
                  close();
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Chưa đổi được NCC.');
                } finally {
                  setSaving(false);
                }
              }}
            >
              {mutation.isPending ? 'Đang lưu…' : `Lưu NCC vào v${detail.versionNumber}`}
            </Button>
          </div>
        </section>
      </td>
    </tr>
  );
}
