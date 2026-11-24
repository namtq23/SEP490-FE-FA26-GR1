import type { VisaServiceOption } from '../services/quotation-guests.api';

/** Nhãn dịch vụ visa trong ô chọn: tên · NCC · giá NET · số ngày xử lý · cảnh báo không kịp ngày đi. */
export const visaServiceLabel = (s: VisaServiceOption) =>
  `${s.name} · ${s.supplierName}${s.netPrice !== null ? ` · ${s.netPrice} ${s.currencyCode ?? ''}` : ''}${
    s.processingDays !== null ? ` · ${s.processingDays} ngày` : ''
  }${s.late ? ' · không kịp ngày đi' : ''}`;
