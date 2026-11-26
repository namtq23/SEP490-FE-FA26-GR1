import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import type { MealType, MenuItems, RestaurantMeal } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';

/** `Restaurant` / `MenuPackage` của BE (`/suppliers/:id/restaurants`, `/restaurants/:id`, `/menu-packages/:id`). */
export interface ApiRestaurant {
  id: number;
  supplierId: number;
  name: string;
  address: string | null;
  cuisineType: string | null;
}

export interface ApiMenuPackage {
  id: number;
  restaurantId: number;
  name: string;
  mealType: Uppercase<MealType> | null;
  menuContent: string | null;
  minimumGuests: number | null;
  /** Danh sách món, JSON một cột ở BE; sai hình thì BE trả null. */
  menuItems: MenuItems | null;
}

/**
 * FE coi NCC ăn uống = 1 nhà hàng; BE/DB cho NCC có N nhà hàng → dùng nhà hàng đầu tiên, chưa có thì tạo
 * theo tên/địa chỉ NCC (giống khách sạn). Mỗi mục dịch vụ = 1 gói menu. Tiêu chuẩn suất US$, ăn kiêng,
 * mã, tên EN/中文 chưa có cột ở BE/DB.
 */
export function toMealItem(m: ApiMenuPackage, supplierId: Id, cuisine = '', sortOrder = 0): RestaurantMeal {
  return {
    id: String(m.id),
    supplierId,
    type: 'restaurant',
    code: `MENU-${m.id}`,
    name: m.name,
    active: (m as { isActive?: boolean }).isActive ?? true,
    sortOrder,
    mealType: (m.mealType?.toLowerCase() as MealType | undefined) ?? 'set',
    standardUsd: 0,
    cuisine,
    dietarySupport: [],
    minimumGuests: m.minimumGuests ?? undefined,
    menuContent: m.menuContent ?? undefined,
    menuItems: m.menuItems ?? null,
  };
}

export const toMenuBody = (item: Omit<RestaurantMeal, 'id'>) => ({
  name: item.name,
  mealType: item.mealType.toUpperCase() as Uppercase<MealType>,
  menuContent: item.menuContent ?? null,
  minimumGuests: item.minimumGuests ?? null,
  menuItems: item.menuItems ?? null,
});

const firstRestaurant = async (supplierId: Id) =>
  (await httpClient.get<ApiRestaurant[]>(`/suppliers/${supplierId}/restaurants`))[0];

/** Hồ sơ NCC ăn uống: gói menu của nhà hàng đầu tiên làm tab Dịch vụ. */
export async function withMenus(profile: SupplierProfile): Promise<SupplierProfile> {
  const restaurant = await firstRestaurant(profile.supplier.id);
  if (!restaurant) return profile;
  const menus = await httpClient.get<ApiMenuPackage[]>(`/restaurants/${restaurant.id}/menu-packages`);
  return {
    ...profile,
    serviceCount: menus.length,
    // Địa chỉ nhà hàng hiện ở thẻ Thông tin của NCC: suất ăn phục vụ tại đây, không phải tại địa chỉ
    // pháp lý trên hợp đồng, nên điều hành cần thấy cả hai.
    restaurant: {
      name: restaurant.name,
      address: restaurant.address,
      cuisineType: restaurant.cuisineType,
    },
    items: menus.map((m, i) => toMealItem(m, profile.supplier.id, restaurant.cuisineType ?? '', i + 1)),
  };
}

/** Chi tiết gói menu (sheet sửa luôn gọi theo id). */
export async function getMenu(id: Id): Promise<RestaurantMeal> {
  const m = await httpClient.get<ApiMenuPackage & { supplier: { id: number } }>(`/menu-packages/${id}`);
  return toMealItem(m, String(m.supplier.id));
}

export async function saveMenu(input: Omit<RestaurantMeal, 'id'>, id?: Id): Promise<RestaurantMeal> {
  if (id) {
    const m = await httpClient.patch<ApiMenuPackage>(`/menu-packages/${id}`, toMenuBody(input));
    return toMealItem(m, input.supplierId, input.cuisine, input.sortOrder);
  }
  let restaurant = await firstRestaurant(input.supplierId);
  if (!restaurant) {
    const supplier = await httpClient.get<{ name: string; address: string | null }>(
      `/suppliers/${input.supplierId}`,
    );
    restaurant = await httpClient.post<ApiRestaurant>(`/suppliers/${input.supplierId}/restaurants`, {
      name: supplier.name,
      address: supplier.address,
    });
  }
  const m = await httpClient.post<ApiMenuPackage>(
    `/restaurants/${restaurant.id}/menu-packages`,
    toMenuBody(input),
  );
  return toMealItem(m, input.supplierId, input.cuisine, input.sortOrder);
}
