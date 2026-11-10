import { httpClient } from '@/lib/http-client';
import type { ServiceCategory } from './tours.types';
export interface SupplierChoice {
  id: number;
  code: string;
  name: string;
  serviceCategory: ServiceCategory;
}
export interface SupplierResources {
  supplier: Omit<SupplierChoice, 'code'>;
  resources: { id: number; name: string }[];
  vehicleTypes: { id: number; name: string; seatCapacity: number }[];
}
export const tourResourcesService = {
  suppliers: (search: string, category: string) =>
    httpClient.get<{ data: SupplierChoice[]; meta: { total: number } }>('/suppliers', {
      search: search || undefined,
      serviceCategory: category || undefined,
      pageSize: 100,
    }),
  resources: (supplierId: number) => httpClient.get<SupplierResources>('/tours/resources', { supplierId }),
};
