import { useSetVisaService, useVisaServices } from '../../hooks/use-quotation-guests';
import type { Guest } from '../../services/quotation-guests.api';
import { visaServiceLabel } from '../../utils/visa-service-label';

/** UC-D03: nhân viên visa chọn dịch vụ visa của NCC có sẵn, đúng loại khách chọn (lọc theo quốc tịch). */
export function VisaServiceCell({ quoteId, guest, editable }: { quoteId: string; guest: Guest; editable: boolean }) {
  const services = useVisaServices(quoteId, editable ? guest.visaTypeId : null, guest.nationalityCountryId);
  const set = useSetVisaService(quoteId);

  if (!guest.visaTypeId) return <span className="text-ink-3">Không làm visa qua BBK</span>;
  if (!editable)
    return guest.visaServiceName ? (
      <span>
        {guest.visaServiceName}
        <span className="block text-caption text-ink-3">{guest.visaSupplierName}</span>
      </span>
    ) : (
      <span className="text-gold-ink">Chờ nhân viên visa</span>
    );

  return (
    <select
      aria-label={`Dịch vụ visa cho ${guest.fullName}`}
      className="h-8 w-full min-w-56 rounded-md border border-input bg-transparent px-2 text-caption"
      value={guest.visaServiceId ?? ''}
      disabled={set.isPending || services.isPending}
      onChange={(e) =>
        set.mutate({ guestId: guest.id, visaServiceId: e.target.value ? Number(e.target.value) : null })
      }
    >
      <option value="">{services.isPending ? 'Đang tải…' : '— Chọn dịch vụ visa —'}</option>
      {services.data?.map((s) => (
        <option key={s.id} value={s.id}>
          {visaServiceLabel(s)}
        </option>
      ))}
    </select>
  );
}
