import { Fragment, useState } from 'react';
import { ComparisonSupplierChange } from './ComparisonSupplierChange';
import { Button } from '@/components/ui/button';
import { useApiQuotation } from '../../hooks/use-api-quotation';
import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../../services/quotation-detail.api';
import type { ComparedLine } from '../../utils/version-comparison';
import { inlineItemPatch, type InlineDraft, type InlineField } from '../../utils/comparison-inline';
import styles from './QuotationComparison.module.css';

export function ComparisonInlineRow({
  detail,
  item,
  line,
  editable,
  draft,
  change,
  saved,
  busy,
  saving,
  setSaving,
  side,
}: {
  detail: Detail;
  item?: Item;
  line: ComparedLine;
  editable: boolean;
  draft: InlineDraft;
  change: (field: InlineField, value: string) => void;
  saved: () => void;
  busy: boolean;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  side: 'before' | 'after';
}) {
  const mutation = useApiQuotation(String(detail.id));
  const [validation, setValidation] = useState<string | null>(null);
  const dirty = Object.keys(draft).length > 0;
  const [changingSupplier, setChangingSupplier] = useState(false);
  const isChanged = (key: string) => line.fields.some((f) => f.key === key && f.changed);
  const modeLabel = (m?: 'AUTO' | 'MANUAL') => (m === 'MANUAL' ? 'Nhập tay' : m === 'AUTO' ? 'Tự động' : null);
  const focNote = item && (item.focMode || isChanged('focMode')) ? modeLabel(item.focMode) : null;
  const costRuleParts = item
    ? [
        (item.adjustmentCount ?? 0) > 0 || isChanged('adjustmentCount')
          ? `${item.adjustmentCount ?? 0} quy tắc`
          : null,
        item.baseCostUnitPrice != null &&
        (item.baseCostUnitPrice !== item.costUnitPrice || isChanged('baseCostUnitPrice'))
          ? `gốc ${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(item.baseCostUnitPrice)}`
          : null,
      ].filter(Boolean)
    : [];
  const saleRuleParts = item
    ? [
        item.salePriceMode === 'MANUAL' || isChanged('salePriceMode')
          ? item.salePriceMode === 'MANUAL'
            ? 'Bán nhập tay'
            : 'Bán theo quy tắc'
          : null,
        item.markupPercent != null || isChanged('markupPercent')
          ? `Markup ${item.markupPercent ?? 0}%`
          : null,
      ].filter(Boolean)
    : [];
  const field = (key: InlineField, label: string, numeric = false) => {
    if (!item) return null;
    const locked =
      !editable || (item.priceSource === 'REPOSITORY' && (key === 'costUnitPrice' || key === 'unit'));
    const changed = line.fields.some((f) => f.key === key && f.changed);
    let value = draft[key] ?? String(item[key] ?? '');
    if (
      key === 'costQuantity' &&
      draft.costQuantity === undefined &&
      (draft.quantity !== undefined || draft.supplierFocQuantity !== undefined)
    ) {
      value = String(
        Math.max(
          0,
          Number(draft.quantity ?? item.quantity) -
            Number(draft.supplierFocQuantity ?? item.supplierFocQuantity),
        ),
      );
    }
    if (key === 'saleQuantity' && draft.saleQuantity === undefined && draft.quantity !== undefined)
      value = draft.quantity;
    return (
      <td className={changed ? styles.changed : undefined} data-field={key}>
        {locked ? (
          <span
            className={key === 'description' ? styles.notePreview : undefined}
            title={
              key === 'description'
                ? value
                : item.priceSource === 'REPOSITORY'
                  ? 'Giá và đơn vị theo Kho giá'
                  : value
            }
          >
            {numeric
              ? new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Number(value))
              : value || '—'}
          </span>
        ) : key === 'description' ? (
          <textarea
            rows={1}
            aria-label={`${label} · v${detail.versionNumber} · ${item.name}`}
            value={value}
            disabled={busy}
            onChange={(e) => change(key, e.target.value)}
            className={styles.inlineInput}
          />
        ) : (
          <input
            aria-label={`${label} · v${detail.versionNumber} · ${item.name}`}
            title={value}
            className={styles.inlineInput}
            value={value}
            disabled={busy}
            type={numeric ? 'number' : 'text'}
            min={numeric ? 0 : undefined}
            step={numeric ? (key === 'costUnitPrice' || key === 'unitPrice' ? '0.01' : '1') : undefined}
            onChange={(e) => change(key, e.target.value)}
          />
        )}
        {key === 'name' && (
          <small className={styles.supplier}>
            {item.supplierName ?? 'Chưa chọn NCC'}
            {isChanged('dayNumber') ? ` · Ngày ${item.dayNumber ?? 'chưa xếp'}` : ''}
            {(isChanged('singleRoomCount') || isChanged('singleSupplementTotal')) &&
              ` · ${item.singleRoomCount ?? 0} phòng đơn (PT ${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(item.singleSupplementTotal ?? 0)})`}
          </small>
        )}
        {key === 'supplierFocQuantity' && focNote && (
          <small className={isChanged('focMode') ? `${styles.supplier} ${styles.changed}` : styles.supplier}>
            {focNote}
          </small>
        )}
        {key === 'costUnitPrice' && costRuleParts.length > 0 && (
          <small
            className={
              isChanged('adjustmentCount') || isChanged('baseCostUnitPrice')
                ? `${styles.supplier} ${styles.changed}`
                : styles.supplier
            }
          >
            {costRuleParts.join(' · ')}
          </small>
        )}
        {key === 'unitPrice' && saleRuleParts.length > 0 && (
          <small
            className={
              isChanged('salePriceMode') || isChanged('markupPercent')
                ? `${styles.supplier} ${styles.changed}`
                : styles.supplier
            }
          >
            {saleRuleParts.join(' · ')}
          </small>
        )}
        {key === 'name' && editable && item.dayNumber && item.serviceCategory && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className={styles.supplierLink}
            disabled={busy}
            onClick={() => setChangingSupplier(!changingSupplier)}
          >
            {changingSupplier ? 'Đóng bộ chọn NCC' : 'Đổi NCC / giá'}
          </Button>
        )}
      </td>
    );
  };
  return (
    <Fragment>
      <tr
        data-kind={line.kind}
        data-version={detail.versionNumber}
        data-side={side}
        className={side === 'after' ? styles.lowerRow : undefined}
      >
        <th scope="row">
          <strong>v{detail.versionNumber}</strong>{' '}
          <span className={styles.rowCurrency}>{detail.currencyCode}</span>
          <small className={styles.versionState}>{editable ? 'Nháp' : 'Chỉ xem'}</small>
        </th>
        {!item ? (
          <td colSpan={12} className={styles.missing}>
            Không có dịch vụ này trong v{detail.versionNumber}.
          </td>
        ) : (
          <>
            {field('name', 'Tên dịch vụ')}
            {field('quantity', 'Số lượng', true)}
            {field('unit', 'Đơn vị')}
            {field('occurrenceCount', 'Số lần / đêm', true)}
            {field('supplierFocQuantity', 'FOC NCC', true)}
            {field('costQuantity', 'SL tính vốn', true)}
            {field('saleQuantity', 'SL tính bán', true)}
            {field('costUnitPrice', 'Giá vốn', true)}
            {field('unitPrice', 'Giá bán', true)}
            <td
              className={
                line.fields.some((f) => f.key === 'totalAmount' && f.changed) ? styles.changed : undefined
              }
            >
              {new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(item.totalAmount ?? 0)}
            </td>
            {field('description', 'Ghi chú')}
            <td className={styles.rowActions}>
              {editable ? (
                <>
                  <Button
                    variant={dirty ? 'default' : 'outline'}
                    size="sm"
                    disabled={!dirty || busy}
                    onClick={async () => {
                      try {
                        setValidation(null);
                        const input = inlineItemPatch(item, draft, detail.currencyCode);
                        setSaving(true);
                        await mutation.mutateAsync({ kind: 'item', itemId: item.id, input });
                        saved();
                      } catch (error) {
                        setValidation(error instanceof Error ? error.message : 'Chưa lưu được thay đổi.');
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    {saving ? 'Đang lưu…' : `Lưu vào v${detail.versionNumber}`}
                  </Button>
                  {dirty && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        saved();
                        mutation.reset();
                        setValidation(null);
                      }}
                    >
                      Bỏ sửa
                    </Button>
                  )}
                  {dirty && <small>Chưa lưu</small>}
                  {validation && <p role="alert">{validation}</p>}
                </>
              ) : (
                <small title="Bản đã gửi/chốt hoặc ngoài quyền sửa">Chỉ xem</small>
              )}
            </td>
          </>
        )}
      </tr>
      {changingSupplier && item && editable && (
        <ComparisonSupplierChange
          detail={detail}
          item={item}
          draft={draft}
          busy={busy}
          setSaving={setSaving}
          saved={saved}
          close={() => setChangingSupplier(false)}
        />
      )}
    </Fragment>
  );
}
