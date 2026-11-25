import { useMemo } from 'react';
import { editableServiceTypes } from '@/lib/permissions';
import type { ServiceType } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { RULE_SERVICE_TYPES } from '../services/rule.types';

/**
 * Phạm vi sửa quy tắc giá: Quản lý chỉ bật/tắt, sửa, xoá quy tắc thuộc dịch vụ của bộ phận mình
 * (Lưu trú · Nhà hàng–Cảnh điểm · Xe); Tổng quản sửa được mọi bộ phận. BE kiểm tra lại (403).
 */
export function useRuleEditScope() {
  const { user, can } = usePermissions();
  const canEdit = can('rules.edit');
  return useMemo(() => {
    const scoped = user ? editableServiceTypes(user) : [];
    /** Dịch vụ được chọn khi tạo/sửa quy tắc. */
    const serviceTypes: readonly ServiceType[] = !canEdit
      ? []
      : scoped === null
        ? RULE_SERVICE_TYPES
        : RULE_SERVICE_TYPES.filter((t) => scoped.includes(t));
    const canEditRule = (rule: { serviceTypes: readonly ServiceType[] }) =>
      canEdit && rule.serviceTypes.every((t) => serviceTypes.includes(t));
    return { canEdit, serviceTypes, canEditRule };
  }, [user, canEdit]);
}
