import { addDays } from '@/lib/dates';
import type { ServiceType } from '@/types/common';
import type { PriceException, PriceRule, SharedRule, SharedRuleKind } from '../../services/rule.types';
import {
  EXCEPTION_RULE_KINDS,
  RULE_KINDS,
  RULE_KINDS_BY_SERVICE,
  SHARED_RULE_KINDS,
  type ScopeAttribute,
} from '../../services/rule.types';
import { formValues, type RuleFormValues } from './rule-form';

export type EditorMode = 'rule' | 'exception' | 'shared';
export type EditableRule = PriceRule | PriceException | SharedRule;

/**
 * Phạm vi của ngoại lệ nhà cung cấp: chỉ phân khúc — hạng sao, khu vực đã cố định theo khách sạn,
 * mùa trùng với ngày hiệu lực của phụ lục.
 */
export const EXCEPTION_SCOPE: readonly ScopeAttribute[] = ['segment'];

export const MODE_KINDS: Record<EditorMode, readonly SharedRuleKind[]> = {
  rule: RULE_KINDS,
  exception: EXCEPTION_RULE_KINDS,
  shared: SHARED_RULE_KINDS,
};

export function kindsForService(mode: EditorMode, service?: ServiceType) {
  return MODE_KINDS[mode].filter((kind) => service && RULE_KINDS_BY_SERVICE[service].includes(kind));
}

export function changeRuleService(
  values: RuleFormValues,
  mode: EditorMode,
  service: ServiceType,
): RuleFormValues {
  const kinds = kindsForService(mode, service);
  // Vùng miền chỉ dành cho xe: chuyển sang xe thì bắt đầu chưa chọn; chuyển đi nơi khác thì bỏ chọn.
  const wasVehicle = values.serviceTypes[0] === 'vehicle';
  const regionForService =
    service === 'vehicle'
      ? wasVehicle
        ? values.scope.region
        : []
      : wasVehicle
        ? null
        : values.scope.region;
  return {
    ...values,
    serviceTypes: [service],
    scope: {
      ...values.scope,
      star_tier: service === 'hotel' ? values.scope.star_tier : null,
      region: regionForService,
    },
    kind: kinds.includes(values.kind) ? values.kind : (kinds[0] ?? 'surcharge'),
    supplierId: '',
    // Visa báo giá bằng USD nên số tiền của quy tắc mặc định USD; đổi sang loại khác trả về VND.
    currency: service === 'visa' ? 'USD' : values.serviceTypes.includes('visa') ? 'VND' : values.currency,
  };
}

export const MODE_TITLES: Record<EditorMode, { create: string; edit: string; view: string }> = {
  rule: { create: 'Tạo quy tắc', edit: 'Sửa quy tắc', view: 'Quy tắc' },
  exception: {
    create: 'Tạo ngoại lệ nhà cung cấp',
    edit: 'Sửa ngoại lệ nhà cung cấp',
    view: 'Ngoại lệ nhà cung cấp',
  },
  shared: {
    create: 'Đề xuất quy tắc dùng chung',
    edit: 'Sửa nháp quy tắc dùng chung',
    view: 'Quy tắc dùng chung',
  },
};

export const MODE_DESCRIPTIONS: Record<EditorMode, string> = {
  rule: 'Báo giá có dòng khớp điều kiện sẽ tự sinh dòng điều chỉnh khi quy tắc đang áp dụng.',
  exception: 'Ngoại lệ của một nhà cung cấp thắng quy tắc chung cùng loại trong thời gian hiệu lực.',
  shared: 'Lưu nháp rồi gửi Tổng quản duyệt; đã duyệt mới áp cho mọi báo giá.',
};

/** Giá trị form ban đầu: bản ghi đang sửa, bản sao từ mẫu, hoặc mặc định (từ hôm nay, 1 năm). */
export function initialValues(
  _mode: EditorMode,
  today: string,
  rule?: EditableRule,
  template?: EditableRule,
): RuleFormValues {
  const defaults = { from: today, to: addDays(today, 364) };
  if (rule) return formValues(rule, defaults);
  if (template)
    return { ...formValues(template, defaults), name: `${template.name} (bản sao)`, status: 'active' };
  return formValues({ kind: 'surcharge', serviceTypes: ['hotel'] }, defaults);
}
