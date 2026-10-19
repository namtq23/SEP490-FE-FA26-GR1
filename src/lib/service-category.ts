import type { ServiceType } from '@/types/common';

/** Loại dịch vụ của BE (`supplier.service_category`). */
export type ServiceCategory = 'ACCOMMODATION' | 'TRANSPORT' | 'DINING' | 'ATTRACTION' | 'VISA';

const TO_SERVICE_TYPE: Record<ServiceCategory, ServiceType> = {
  ACCOMMODATION: 'hotel',
  TRANSPORT: 'vehicle',
  DINING: 'restaurant',
  ATTRACTION: 'attraction',
  VISA: 'visa',
};

const TO_CATEGORY = Object.fromEntries(
  Object.entries(TO_SERVICE_TYPE).map(([category, type]) => [type, category]),
) as Record<ServiceType, ServiceCategory>;

/** BE `serviceCategory` → FE `ServiceType`. */
export const toServiceType = (category: ServiceCategory): ServiceType => TO_SERVICE_TYPE[category];

/** FE `ServiceType` → BE `serviceCategory` (query/body gửi API). */
export const toServiceCategory = (type: ServiceType): ServiceCategory => TO_CATEGORY[type];
