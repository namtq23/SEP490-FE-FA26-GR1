import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

export interface SupplierAccess {
  /** Sửa NCC, liên hệ, dịch vụ, HĐ (trong bộ phận). */
  canEdit: boolean;
  /** Tạo / mở bảng giá để nhập. */
  canSheets: boolean;
  /** Lập phiếu khảo sát (chỉ khách sạn). */
  canSurvey: boolean;
  /** "Thuộc bộ phận Xe–Visa — chỉ xem" khi người dùng có quyền sửa ở bộ phận khác. */
  readOnlyNote: string | null;
}

/** Quyền thao tác trên một NCC theo phạm vi bộ phận (EXPERIENCE › Permission-aware UI). */
export function useSupplierAccess(type: ServiceType | undefined): SupplierAccess {
  const { can } = usePermissions();
  if (!type) return { canEdit: false, canSheets: false, canSurvey: false, readOnlyNote: null };
  const canEdit = can('suppliers.edit', { serviceType: type });
  const scopedOut = !canEdit && can('suppliers.edit');
  return {
    canEdit,
    canSheets: can('price_sheets.edit', { serviceType: type }),
    canSurvey: type === 'hotel' && can('surveys.edit', { serviceType: 'hotel' }),
    readOnlyNote: scopedOut
      ? `Thuộc bộ phận ${DEPARTMENT_LABELS[departmentOfServiceType(type)]} — chỉ xem`
      : null,
  };
}
