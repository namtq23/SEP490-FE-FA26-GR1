import { useState } from 'react';
import { diffDays } from '@/lib/dates';
import type { BackendQuotationDetail, BackendQuotationItem } from '../../services/quotation-detail.api';
import type { ApiQuotationItemInput } from '../../services/quotation-workspace.api';
import { FormField, FormSection, WorkspaceForm } from './WorkspaceForm';
import { ApiPendingPricePicker } from './ApiPendingPricePicker';
import { PriceSourcePanel } from './PriceSourcePanel';
import type { QuotationPriceOption } from '../../services/quotation-price-options.api';
import { Button } from '@/components/ui/button';
import { QuotationSupplierPicker, type SupplierSelection } from './QuotationSupplierPicker';
import { SupplierChangeDiff } from './SupplierChangeDiff';
import { AlternativesField } from './AlternativesField';
import { MealPicker } from '@/features/tours/components/MealPicker';
import { allowedMeals, normalizeMeals } from '@/features/tours/utils/meals';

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
  // Giá vốn gốc (trước quy tắc). BE cộng phụ thu/giảm giá rồi trả giá vốn sau quy tắc.
  const itemBase = item ? (item.baseCostUnitPrice ?? item.costUnitPrice) : 0;
  const [costText, setCostText] = useState(String(itemBase));
  const cost = Number(costText) || 0;
  const setCost = (n: number) => setCostText(String(n));
  // AUTO = giá bán theo quy tắc + markup, BE tính khi lưu; MANUAL = Sale nhập giá bán.
  const [autoPrice, setAutoPrice] = useState(item ? item.salePriceMode !== 'MANUAL' : true);
  // AUTO = FOC theo ô giá / quy tắc FOC; MANUAL = Sale nhập FOC và số lượng tính vốn.
  const [autoFoc, setAutoFoc] = useState(item ? item.focMode !== 'MANUAL' : true);
  const [price, setPrice] = useState(item?.unitPrice ?? 0);
  // Markup tính trên giá vốn SAU quy tắc (BE). Giá vốn gốc còn nguyên thì dùng giá vốn sau quy tắc đã lưu;
  // đổi giá gốc / nguồn giá thì chưa biết quy tắc mới → tạm tính trên giá gốc, BE tính lại khi lưu.
  const saleBase = item && cost === itemBase ? item.costUnitPrice : cost;
  const [markup, setMarkup] = useState(
    item?.markupPercent ??
      (item && item.costUnitPrice > 0
        ? (item.unitPrice / item.costUnitPrice - 1) * 100
        : (detail.markupPercent ?? 0)),
  );
  const [quantity, setQuantity] = useState(item?.quantity ?? detail.payingGuestCount + detail.focGuestCount);
  const [foc, setFoc] = useState(item?.supplierFocQuantity ?? 0);
  // Giữ dạng chuỗi để gõ số thập phân không mất dấu; khối đối chiếu đổi NCC đọc số đang nhập (E1-07).
  const [costQtyText, setCostQtyText] = useState(String(item?.costQuantity ?? quantity - foc));
  const [occurrenceText, setOccurrenceText] = useState(String(item?.occurrenceCount ?? 1));
  const [saleQtyText, setSaleQtyText] = useState(String(item?.saleQuantity ?? quantity));
  const [singleRoomsText, setSingleRoomsText] = useState(String(item?.singleRoomCount ?? 0));
  // API lưu thành tiền của dòng. Đổi về đơn giá để mở lại các báo giá đã lưu.
  const savedSingleRoomNights = (item?.singleRoomCount ?? 0) * (item?.occurrenceCount ?? 1);
  const [singleOverrideText, setSingleOverrideText] = useState(
    item?.singleSupplementOverride === null || item?.singleSupplementOverride === undefined
      ? ''
      : String(savedSingleRoomNights > 0 ? item.singleSupplementOverride / savedSingleRoomNights : 0),
  );
  const [validation, setValidation] = useState<Error | null>(null);
  const [repositoryPrice, setRepositoryPrice] = useState<QuotationPriceOption | null>(null);
  const [manualOverride, setManualOverride] = useState(false);
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState(item?.unit ?? 'PAX');
  const [dayNumber, setDayNumber] = useState(item?.dayNumber ?? initialDay ?? 1);
  const [category, setCategory] = useState(item?.serviceCategory ?? initialCategory ?? '');
  // UC-T03: bữa ăn của dịch vụ ăn uống / ăn sáng của khách sạn, chọn ngay trong báo giá.
  const [meals, setMeals] = useState<string[]>(item?.meals ?? []);
  // #175: lựa chọn tương đương (chỉ hiển thị trên bản gửi khách, giá theo dòng chính).
  const [alternatives, setAlternatives] = useState<string[]>(item?.alternatives ?? []);
  const isAccommodation = category === 'ACCOMMODATION';
  const occurrenceValue = isAccommodation
    ? String(item?.serviceCategory === 'ACCOMMODATION' ? (item.occurrenceCount ?? 1) : 1)
    : occurrenceText;
  const [changingSupplier, setChangingSupplier] = useState(false);
  const [supplierSelection, setSupplierSelection] = useState<SupplierSelection | null>(null);
  function resetSupplier() {
    setSupplierSelection(null);
    setRepositoryPrice(null);
    setManualOverride(false);
    setCost(itemBase);
    setPrice(item?.unitPrice ?? 0);
    setName(item?.name ?? '');
    setUnit(item?.unit ?? 'PAX');
    setValidation(null);
  }

  const awaitingPrice = !!item && !!detail.unpricedItemIds?.includes(item.id);
  // Đối chiếu trước khi lưu: đổi NCC, chọn ô giá khác ở "Nguồn giá", sửa tay giá vốn hoặc giá bán nhập tay.
  const showDiff =
    !!item &&
    (changingSupplier
      ? !!supplierSelection
      : (repositoryPrice !== null && repositoryPrice.id !== item.servicePriceId) ||
        cost !== itemBase ||
        (!autoPrice && price !== item.unitPrice));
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
          item={changingSupplier ? undefined : item}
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
        if (changingSupplier && !supplierSelection) {
          setValidation(new Error('Chọn đầy đủ NCC, dịch vụ và giá trước khi lưu.'));
          return;
        }
        const optionIds = data.getAll('optionIds').map(Number);
        if (!item && detail.options.length > 0 && optionIds.length === 0 && data.has('isApplied')) {
          setValidation(new Error('Chọn ít nhất một phương án cho dịch vụ đang áp dụng.'));
          return;
        }
        setValidation(null);
        const input: ApiQuotationItemInput = {
          ...(changingSupplier && supplierSelection ? { resource: supplierSelection.resource } : {}),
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
          focMode: autoFoc ? 'AUTO' : 'MANUAL',
          ...(autoPrice
            ? { salePriceMode: 'AUTO' as const }
            : { unitPrice: price, salePriceMode: 'MANUAL' as const }),
          isApplied: data.has('isApplied'),
          // Chỉ gửi khi đổi (mỗi lần gửi BE gắn lại dòng lịch trình) hoặc dòng mới có bữa.
          ...(() => {
            const next = normalizeMeals(category, meals);
            const before = normalizeMeals(item?.serviceCategory, item?.meals ?? []);
            const changed = next.join() !== before.join() || category !== (item?.serviceCategory ?? '');
            return (item ? changed : next.length > 0) ? { meals: next } : {};
          })(),
          alternatives,
          // Chỉ dòng khách sạn có phòng đơn; đổi sang loại khác thì về 0.
          singleRoomCount:
            category === 'ACCOMMODATION' ? Math.max(0, Math.trunc(Number(singleRoomsText) || 0)) : 0,
          singleSupplementOverride:
            category === 'ACCOMMODATION' && singleOverrideText.trim() !== ''
              ? Math.round(
                  (Number(singleOverrideText) *
                    Math.max(0, Math.trunc(Number(singleRoomsText) || 0)) *
                    Number(data.get('occurrenceCount')) +
                    Number.EPSILON) *
                    100,
                ) / 100
              : null,
          ...(manual && (!item || awaitingPrice || manualOverride || cost !== itemBase)
            ? {
                priceSource: 'ESTIMATE' as const,
                servicePriceId: null,
                sourceUnitPrice: cost,
                sourceCurrencyCode: detail.currencyCode,
                conversionRate: 1,
                baseCostUnitPrice: cost,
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
                baseCostUnitPrice: cost,
                dayNumber,
                serviceCategory: category,
              }
            : {}),
        };
        save(input, optionIds);
      }}
    >
      <FormSection title="Nguồn giá và đơn giá" columns={3}>
        <div className="col-span-full flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-ink-3">NCC hiện tại: {item?.supplierName ?? 'Chưa chọn'}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!category}
            onClick={() => {
              resetSupplier();
              setChangingSupplier(!changingSupplier);
            }}
          >
            {changingSupplier ? 'Giữ dịch vụ cũ' : 'Đổi NCC / dịch vụ'}
          </Button>
        </div>
        {changingSupplier && (
          <QuotationSupplierPicker
            key={`${category}-${dayNumber}`}
            detail={detail}
            category={category}
            dayNumber={dayNumber}
            choose={(selected) => {
              resetSupplier();
              setSupplierSelection(selected);
              if (!selected) return;
              setName(selected.name.slice(0, 200));
              setRepositoryPrice(selected.price);
              setManualOverride(!selected.price);
              if (selected.price) {
                const net =
                  selected.price.netPrice *
                  (selected.price.currencyCode === detail.currencyCode ? 1 : 1 / detail.exchangeRate);
                setUnit(selected.price.pricingUnit);
                setCost(net);
                setPrice(Number((net * (1 + markup / 100)).toFixed(6)));
              } else {
                setCost(0);
                setPrice(0);
                setUnit(
                  category === 'ACCOMMODATION'
                    ? 'Phòng'
                    : category === 'DINING'
                      ? 'Suất'
                      : category === 'ATTRACTION'
                        ? 'Vé'
                        : category === 'TRANSPORT'
                          ? 'Chuyến'
                          : 'Khách',
                );
              }
            }}
          />
        )}
        {!changingSupplier && item && (awaitingPrice || item.priceSource === 'REPOSITORY') && (
          <ApiPendingPricePicker
            key={`${category}-${dayNumber}`}
            detail={detail}
            item={{ ...item, dayNumber, serviceCategory: category }}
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
                setCost(itemBase);
                setPrice(item.unitPrice);
                setName(item.name);
                setUnit(item.unit);
              }
            }}
          />
        )}
        <FormField label={`Giá vốn gốc / đơn vị (${detail.currencyCode})`}>
          <input
            type="number"
            min="0"
            step="any"
            value={costText}
            readOnly={!manual}
            onChange={(e) => {
              const raw = e.target.value;
              setCostText(raw);
              const value = Number(raw) || 0;
              setPrice(Number((value * (1 + markup / 100)).toFixed(6)));
            }}
            required
          />
        </FormField>
        <FormField label="Giá bán theo quy tắc giá">
          <input
            type="checkbox"
            aria-label="Giá bán theo quy tắc giá"
            checked={autoPrice}
            onChange={(e) => setAutoPrice(e.target.checked)}
          />
        </FormField>
        {showDiff && item && (
          <SupplierChangeDiff
            item={item}
            newUnitCost={cost}
            currency={detail.currencyCode}
            basis={{
              costQuantity: Number(costQtyText) || 0,
              occurrenceCount: Number(occurrenceValue) || 0,
            }}
            awaitingPrice={awaitingPrice}
            autoFoc={autoFoc}
            sale={{ newUnitPrice: autoPrice ? null : price, saleQuantity: Number(saleQtyText) || 0 }}
          />
        )}
        {item && (
          <p className="col-span-full text-caption text-ink-3">
            {showDiff ? 'Dòng hiện tại — sau' : 'Sau'} quy tắc giá: giá vốn{' '}
            {item.costUnitPrice.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
            {' · '}giá bán {item.unitPrice.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
            {item.adjustmentCount ? ` · ${item.adjustmentCount} quy tắc khớp` : ''}
            {autoPrice ? '. Giá bán tính lại khi lưu.' : '. Giá bán giữ nguyên số nhập tay.'}
          </p>
        )}
        <FormField label="Markup dòng (%)">
          <input
            type="number"
            min="-100"
            step="any"
            value={Number(markup.toFixed(6))}
            disabled={cost === 0 || autoPrice}
            onChange={(e) => {
              const value = Number(e.target.value);
              setMarkup(value);
              setPrice(Number((saleBase * (1 + value / 100)).toFixed(6)));
            }}
          />
        </FormField>
        <FormField label={`Giá bán / đơn vị (${detail.currencyCode})`}>
          <input
            type="number"
            min="0"
            step="any"
            value={price}
            disabled={autoPrice}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPrice(value);
              if (saleBase > 0) setMarkup((value / saleBase - 1) * 100);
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
            onChange={(e) => {
              setDayNumber(Number(e.target.value));
              resetSupplier();
            }}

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
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              resetSupplier();
            }}
            required
          >
            <option value="" disabled>
              Chọn loại dịch vụ
            </option>
            <option value="ACCOMMODATION">Khách sạn</option>
            <option value="TRANSPORT">Xe</option>
            <option value="DINING">Nhà hàng</option>
            <option value="ATTRACTION">Cảnh điểm</option>
            {/* UC-D09: không thêm visa vào báo giá — visa xử lý ở bước đoàn khách. */}
          </select>
        </FormField>
        {allowedMeals(category).length > 0 && (
          <FormField label="Bữa ăn (in trên bản gửi khách)" wide>
            <MealPicker
              category={category}
              meals={normalizeMeals(category, meals)}
              disabled={pending}
              index={1}
              onChange={setMeals}
            />
          </FormField>
        )}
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
        <FormField label={isAccommodation ? 'Số đêm' : 'Số lần / số đêm'}>
          <input
            name="occurrenceCount"
            type="number"
            min="0.000001"
            step="any"
            value={occurrenceValue}
            readOnly={isAccommodation}
            onChange={(e) => setOccurrenceText(e.target.value)}
            required
          />
        </FormField>
        <FormField label="FOC theo ô giá / quy tắc">
          <input
            type="checkbox"
            aria-label="FOC theo ô giá hoặc quy tắc"
            checked={autoFoc}
            onChange={(e) => setAutoFoc(e.target.checked)}
          />
        </FormField>
        <FormField label="FOC nhà cung cấp">
          <input
            name="supplierFocQuantity"
            disabled={autoFoc}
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
            readOnly={autoFoc}
            type="number"
            min="0"
            max={quantity}
            step="any"
            value={costQtyText}
            onChange={(e) => setCostQtyText(e.target.value)}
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
            value={saleQtyText}
            onChange={(e) => setSaleQtyText(e.target.value)}
            required
          />
        </FormField>
        {category === 'ACCOMMODATION' && (
          <FormField label="Số phòng đơn">
            <input
              name="singleRoomCount"
              type="number"
              min="0"
              max="1000"
              step="1"
              aria-describedby="single-room-hint"
              value={singleRoomsText}
              onChange={(e) => setSingleRoomsText(e.target.value)}
            />
            <small id="single-room-hint">
              Khi để trống đơn giá nhập tay, hệ thống dùng mức tự tính từ ô giá
              {item && (item.singleSupplementPrice ?? 0) > 0
                ? ` (hiện ${(item.singleSupplementPrice ?? 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${detail.currencyCode}/phòng/đêm)`
                : ''}
              . Tính lại khi lưu.
            </small>
          </FormField>
        )}
        {category === 'ACCOMMODATION' && (
          <FormField label={`Phụ thu phòng đơn nhập tay (${detail.currencyCode}/phòng/đêm)`}>
            <input
              name="singleSupplementOverride"
              type="number"
              min="0"
              step="any"
              placeholder="Để trống = tự tính"
              aria-describedby="single-override-hint"
              value={singleOverrideText}
              onChange={(e) => setSingleOverrideText(e.target.value)}
            />
            <small id="single-override-hint">
              Đơn giá nhập tay × số phòng đơn × số đêm. Thành tiền được cộng vào tổng báo giá. Markup cho đơn
              giá nhập tay là 0%.
            </small>
          </FormField>
        )}
      </FormSection>
      <FormSection title="Lựa chọn tương đương">
        <AlternativesField
          detail={detail}
          dayNumber={dayNumber}
          category={category}
          supplierId={item?.supplierId}
          cost={cost}
          value={alternatives}
          onChange={setAlternatives}
        />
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
