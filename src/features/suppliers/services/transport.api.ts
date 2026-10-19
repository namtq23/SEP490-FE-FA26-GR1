import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import type { VehicleRoute } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';

/** `VehicleRoute` của BE (`/suppliers/:id/vehicle-routes`, `/vehicle-routes/:id`). */
export interface ApiVehicleRoute {
  id: number;
  supplierId: number;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number | null;
  standardHours: number | null;
}

/**
 * Tuyến BE → mục dịch vụ FE. BE chưa có mã, tên EN/中文, ngưng dùng, thứ tự (BE-TRN-08 sau gói schema
 * đợt 2): mã hiển thị tạm `TR-<id>`. Số chỗ không thuộc tuyến ở BE → giữ giá trị trung tính, không hiện.
 */
export function toRouteItem(r: ApiVehicleRoute, sortOrder = 0): VehicleRoute {
  return {
    id: String(r.id),
    supplierId: String(r.supplierId),
    type: 'vehicle',
    code: `TR-${r.id}`,
    name: r.name,
    active: true,
    sortOrder,
    standardKm: r.distanceKm ?? 0,
    standardHours: r.standardHours ?? 0,
    seats: 29,
    origin: r.origin,
    destination: r.destination,
  };
}

/** Body tạo/sửa tuyến: chỉ các cột BE có. */
export const toRouteBody = (item: Omit<VehicleRoute, 'id'>) => ({
  name: item.name,
  origin: item.origin ?? '',
  destination: item.destination ?? '',
  distanceKm: item.standardKm,
  standardHours: item.standardHours,
});

/** Hồ sơ NCC vận chuyển: danh sách tuyến làm tab Dịch vụ. */
export async function withRoutes(profile: SupplierProfile): Promise<SupplierProfile> {
  const routes = await httpClient.get<ApiVehicleRoute[]>(`/suppliers/${profile.supplier.id}/vehicle-routes`);
  return {
    ...profile,
    serviceCount: routes.length,
    items: routes.map((r, i) => toRouteItem(r, i + 1)),
  };
}

/** Chi tiết tuyến (sheet sửa luôn gọi theo id). */
export async function getRoute(id: Id): Promise<VehicleRoute> {
  return toRouteItem(await httpClient.get<ApiVehicleRoute>(`/vehicle-routes/${id}`));
}

export async function saveRoute(input: Omit<VehicleRoute, 'id'>, id?: Id): Promise<VehicleRoute> {
  const row = id
    ? await httpClient.patch<ApiVehicleRoute>(`/vehicle-routes/${id}`, toRouteBody(input))
    : await httpClient.post<ApiVehicleRoute>(
        `/suppliers/${input.supplierId}/vehicle-routes`,
        toRouteBody(input),
      );
  return toRouteItem(row, input.sortOrder);
}
