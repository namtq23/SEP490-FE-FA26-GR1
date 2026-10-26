import { toServiceCategory, toServiceType, type ServiceCategory } from '@/lib/service-category';
import type { Currency, FocPolicy } from '@/types/common';
import type {
  PriceException,
  PriceExceptionInput,
  PriceRule,
  PriceRuleInput,
  RuleCondition,
  RuleKind,
  RuleStatus,
} from './rule.types';

/** Hợp đồng `/rules`, `/rule-exceptions` (spec quy-tac-gia §5). */
export type ApiRuleKind = 'SURCHARGE' | 'DISCOUNT' | 'FOC' | 'MARKUP' | 'MIN_STAY';
export type ApiRuleStatus = 'ACTIVE' | 'PAUSED';

export interface ApiRuleValue {
  mode: 'PERCENT' | 'AMOUNT';
  /** Số có dấu: giảm giá âm, phụ thu dương. */
  amount: number;
  currency?: Currency | null;
}

/** Điều kiện đi thẳng (cùng tên trường với FE); id trong `values` là chuỗi. */
export type ApiRuleCondition = RuleCondition;

export interface ApiRule {
  id: number;
  code: string;
  name: string;
  kind: ApiRuleKind;
  serviceCategories: ServiceCategory[];
  supplierId: number | null;
  value: ApiRuleValue | null;
  focPolicy: FocPolicy | null;
  minNights: number | null;
  conditions: ApiRuleCondition[];
  validFrom: string;
  validTo: string;
  status: ApiRuleStatus;
  documentRef: string | null;
  note: string | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

const TO_API_KIND: Record<RuleKind, ApiRuleKind> = {
  surcharge: 'SURCHARGE',
  discount: 'DISCOUNT',
  foc: 'FOC',
  markup: 'MARKUP',
  min_stay: 'MIN_STAY',
};
const TO_KIND = Object.fromEntries(Object.entries(TO_API_KIND).map(([kind, api]) => [api, kind])) as Record<
  ApiRuleKind,
  RuleKind
>;

const TO_STATUS: Record<ApiRuleStatus, RuleStatus> = { ACTIVE: 'active', PAUSED: 'paused' };
export const toApiStatus = (status: RuleStatus): ApiRuleStatus => (status === 'active' ? 'ACTIVE' : 'PAUSED');

/** Bỏ trường rỗng để điều kiện so sánh được với dữ liệu FE (không có `values: undefined`). */
function toCondition(c: ApiRuleCondition): RuleCondition {
  return {
    attribute: c.attribute,
    operator: c.operator,
    ...(c.values != null && { values: c.values.map(String) }),
    ...(c.value != null && { value: c.value }),
    ...(c.max != null && { max: c.max }),
  };
}

/** Quy tắc BE → `PriceRule` FE. FOC / min-stay không có giá trị → `amount: 0` như form FE. */
export function toPriceRule(r: ApiRule): PriceRule {
  return {
    id: String(r.id),
    code: r.code,
    name: r.name,
    kind: TO_KIND[r.kind],
    status: TO_STATUS[r.status],
    value: r.value
      ? {
          mode: r.value.mode === 'PERCENT' ? 'percent' : 'amount',
          amount: r.value.amount,
          ...(r.value.currency && { currency: r.value.currency }),
        }
      : { mode: 'percent', amount: 0 },
    serviceTypes: r.serviceCategories.map(toServiceType),
    conditions: r.conditions.map(toCondition),
    validFrom: r.validFrom,
    validTo: r.validTo,
    ...(r.focPolicy && { focPolicy: r.focPolicy }),
    ...(r.minNights != null && { minNights: r.minNights }),
    ...(r.note && { note: r.note }),
    createdBy: String(r.createdBy),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

/** Quy tắc riêng KS (BE có `supplierId`) → `PriceException` FE. */
export function toPriceException(r: ApiRule): PriceException {
  return {
    ...toPriceRule(r),
    supplierId: String(r.supplierId ?? ''),
    ...(r.documentRef && { documentRef: r.documentRef }),
  };
}

/** Giá trị chỉ gửi cho loại có điều chỉnh tiền/%; FOC và min-stay gửi `null`. */
function toApiValue(input: PriceRuleInput): ApiRuleValue | null {
  if (input.kind === 'foc' || input.kind === 'min_stay') return null;
  const { mode, amount, currency } = input.value;
  return mode === 'percent'
    ? { mode: 'PERCENT', amount }
    : { mode: 'AMOUNT', amount, currency: currency ?? 'VND' };
}

/** Body POST/PATCH `/rules`. `status` gửi kèm để form lưu được "Tạm tắt" ngay khi tạo. */
export function toRuleBody(input: PriceRuleInput) {
  return {
    name: input.name,
    kind: TO_API_KIND[input.kind],
    serviceCategories: input.serviceTypes.map(toServiceCategory),
    value: toApiValue(input),
    focPolicy: input.kind === 'foc' ? (input.focPolicy ?? null) : null,
    minNights: input.kind === 'min_stay' ? (input.minNights ?? null) : null,
    conditions: input.conditions,
    validFrom: input.validFrom,
    validTo: input.validTo,
    status: toApiStatus(input.status),
    note: input.note?.trim() || null,
  };
}

/** Body POST/PATCH `/rule-exceptions`: thêm NCC và căn cứ. */
export function toExceptionBody(input: PriceExceptionInput) {
  return {
    ...toRuleBody(input),
    supplierId: Number(input.supplierId),
    documentRef: input.documentRef?.trim() || null,
  };
}
