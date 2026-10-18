import { HttpError } from '@/lib/http-client';
import type { Id, ServiceType } from '@/types/common';
import { getTicket, saveTicket, withTickets } from './attractions.api';
import { getMenu, saveMenu, withMenus } from './dining.api';
import { getRoomType, saveRoomType, withHotel } from './hotel.api';
import type { ServiceItem, ServiceItemInput } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';
import { getRoute, saveRoute, withRoutes } from './transport.api';
import { getVisaService, saveVisaService, withVisaServices } from './visa.api';

/** Mục dịch vụ theo loại NCC ↔ API của từng module BE (lưu trú, vận chuyển, ăn uống, …). */
interface ServiceItemsApi {
  /** Gắn danh sách mục dịch vụ vào hồ sơ NCC (tab Dịch vụ). */
  withItems(profile: SupplierProfile): Promise<SupplierProfile>;
  get(id: Id): Promise<ServiceItem>;
  save(input: ServiceItemInput, id?: Id): Promise<ServiceItem>;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- mỗi loại nhận đúng nhánh union của input */
const BY_TYPE: Partial<Record<ServiceType, ServiceItemsApi>> = {
  hotel: { withItems: withHotel, get: getRoomType, save: saveRoomType as any },
  vehicle: { withItems: withRoutes, get: getRoute, save: saveRoute as any },
  restaurant: { withItems: withMenus, get: getMenu, save: saveMenu as any },
  attraction: { withItems: withTickets, get: getTicket, save: saveTicket as any },
  visa: { withItems: withVisaServices, get: getVisaService, save: saveVisaService as any },
};
/* eslint-enable @typescript-eslint/no-explicit-any */

const notYet = () =>
  Promise.reject<never>(
    new HttpError(501, 'Dịch vụ của NCC này chưa nối API thật — đang làm ở bước tiếp theo'),
  );

export const serviceItemsFor = (type: ServiceType) => BY_TYPE[type];

export const withServiceItems = (profile: SupplierProfile) =>
  BY_TYPE[profile.supplier.type]?.withItems(profile) ?? Promise.resolve(profile);

export const getServiceItem = (id: Id, type: ServiceType) => BY_TYPE[type]?.get(id) ?? notYet();

export const saveServiceItem = (input: ServiceItemInput, id?: Id) =>
  BY_TYPE[input.type]?.save(input, id) ?? notYet();
