import { httpClient } from '@/lib/http-client';
import type { ServiceCategory } from './tours.types';
export interface SupplierChoice {
  status?: 'ACTIVE' | 'INACTIVE';
  id: number;
  code: string;
  name: string;
  serviceCategory: ServiceCategory;
  address: string | null;
  countryCode: string | null;
  chineseName: string | null;
  /** Tỉnh/thành NCC đã khai trong DB (0018); trống thì lọc theo địa chỉ chữ. */
  administrativeAreaId: number | null;
  administrativeAreaName: string | null;
}
export interface SupplierResources {
  supplier: Pick<SupplierChoice, 'id' | 'name' | 'serviceCategory'>;
  resources: {
    id: number;
    name: string;
    /** Chỉ NCC nhà hàng: thông tin suất ăn như tab Dịch vụ của NCC. */
    menu?: { mealType: string | null; minimumGuests: number | null; content: string | null };
  }[];
  vehicleTypes: { id: number; name: string; seatCapacity: number }[];
}
function supplierPage(category: string, page = 1) {
  return httpClient.get<{ data: SupplierChoice[]; meta: { totalPages: number } }>('/suppliers', {
    serviceCategory: category || undefined,
    page,
    pageSize: 100,
  });
}

export const tourResourcesService = {
  async suppliers(category: string) {
    const first = await supplierPage(category);
    const remaining = await Promise.all(
      Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, page) =>
        supplierPage(category, page + 2),
      ),
    );
    // UC-D09: NCC visa không ghép vào tour / báo giá.
    return first.data
      .concat(remaining.flatMap((result) => result.data))
      .filter((s) => s.serviceCategory !== 'VISA');
  },
  resources: (supplierId: number) => httpClient.get<SupplierResources>('/tours/resources', { supplierId }),
};
