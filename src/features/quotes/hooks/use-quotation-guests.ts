import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import { guestsApi, type GuestInput } from '../services/quotation-guests.api';

const keys = {
  list: (id: string) => ['quotation-guests', id] as const,
  visaTypes: ['guest-visa-types'] as const,
  visaServices: (id: string, visaTypeId: number, countryId?: number | null) =>
    ['quotation-visa-services', id, visaTypeId, countryId ?? null] as const,
  visaWork: ['visa-work'] as const,
};

/** Đổi đoàn/visa làm đổi điều kiện chuyển bước (UC-D01) và hàng việc visa. */
const after = (id: string) => [keys.list(id), keys.visaWork, ['quotes']];

export const useQuotationGuests = (id: string) =>
  useQuery({ queryKey: keys.list(id), queryFn: () => guestsApi.list(id) });

export const useGuestVisaTypes = () =>
  useQuery({ queryKey: keys.visaTypes, queryFn: guestsApi.visaTypes, staleTime: 60_000 });

export const useVisaServices = (id: string, visaTypeId: number | null, countryId?: number | null) =>
  useQuery({
    queryKey: keys.visaServices(id, visaTypeId ?? 0, countryId),
    queryFn: () => guestsApi.visaServices(id, visaTypeId!, countryId),
    enabled: !!visaTypeId,
    staleTime: 30_000,
  });

export const useVisaWork = (enabled = true) =>
  useQuery({ queryKey: keys.visaWork, queryFn: guestsApi.visaWork, enabled });

export const useAddGuests = (id: string) =>
  useServiceMutation((guests: GuestInput[]) => guestsApi.add(id, guests), {
    invalidate: after(id),
    successMessage: (r) => `Đã thêm ${r.added} khách`,
  });

export const useUpdateGuest = (id: string) =>
  useServiceMutation(({ guestId, guest }: { guestId: number; guest: GuestInput }) => guestsApi.update(id, guestId, guest), {
    invalidate: after(id),
    successMessage: 'Đã lưu khách',
  });

export const useRemoveGuest = (id: string) =>
  useServiceMutation((guestId: number) => guestsApi.remove(id, guestId), {
    invalidate: after(id),
    successMessage: 'Đã xoá khách',
  });

export const useSetVisaService = (id: string) =>
  useServiceMutation(
    ({ guestId, visaServiceId }: { guestId: number; visaServiceId: number | null }) =>
      guestsApi.setVisaService(id, guestId, visaServiceId),
    { invalidate: after(id), successMessage: 'Đã cập nhật visa' },
  );

export const useApplyVisaService = (id: string) =>
  useServiceMutation(
    ({ visaTypeId, visaServiceId }: { visaTypeId: number; visaServiceId: number }) =>
      guestsApi.applyVisaService(id, visaTypeId, visaServiceId),
    { invalidate: after(id), successMessage: (r) => `Đã áp dịch vụ visa cho ${r.updated} khách` },
  );
