import { useMemo, useState } from 'react';
import { usePricingPreview } from '../../hooks/use-quotation-pricing';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { ApiQuotationHeaderPatch } from '../../services/quotation-workspace.api';
import { FormField, WorkspaceForm } from './WorkspaceForm';

export function ApiHeaderForm({
  detail: d,
  pending,
  error,
  close,
  save,
}: {
  detail: BackendQuotationDetail;
  pending: boolean;
  error?: Error | null;
  close: () => void;
  save: (input: ApiQuotationHeaderPatch) => void;
}) {
  // Các trường làm đổi kết quả quy tắc giá: tính thử trên BE (không ghi) trước khi lưu.
  const [startDate, setStartDate] = useState(d.startDate);
  const [pax, setPax] = useState(d.payingGuestCount);
  const [foc, setFoc] = useState(d.focGuestCount);
  const [markup, setMarkup] = useState(d.markupPercent ?? 0);
  const previewInput = useMemo(() => {
    const input = {
      ...(startDate && startDate !== d.startDate && { startDate }),
      ...(pax > 0 && pax !== d.payingGuestCount && { payingGuestCount: pax }),
      ...(foc >= 0 && foc !== d.focGuestCount && { focGuestCount: foc }),
      ...(markup >= 0 && markup !== (d.markupPercent ?? 0) && { markupPercent: markup }),
    };
    return Object.keys(input).length ? input : null;
  }, [startDate, pax, foc, markup, d]);
  const preview = usePricingPreview(String(d.id), previewInput);
  // E1-06: phụ thu phòng đơn nhập theo từng dòng lưu trú (Sửa dịch vụ), không còn ở thông tin đoàn.
  const money = (n: number) =>
    n.toLocaleString('vi-VN', { maximumFractionDigits: d.currencyCode === 'VND' ? 0 : 2 });
  const pct = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  return (
    <WorkspaceForm
      title="Sửa thông tin đoàn"
      description="Đổi ngày đi, số khách hoặc markup thì máy chủ áp lại quy tắc giá cho các dòng giá bán tự động. Dòng giá bán nhập tay giữ nguyên."
      pending={pending}
      error={error}
      close={close}
      submit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        if (String(data.get('endDate')) < String(data.get('startDate'))) {
          const field = form.elements.namedItem('endDate') as HTMLInputElement;
          field.setCustomValidity('Ngày kết thúc phải từ ngày khởi hành trở đi.');
          field.reportValidity();
          field.setCustomValidity('');
          return;
        }
        save({
          startDate: String(data.get('startDate')),
          endDate: String(data.get('endDate')),
          payingGuestCount: Number(data.get('payingGuestCount')),
          focGuestCount: Number(data.get('focGuestCount')),
          exchangeRate: Number(data.get('exchangeRate')),
          markupPercent: Number(data.get('markupPercent')),
          // Giữ nguyên số cũ (BE không còn dùng cho báo giá đang soạn; bản đã gửi giữ số đã chốt).
          singleRoomSupplement: d.singleRoomSupplement,
          validUntil: String(data.get('validUntil')),
          isNoShopping: data.has('isNoShopping'),
          supplierFocToCustomer: data.has('supplierFocToCustomer'),
        });
      }}
    >
      {!!d.sourceTourId && (
        <p>
          Đổi ngày đi cần kiểm tra lại hiệu lực giá NET của từng dịch vụ. Giá NET đã lưu không tự cập nhật.
        </p>
      )}
      <FormField label="Ngày khởi hành">
        <input
          name="startDate"
          type="date"
          defaultValue={d.startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
        />
      </FormField>
      <FormField label="Ngày kết thúc">
        <input name="endDate" type="date" defaultValue={d.endDate} required />
      </FormField>
      <FormField label="Khách trả tiền">
        <input
          name="payingGuestCount"
          type="number"
          min="1"
          step="1"
          defaultValue={d.payingGuestCount}
          onChange={(e) => setPax(Number(e.target.value))}
          required
        />
      </FormField>
      <FormField label="Khách FOC đoàn">
        <input
          name="focGuestCount"
          type="number"
          min="0"
          step="1"
          defaultValue={d.focGuestCount}
          onChange={(e) => setFoc(Number(e.target.value))}
          required
        />
      </FormField>
      <FormField label={`Tỷ giá (${d.exchangeRateBaseCurrency} / ${d.currencyCode})`}>
        <input
          name="exchangeRate"
          type="number"
          min="0.000001"
          step="any"
          defaultValue={d.exchangeRate}
          required
        />
      </FormField>
      <FormField label="Markup mặc định (%)">
        <input
          name="markupPercent"
          type="number"
          min="0"
          step="any"
          defaultValue={d.markupPercent ?? 0}
          onChange={(e) => setMarkup(Number(e.target.value))}
          required
        />
      </FormField>
      {previewInput && (
        <p className="col-span-full rounded-sm bg-sheet-2 px-3 py-2 text-caption" aria-live="polite">
          {preview.isError
            ? 'Chưa tính thử được với giá trị này.'
            : preview.data
              ? `Tính thử: giá/khách ${money(preview.data.compare.pricePerPerson.from)} → ${money(preview.data.compare.pricePerPerson.to)} ${d.currencyCode} · lãi gộp ${pct(preview.data.compare.marginPct.from)}% → ${pct(preview.data.compare.marginPct.to)}%`
              : 'Đang tính thử theo quy tắc giá…'}
        </p>
      )}
      <FormField label="Hiệu lực đến">
        <input name="validUntil" type="date" defaultValue={d.validUntil} required />
      </FormField>
      <FormField label="No-shopping">
        <input name="isNoShopping" type="checkbox" defaultChecked={d.isNoShopping} />
      </FormField>
      <FormField label="FOC NCC giảm giá bán" wide>
        <input
          name="supplierFocToCustomer"
          type="checkbox"
          aria-describedby="supplier-foc-hint"
          defaultChecked={d.supplierFocToCustomer ?? false}
        />
        <small id="supplier-foc-hint">
          Không tích: suất NCC tặng (vd 15 trả tặng 1) chỉ giảm vốn, BBK giữ làm lãi. Tích: trừ cả vào số
          lượng tính bán của mọi dòng dịch vụ, giá/khách giảm theo. Khác FOC đoàn (BBK tặng khách).
        </small>
      </FormField>
    </WorkspaceForm>
  );
}
