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
  return (
    <WorkspaceForm
      title="Sửa thông tin đoàn"
      description="Markup chung dùng làm mặc định cho dịch vụ mới. Giá bán các dòng hiện có giữ nguyên."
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
          singleRoomSupplement:
            data.get('singleRoomSupplement') === '' ? null : Number(data.get('singleRoomSupplement')),
          validUntil: String(data.get('validUntil')),
          isNoShopping: data.has('isNoShopping'),
        });
      }}
    >
      {!!d.sourceTourId && (
        <p>Đổi ngày đi cần kiểm tra lại hiệu lực giá của từng dịch vụ. Giá đã lưu không tự cập nhật.</p>
      )}
      <FormField label="Ngày khởi hành">
        <input name="startDate" type="date" defaultValue={d.startDate} required />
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
          required
        />
      </FormField>
      <FormField label="Khách FOC đoàn">
        <input name="focGuestCount" type="number" min="0" step="1" defaultValue={d.focGuestCount} required />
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
          required
        />
      </FormField>
      <FormField label={`Phụ thu phòng đơn (${d.currencyCode})`}>
        <input
          name="singleRoomSupplement"
          type="number"
          min="0"
          step="any"
          defaultValue={d.singleRoomSupplement ?? ''}
        />
      </FormField>
      <FormField label="Hiệu lực đến">
        <input name="validUntil" type="date" defaultValue={d.validUntil} required />
      </FormField>
      <FormField label="No-shopping">
        <input name="isNoShopping" type="checkbox" defaultChecked={d.isNoShopping} />
      </FormField>
    </WorkspaceForm>
  );
}
