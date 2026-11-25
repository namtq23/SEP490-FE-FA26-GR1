import { z } from 'zod';
import { numberText } from '@/components/common/Form';
import type { ServiceType } from '@/types/common';
import {
  BUILDER_ATTRIBUTES,
  SCOPE_ATTRIBUTES,
  RULE_SERVICE_TYPES,
  RULE_KINDS_BY_SERVICE,
  SHARED_RULE_KINDS,
  type BuilderAttribute,
  type RuleCondition,
  type ScopeAttribute,
  type SharedRuleKind,
} from '../../services/rule.types';
import { conditionError, PERCENT_RANGE_MESSAGE } from '../../utils/rule-validation';
import { singleVehicleRegion, VEHICLE_REGION_MESSAGE } from '../../utils/vehicle-regions';

const decimal = (t: string) =>
  Number(
    t
      .replace(/\s/g, '')
      .replace(/[−–]/g, '-')
      .replace(/\.(?=\d{3}(\D|$))/g, '')
      .replace(',', '.'),
  );
const isNum = (t: string) => t.trim() !== '' && Number.isFinite(decimal(t));

const conditionRow = z.object({
  attribute: z.enum(BUILDER_ATTRIBUTES),
  operator: z.enum(['in', 'gte', 'lte', 'between']),
  values: z.array(z.string()),
  value: z.string(),
  max: z.string(),
});

/** Chế độ trình sửa ảnh hưởng tới kiểm tra: ngoại lệ NCC cố định khu vực theo nhà cung cấp. */
export type RuleFormMode = 'rule' | 'exception' | 'shared';

/** Giá trị form trình sửa quy tắc (ô số là chuỗi người dùng gõ). Phạm vi null = Tất cả. */
export function buildRuleFormSchema(mode: RuleFormMode = 'rule') {
  return z
    .object({
      name: z.string().trim().min(1, 'Nhập tên quy tắc').max(120, 'Tên tối đa 120 ký tự'),
      kind: z.enum(SHARED_RULE_KINDS),
      serviceTypes: z.array(z.enum(['hotel', 'vehicle', 'restaurant', 'attraction', 'visa'])),
      scope: z.object({
        star_tier: z.array(z.string()).nullable(),
        segment: z.array(z.string()).nullable(),
        season: z.array(z.string()).nullable(),
        region: z.array(z.string()).nullable(),
      }),
      conditions: z.array(conditionRow),
      valueMode: z.enum(['percent', 'amount']),
      amount: z.string(),
      currency: z.enum(['VND', 'USD']),
      focPaid: z.string(),
      focFree: z.string(),
      minNights: z.string(),
      validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Chọn ngày bắt đầu'),
      validTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Chọn ngày kết thúc'),
      supplierId: z.string(),
      /** Quy tắc / ngoại lệ: Đang áp dụng ⇄ Tạm tắt (dùng chung có luồng duyệt riêng, không dùng trường này). */
      status: z.enum(['active', 'paused']),
      documentRef: z.string().trim().max(120, 'Tối đa 120 ký tự'),
      note: z.string().trim().max(200, 'Tối đa 200 ký tự'),
    })
    .superRefine((v, ctx) => {
      const issue = (path: (string | number)[], message: string) =>
        ctx.addIssue({ code: 'custom', path, message });
      if (v.serviceTypes.length !== 1) issue(['serviceTypes'], 'Chọn đúng một loại dịch vụ');
      else if (v.serviceTypes.some((t) => !RULE_SERVICE_TYPES.includes(t)))
        issue(
          ['serviceTypes'],
          'Chỉ tạo quy tắc cho Khách sạn, Nhà hàng, Vé tham quan và Xe — visa không còn trong báo giá',
        );
      const service = v.serviceTypes[0];
      if (service && !RULE_KINDS_BY_SERVICE[service].includes(v.kind))
        issue(['kind'], 'Loại quy tắc không áp dụng cho dịch vụ đã chọn');
      // Quy tắc xe (trừ ngoại lệ NCC — khu vực đã cố định theo nhà cung cấp) phải chọn đúng một vùng miền.
      const requiresVehicleRegion = service === 'vehicle' && mode !== 'exception';
      for (const attr of SCOPE_ATTRIBUTES) {
        if (attr === 'region' && requiresVehicleRegion) continue;
        if (v.scope[attr] && !v.scope[attr]?.length) {
          issue(['scope', attr], conditionError({ attribute: attr, operator: 'in', values: [] }) ?? '');
        }
      }
      if (requiresVehicleRegion) {
        const region = v.scope.region;
        if (!singleVehicleRegion(region)) issue(['scope', 'region'], VEHICLE_REGION_MESSAGE);
      }
      v.conditions.forEach((c, i) => {
        const error = conditionError(toCondition(c));
        if (error) issue(['conditions', i, c.operator === 'in' ? 'values' : 'value'], error);
      });
      if (v.validFrom && v.validTo && v.validTo < v.validFrom)
        issue(['validTo'], 'Ngày kết thúc phải sau ngày bắt đầu');
      if (v.kind === 'foc') {
        if (!/^\d+$/.test(v.focPaid.trim()) || Number(v.focPaid) < 1)
          issue(['focPaid'], 'Nhập số trả tiền, vd 15');
        if (!/^\d+$/.test(v.focFree.trim()) || Number(v.focFree) < 1)
          issue(['focFree'], 'Nhập số miễn phí, vd 1');
      } else if (v.kind === 'min_stay') {
        if (!/^\d+$/.test(v.minNights.trim()) || Number(v.minNights) < 1 || Number(v.minNights) > 30)
          issue(['minNights'], 'Nhập số đêm từ 1 đến 30');
      } else if (!isNum(v.amount)) {
        issue(['amount'], 'Nhập giá trị điều chỉnh');
      } else {
        const n = Math.abs(decimal(v.amount));
        const percent = v.valueMode === 'percent' || v.kind === 'markup' || v.kind === 'margin_floor';
        const max = v.kind === 'discount' ? 99 : 100;
        if (percent && (n > max || n === 0)) issue(['amount'], PERCENT_RANGE_MESSAGE);
        if (!percent && n === 0) issue(['amount'], 'Số tiền phải lớn hơn 0');
      }
    });
}

/** Schema mặc định (quy tắc chung) — dùng cho ô Ví dụ và test. */
export const ruleFormSchema = buildRuleFormSchema('rule');
export const createRuleFormSchema = buildRuleFormSchema;

export type RuleFormValues = z.input<typeof ruleFormSchema>;
export type ConditionRowValues = RuleFormValues['conditions'][number];

export function toCondition(c: ConditionRowValues): RuleCondition {
  if (c.operator === 'in') return { attribute: c.attribute, operator: 'in', values: c.values };
  return {
    attribute: c.attribute,
    operator: c.operator,
    value: isNum(c.value) ? decimal(c.value) : undefined,
    max: c.operator === 'between' && isNum(c.max) ? decimal(c.max) : undefined,
  };
}

export function newConditionRow(attribute: BuilderAttribute): ConditionRowValues {
  const numeric = !['weekday', 'event'].includes(attribute);
  return { attribute, operator: numeric ? 'gte' : 'in', values: [], value: '', max: '' };
}

/** Số có dấu theo loại: Giảm giá luôn âm, còn lại dương. */
export function signedAmount(v: Pick<RuleFormValues, 'kind' | 'amount'>): number {
  const n = Math.abs(decimal(v.amount));
  return v.kind === 'discount' ? -n : n;
}

export interface RuleLike {
  name: string;
  kind: SharedRuleKind;
  value: { mode: 'percent' | 'amount'; amount: number; currency?: 'VND' | 'USD' };
  serviceTypes: ServiceType[];
  conditions: RuleCondition[];
  validFrom: string;
  validTo: string;
  focPolicy?: { paid: number; free: number };
  minNights?: number;
  supplierId?: string;
  /** Quy tắc dùng chung có trạng thái duyệt riêng → chỉ đọc `active`/`paused`. */
  status?: string;
  documentRef?: string;
  note?: string;
}

export function formValues(
  rule: Partial<RuleLike> & { kind: SharedRuleKind },
  defaults: { from: string; to: string },
): RuleFormValues {
  const scope = { star_tier: null, segment: null, season: null, region: null } as RuleFormValues['scope'];
  const conditions: ConditionRowValues[] = [];
  for (const c of rule.conditions ?? []) {
    if (c.attribute === 'star_tier' && !(rule.serviceTypes ?? ['hotel']).includes('hotel')) continue;
    if ((SCOPE_ATTRIBUTES as readonly string[]).includes(c.attribute))
      scope[c.attribute as ScopeAttribute] = c.values ?? [];
    else
      conditions.push({
        attribute: c.attribute as BuilderAttribute,
        operator: c.operator,
        values: c.values ?? [],
        value: numberText(c.value),
        max: numberText(c.max),
      });
  }
  const mode = rule.value?.mode ?? 'percent';
  return {
    name: rule.name ?? '',
    kind: rule.kind,
    serviceTypes: rule.serviceTypes ?? ['hotel'],
    scope,
    conditions,
    valueMode: mode,
    amount: rule.value && rule.value.amount !== 0 ? numberText(Math.abs(rule.value.amount)) : '',
    currency: rule.value?.currency ?? 'VND',
    focPaid: numberText(rule.focPolicy?.paid ?? 15),
    focFree: numberText(rule.focPolicy?.free ?? 1),
    minNights: numberText(rule.minNights ?? 2),
    validFrom: rule.validFrom ?? defaults.from,
    validTo: rule.validTo ?? defaults.to,
    supplierId: rule.supplierId ?? '',
    status: rule.status === 'paused' ? 'paused' : 'active',
    documentRef: rule.documentRef ?? '',
    note: rule.note ?? '',
  };
}

/** Form → quy tắc (dùng cho lưu và cho ô Ví dụ). */
export function toRuleLike(v: RuleFormValues): RuleLike {
  const scopeConditions: RuleCondition[] = SCOPE_ATTRIBUTES.flatMap((attr) =>
    v.scope[attr] && (attr !== 'star_tier' || v.serviceTypes.includes('hotel'))
      ? [{ attribute: attr, operator: 'in' as const, values: v.scope[attr] ?? [] }]
      : [],
  );
  const percentOnly = v.kind === 'markup' || v.kind === 'margin_floor';
  const usesAmount = ['surcharge', 'discount', 'markup', 'margin_floor'].includes(v.kind);
  return {
    name: v.name.trim(),
    kind: v.kind,
    value: usesAmount
      ? {
          mode: percentOnly ? 'percent' : v.valueMode,
          amount: isNum(v.amount) ? signedAmount(v) : 0,
          currency: !percentOnly && v.valueMode === 'amount' ? v.currency : undefined,
        }
      : { mode: 'percent', amount: 0 },
    serviceTypes: v.serviceTypes,
    conditions: [...scopeConditions, ...v.conditions.map(toCondition)],
    validFrom: v.validFrom,
    validTo: v.validTo,
    focPolicy: v.kind === 'foc' ? { paid: Number(v.focPaid) || 0, free: Number(v.focFree) || 0 } : undefined,
    minNights: v.kind === 'min_stay' ? Number(v.minNights) || 0 : undefined,
    supplierId: v.supplierId || undefined,
    documentRef: v.documentRef.trim() || undefined,
    note: v.note.trim() || undefined,
  };
}
