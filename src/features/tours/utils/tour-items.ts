import type { ServiceCategory, TourItem, TourItemInput } from '../services/tours.types';

export interface UnitOption {
  value: string;
  label: string;
}

/**
 * Đơn vị hợp lệ theo loại dịch vụ. Mã khớp với mã TourResourcePicker gán khi chọn từ NCC
 * (ROOM / TRIP / PAX); phần tử đầu là mặc định khi đổi loại.
 */
export const UNIT_OPTIONS: Record<ServiceCategory, UnitOption[]> = {
  ACCOMMODATION: [{ value: 'ROOM', label: 'phòng/đêm' }],
  DINING: [
    { value: 'PAX', label: 'khách (suất ăn)' },
    { value: 'TABLE', label: 'bàn' },
  ],
  ATTRACTION: [{ value: 'PAX', label: 'khách (vé)' }],
  TRANSPORT: [
    { value: 'TRIP', label: 'chuyến' },
    { value: 'VEHICLE_DAY', label: 'xe/ngày' },
  ],
  VISA: [{ value: 'PAX', label: 'khách' }],
};

const ALL_LABELS: Record<string, string> = {
  ROOM: 'phòng/đêm',
  PAX: 'khách',
  TABLE: 'bàn',
  TRIP: 'chuyến',
  VEHICLE_DAY: 'xe/ngày',
  PERSON: 'khách',
  PACKAGE: 'gói',
};

/** Nhãn hiển thị cho mã đơn vị; dữ liệu cũ gõ tay thì giữ nguyên chữ. */
export function unitLabel(unit: string | null | undefined): string {
  if (!unit) return '';
  return ALL_LABELS[unit] ?? unit;
}

export function defaultUnit(category: ServiceCategory | null): string | null {
  return category ? UNIT_OPTIONS[category][0]!.value : null;
}

export function isUnitAllowed(category: ServiceCategory | null, unit: string | null): boolean {
  return !!category && !!unit && UNIT_OPTIONS[category].some((o) => o.value === unit);
}

/** Đổi loại dịch vụ: đơn vị không còn hợp lệ thì về đơn vị mặc định của loại mới. */
export function changeCategory(item: TourItemInput, category: ServiceCategory): TourItemInput {
  return {
    ...item,
    serviceCategory: category,
    unit: isUnitAllowed(category, item.unit) ? item.unit : defaultUnit(category),
  };
}

export type ItemField = 'serviceCategory' | 'description' | 'unit';
export type ItemErrors = Partial<Record<ItemField, string>>;

/** Kiểm tra một dòng dịch vụ trước khi lưu (khớp giới hạn của BE: mô tả ≤ 4000, đơn vị ≤ 50); không có số lượng. */
export function validateTourItem(item: TourItemInput): ItemErrors {
  const errors: ItemErrors = {};
  if (!item.serviceCategory) errors.serviceCategory = 'Chọn loại dịch vụ.';
  const description = item.description.trim();
  if (!description) errors.description = 'Nhập tên địa điểm / dịch vụ.';
  else if (description.length > 4000) errors.description = 'Tối đa 4000 ký tự.';
  // Tour mẫu không giữ số lượng — số lượng nhập theo từng đoàn ở bước báo giá.
  if (!item.unit) errors.unit = 'Chọn đơn vị.';
  else if (item.serviceCategory && !isUnitAllowed(item.serviceCategory, item.unit))
    errors.unit = 'Đơn vị không hợp với loại dịch vụ.';
  return errors;
}

export function validateTourItems(items: TourItemInput[]): ItemErrors[] {
  return items.map(validateTourItem);
}

export function hasItemErrors(errors: ItemErrors[]): boolean {
  return errors.some((e) => Object.keys(e).length > 0);
}

/** Id dịch vụ NCC đang gắn của dòng đã lưu (hạng phòng / tuyến xe / visa / menu / vé). */
function savedResourceId(item: TourItem): number | null {
  return (
    item.roomTypeId ??
    item.vehicleRouteId ??
    item.visaServiceId ??
    item.menuPackageId ??
    item.ticketTypeId ??
    null
  );
}

export interface CurrentLink {
  supplierId: number | null;
  resourceId: number | null;
  vehicleTypeId: number | null;
  supplierName: string | null;
}

/** NCC + dịch vụ đang gắn của một dòng — để hộp "Đổi dịch vụ NCC" chọn sẵn. Dòng vừa chọn (chưa lưu) dùng `resource`. */
export function currentLink(item: TourItemInput | undefined, saved: TourItem[]): CurrentLink | null {
  if (!item) return null;
  if (item.resource)
    return {
      supplierId: item.supplierId ?? null,
      resourceId: item.resource.id,
      vehicleTypeId: item.resource.vehicleTypeId ?? null,
      supplierName: item.supplierName ?? null,
    };
  const row = item.id === undefined ? undefined : saved.find((i) => i.id === item.id);
  if (!row || (!row.supplierId && !row.supplierName)) return null;
  return {
    supplierId: row.supplierId ?? null,
    resourceId: savedResourceId(row),
    vehicleTypeId: row.vehicleTypeId,
    supplierName: row.supplierName ?? null,
  };
}
