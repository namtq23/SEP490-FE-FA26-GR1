import { useState } from 'react';
import { diffDays } from '@/lib/dates';
import type { BackendQuotationDetail, BackendQuotationItem } from '../../services/quotation-detail.api';
import type { ApiQuotationItemInput } from '../../services/quotation-workspace.api';
import { FormField, FormSection, WorkspaceForm } from './WorkspaceForm';
import { ApiPendingPricePicker } from './ApiPendingPricePicker';
import { PriceSourcePanel } from './PriceSourcePanel';
import type { QuotationPriceOption } from '../../services/quotation-price-options.api';

export function ApiItemForm({
  detail,
  item,
  pending,
  error,
  close,
  save,
  initialDay,
  initialCategory,
}: {
  detail: BackendQuotationDetail;
  item?: BackendQuotationItem;
  initialDay?: number;
  initialCategory?: string;
  pending: boolean;
  error?: Error | null;
  close: () => void;
  save: (input: ApiQuotationItemInput, optionIds: number[]) => void;
}) {
  const [cost, setCost] = useState(item?.costUnitPrice ?? 0);
  const [price, setPrice] = useState(item?.unitPrice ?? 0);
  const [markup, setMarkup] = useState(cost > 0 ? (price / cost - 1) * 100 : (detail.markupPercent ?? 0));
  const [quantity, setQuantity] = useState(item?.quantity ?? detail.payingGuestCount + detail.focGuestCount);
  const [foc, setFoc] = useState(item?.supplierFocQuantity ?? 0);
  const [validation, setValidation] = useState<Error | null>(null);
  const [repositoryPrice, setRepositoryPrice] = useState<QuotationPriceOption | null>(null);
  const [manualOverride, setManualOverride] = useState(false);
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState(item?.unit ?? 'PAX');
  const [dayNumber, setDayNumber] = useState(item?.dayNumber ?? initialDay ?? 1);
  const awaitingPrice = !!item && !!detail.unpricedItemIds?.includes(item.id);
  const manual =
    !repositoryPrice && (!item || item.priceSource === 'ESTIMATE' || awaitingPrice || manualOverride);
  return (
    <WorkspaceForm
      title={item ? 'Sửa dịch vụ' : 'Thêm dịch vụ thủ công'}
      description={`Cập nhật dịch vụ và giá theo ${detail.currencyCode}.`}
      grouped
      asideLabel="Nguồn giá để đối chiếu"
      aside={
        <PriceSourcePanel
          detail={detail}
          item={item}
          selected={repositoryPrice}
          manual={manual}
          cost={cost}
          dayNumber={dayNumber}
        />
      }
      pending={pending}
      error={validation ?? error}
      close={close}
      submit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const optionIds = data.getAll('optionIds').map(Number);
        if (!item && detail.options.length > 0 && optionIds.length === 0 && data.has('isApplied')) {
          setValidation(new Error('Chọn ít nhất một phương án cho dịch vụ đang áp dụng.'));
          return;
        }
        setValidation(null);
        const input: ApiQuotationItemInput = {
          ...(!item ||
          Number(data.get('dayNumber')) !== item.dayNumber ||
          String(data.get('serviceCategory')) !== item.serviceCategory
            ? {
                dayNumber: Number(data.get('dayNumber')),
                serviceCategory: String(data.get('serviceCategory')),
              }
            : {}),
          name: String(data.get('name')).trim(),
          description: String(data.get('description')).trim() || null,
          unit: repositoryPrice?.pricingUnit ?? String(data.get('unit')).trim(),
          quantity,
          supplierFocQuantity: foc,
          occurrenceCount: Number(data.get('occurrenceCount')),
          costQuantity: Number(data.get('costQuantity')),
          saleQuantity: Number(data.get('saleQuantity')),
          unitPrice: price,
          isApplied: data.has('isApplied'),
          ...(manual && (!item || awaitingPrice || manualOverride || cost !== item.costUnitPrice)
            ? {
                priceSource: 'ESTIMATE' as const,
                servicePriceId: null,
                sourceUnitPrice: cost,
                sourceCurrencyCode: detail.currencyCode,
                conversionRate: 1,
                costUnitPrice: cost,
              }
            : {}),
          ...(repositoryPrice
            ? {
                servicePriceId: repositoryPrice.id,
                priceSource: 'REPOSITORY' as const,
                sourceUnitPrice: repositoryPrice.netPrice,
                sourceCurrencyCode: repositoryPrice.currencyCode,
                conversionRate:
                  repositoryPrice.currencyCode === detail.currencyCode ? 1 : 1 / detail.exchangeRate,
                costUnitPrice: cost,
                dayNumber: item?.dayNumber ?? undefined,
                serviceCategory: item?.serviceCategory ?? undefined,
              }
            : {}),
        };
        save(input, optionIds);
      }}
    >
      <FormSection title="Nguồn giá và đơn giá" columns={3}>
        {item && (awaitingPrice || item.priceSource === 'REPOSITORY') && (
          <ApiPendingPricePicker
            detail={detail}
            item={item}
            choose={(p, override) => {
              setRepositoryPrice(p);
              setManualOverride(override);
              if (p) {
                if (p.serviceName) setName(p.serviceName.slice(0, 200));
                setUnit(p.pricingUnit);
                const net =
                  p.netPrice * (p.currencyCode === detail.currencyCode ? 1 : 1 / detail.exchangeRate);
                setCost(net);
                setPrice(Number((net * (1 + markup / 100)).toFixed(6)));
              } else if (!override) {
                setCost(item.costUnitPrice);
                setPrice(item.unitPrice);
                setName(item.name);
                setUnit(item.unit);
              }
            }}
          />
        )}
        <FormField label={`Giá vốn / đơn vị (${detail.currencyCode})`}>
          <input
            type="number"
            min="0"
            step="any"
            value={cost}
            readOnly={!manual}
            onChange={(e) => {
              const value = Number(e.target.value);
              setCost(value);
              setPrice(Number((value * (1 + markup / 100)).toFixed(6)));
            }}
            required
          />
        </FormField>
        <FormField label="Markup dòng (%)">
          <input
            type="number"
            min="-100"
            step="any"
            value={Number(markup.toFixed(6))}
            disabled={cost === 0}
            onChange={(e) => {
              const value = Number(e.target.value);
              setMarkup(value);
              setPrice(Number((cost * (1 + value / 100)).toFixed(6)));
            }}
          />
        </FormField>
        <FormField label={`Giá bán / đơn vị (${detail.currencyCode})`}>
          <input
            type="number"
            min="0"
            step="any"
            value={price}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPrice(value);
              if (cost > 0) setMarkup((value / cost - 1) * 100);
            }}
            required
          />
        </FormField>
      </FormSection>
      <FormSection title="Thông tin dịch vụ">
        <FormField label="Tên dịch vụ" wide>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            required
          />
        </FormField>
        <FormField label="Ngày lịch trình">
          <select
            name="dayNumber"
            value={dayNumber}
            onChange={(e) => setDayNumber(Number(e.target.value))}
            required
          >
            {Array.from({ length: diffDays(detail.startDate, detail.endDate) + 1 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Ngày {i + 1} · {detail.itinerary?.find((d) => d.dayNumber === i + 1)?.title}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Loại dịch vụ">
          <select
            name="serviceCategory"
            defaultValue={item?.serviceCategory ?? initialCategory ?? ''}
            required
          >
            <option value="" disabled>
              Chọn loại dịch vụ
            </option>
            <option value="ACCOMMODATION">Khách sạn</option>
            <option value="TRANSPORT">Xe</option>
            <option value="DINING">Nhà hàng</option>
            <option value="ATTRACTION">Cảnh điểm</option>
            <option value="VISA">Visa</option>
          </select>
        </FormField>
      </FormSection>
      <FormSection title="Số lượng và cách tính">
        <FormField label="Đơn vị tính">
          <input name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={50} required />
        </FormField>
        <FormField label="Số lượng">
          <input
            name="quantity"
            type="number"
            min="0.000001"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            required
          />
        </FormField>
        <FormField label="Số lần / số đêm">
          <input
            name="occurrenceCount"
            type="number"
            min="0.000001"
            step="any"
            defaultValue={item?.occurrenceCount ?? 1}
            required
          />
        </FormField>
        <FormField label="FOC nhà cung cấp">
          <input
            name="supplierFocQuantity"
            type="number"
            min="0"
            max={quantity}
            step="any"
            value={foc}
            onChange={(e) => setFoc(Number(e.target.value))}
            required
          />
        </FormField>
        <FormField label="Số lượng tính vốn">
          <input
            name="costQuantity"
            type="number"
            min="0"
            max={quantity}
            step="any"
            defaultValue={item?.costQuantity ?? quantity - foc}
            required
          />
        </FormField>
        <FormField label="Số lượng tính bán">
          <input
            name="saleQuantity"
            type="number"
            min="0"
            max={quantity}
            step="any"
            defaultValue={item?.saleQuantity ?? quantity}
            required
          />
        </FormField>
      </FormSection>
      <FormSection title="Ghi chú và áp dụng">
        <FormField label="Ghi chú" wide>
          <textarea name="description" aria-label="Ghi chú" defaultValue={item?.description ?? ''} />
        </FormField>
        <FormField label="Cộng vào báo giá">
          <input
            name="isApplied"
            type="checkbox"
            defaultChecked={awaitingPrice || (item?.isApplied ?? true)}
          />
        </FormField>
        {!item &&
          detail.options.map((option) => (
            <FormField key={option.id} label={`Thuộc phương án ${option.code} · ${option.name}`}>
              <input name="optionIds" value={option.id} type="checkbox" defaultChecked />
            </FormField>
          ))}
      </FormSection>
    </WorkspaceForm>
  );
}
