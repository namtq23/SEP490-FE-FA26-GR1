import type { ServiceType } from '@/types/common';

/** Tên khối / nút / đơn vị đếm của tab Dịch vụ theo loại NCC. */
export const SERVICE_SECTION: Record<
  ServiceType,
  { title: string; add: string; noun: string; empty: string }
> = {
  hotel: { title: 'Hạng phòng', add: 'Thêm hạng phòng', noun: 'hạng phòng', empty: 'Chưa có hạng phòng' },
  vehicle: { title: 'Tuyến xe', add: 'Thêm tuyến', noun: 'tuyến', empty: 'Chưa có tuyến xe' },
  restaurant: { title: 'Suất ăn', add: 'Thêm suất ăn', noun: 'suất ăn', empty: 'Chưa có suất ăn' },
  attraction: { title: 'Vé tham quan', add: 'Thêm vé', noun: 'loại vé', empty: 'Chưa có vé tham quan' },
  visa: { title: 'Dịch vụ visa', add: 'Thêm dịch vụ visa', noun: 'dịch vụ', empty: 'Chưa có dịch vụ visa' },
};
