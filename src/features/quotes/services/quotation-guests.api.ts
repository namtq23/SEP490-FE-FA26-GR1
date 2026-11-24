import { httpClient } from '@/lib/http-client';

/** UC-D02 thông tin đoàn + UC-D03 visa theo đoàn (BE: /quotations/:id/guests, /visa-services, /visa-work). */

export const SPECIAL_REQUESTS = ['VEGETARIAN', 'ALLERGY', 'MEDICAL', 'WHEELCHAIR', 'SINGLE_ROOM', 'OTHER'] as const;
export type SpecialRequest = (typeof SPECIAL_REQUESTS)[number];

export const SPECIAL_REQUEST_LABEL: Record<SpecialRequest, string> = {
  VEGETARIAN: 'Ăn chay',
  ALLERGY: 'Dị ứng',
  MEDICAL: 'Y tế',
  WHEELCHAIR: 'Xe lăn',
  SINGLE_ROOM: 'Phòng đơn',
  OTHER: 'Khác',
};

export type Gender = 'M' | 'F' | 'X';
export const GENDER_LABEL: Record<Gender, string> = { M: 'Nam', F: 'Nữ', X: 'Khác' };

export interface GuestInput {
  fullName: string;
  gender: Gender | null;
  dateOfBirth: string | null;
  nationalityCountryId: number | null;
  passportNumber: string | null;
  passportIssuedOn: string | null;
  passportExpiresOn: string | null;
  /** Loại visa khách chọn; null = không làm visa qua BBK. */
  visaTypeId: number | null;
  specialRequests: SpecialRequest[];
  specialNote: string | null;
}

export interface Guest extends GuestInput {
  id: number;
  nationalityName: string | null;
  /** true: người xem không phụ trách, số hộ chiếu đã bị che. */
  passportMasked: boolean;
  passportWarning: string | null;
  visaTypeName: string | null;
  visaServiceId: number | null;
  visaServiceName: string | null;
  visaSupplierName: string | null;
}

export interface GuestList {
  /** Đầu báo giá (nhân viên visa không có quyền xem báo giá vẫn biết đoàn nào). */
  quotation: {
    id: number;
    quotationNumber: string;
    versionNumber: number;
    status: string;
    fulfilmentStage: string | null;
    startDate: string;
    endDate: string;
    tourName: string | null;
    partnerName: string | null;
  };
  guests: Guest[];
  summary: {
    count: number;
    expected: number;
    specialRequests: Partial<Record<SpecialRequest, number>>;
    visaGuests: number;
    visaPending: number;
    byVisaType: { visaTypeId: number; name: string; count: number }[];
  };
  canEditRoster: boolean;
  canEditVisa: boolean;
}

export interface VisaTypeOption {
  id: number;
  code: string;
  name: string;
}

export interface VisaServiceOption {
  id: number;
  name: string;
  supplierId: number;
  supplierName: string;
  countryName: string | null;
  processingDays: number | null;
  netPrice: number | null;
  currencyCode: string | null;
  /** Số ngày xử lý vượt số ngày còn lại tới ngày đi. */
  late: boolean;
}

export interface VisaWorkItem {
  id: number;
  quotationNumber: string;
  versionNumber: number;
  startDate: string;
  tourName: string | null;
  partnerName: string | null;
  visaGuests: number;
  visaPending: number;
}

export const guestsApi = {
  list: (quotationId: string | number) => httpClient.get<GuestList>(`/quotations/${quotationId}/guests`),
  add: (quotationId: string | number, guests: GuestInput[]) =>
    httpClient.post<{ added: number }>(`/quotations/${quotationId}/guests`, { guests }),
  update: (quotationId: string | number, guestId: number, guest: GuestInput) =>
    httpClient.put<void>(`/quotations/${quotationId}/guests/${guestId}`, guest),
  remove: (quotationId: string | number, guestId: number) =>
    httpClient.delete<void>(`/quotations/${quotationId}/guests/${guestId}`),
  visaTypes: () => httpClient.get<VisaTypeOption[]>('/guest-visa-types'),
  visaServices: (quotationId: string | number, visaTypeId: number, countryId?: number | null) =>
    httpClient.get<VisaServiceOption[]>(`/quotations/${quotationId}/visa-services`, {
      visaTypeId,
      ...(countryId ? { countryId } : {}),
    }),
  setVisaService: (quotationId: string | number, guestId: number, visaServiceId: number | null) =>
    httpClient.put<void>(`/quotations/${quotationId}/guests/${guestId}/visa-service`, { visaServiceId }),
  applyVisaService: (quotationId: string | number, visaTypeId: number, visaServiceId: number) =>
    httpClient.post<{ updated: number }>(`/quotations/${quotationId}/visa-services/apply`, {
      visaTypeId,
      visaServiceId,
    }),
  visaWork: () => httpClient.get<VisaWorkItem[]>('/visa-work'),
};
