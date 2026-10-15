import { formatDate, formatMoney, formatNumber, formatSignedPercent } from '@/lib/format';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { FocPolicy, Id, ServiceType } from '@/types/common';
import type { MarketSegment, Region, Season, StarTier } from '@/features/settings/services/catalog.types';
import {
  CONDITION_ATTRIBUTE_LABELS,
  CONDITION_UNITS,
  type ConditionAttribute,
  type RuleCondition,
  type RuleValue,
  type SharedRuleKind,
} from '../services/rule.types';
import { eventName } from './rule-events';

/** Tra tên danh mục theo id (hạng sao, phân khúc, mùa, khu vực). */
export type CatalogName = (attribute: ConditionAttribute, id: Id) => string;

export function catalogNames(input: {
  starTiers?: StarTier[];
  segments?: MarketSegment[];
  seasons?: Season[];
  regions?: Region[];
}): CatalogName {
  const maps: Partial<Record<ConditionAttribute, Map<Id, string>>> = {
    star_tier: new Map((input.starTiers ?? []).map((s) => [s.id, s.name])),
    segment: new Map((input.segments ?? []).map((s) => [s.id, s.name])),
    season: new Map((input.seasons ?? []).map((s) => [s.id, s.name])),
    region: new Map((input.regions ?? []).map((s) => [s.id, s.name])),
  };
  return (attribute, id) =>
    attribute === 'event'
      ? eventName(id)
      : attribute === 'weekday'
        ? weekdayShort(id)
        : (maps[attribute]?.get(id) ?? id);
}

/** "0" → "chủ nhật", "6" → "thứ 7" (đêm của ngày đó với khách sạn). */
export function weekdayShort(day: string): string {
  return day === '0' ? 'chủ nhật' : `thứ ${Number(day) + 1}`;
}

export const WEEKDAY_OPTIONS = ['1', '2', '3', '4', '5', '6', '0'];

function numberText(c: RuleCondition): string {
  const unit = CONDITION_UNITS[c.attribute] ?? '';
  if (c.operator === 'between') return `${c.value ?? '?'}–${c.max ?? '?'} ${unit}`.trim();
  return `${c.operator === 'gte' ? '≥' : '≤'} ${c.value ?? '?'} ${unit}`.trim();
}

/** Một điều kiện thành câu: "Hạng sao 4★, 5★ quốc tế" · "đêm thứ 6, thứ 7" · "Cỡ đoàn ≥ 16 khách". */
export function describeCondition(c: RuleCondition, name: CatalogName): string {
  if (c.operator !== 'in') return `${CONDITION_ATTRIBUTE_LABELS[c.attribute]} ${numberText(c)}`;
  const values = (c.values ?? []).map((v) => name(c.attribute, v));
  if (c.attribute === 'weekday') return `đêm ${values.join(', ')}`;
  return `${CONDITION_ATTRIBUTE_LABELS[c.attribute]} ${values.join(', ')}`;
}

export function describeConditions(conditions: RuleCondition[], name: CatalogName): string {
  return conditions.length ? conditions.map((c) => describeCondition(c, name)).join('; ') : 'Mọi điều kiện';
}

export function serviceTypesText(types: ServiceType[]): string {
  if (types.length === SERVICE_TYPE_ORDER.length) return 'Mọi dịch vụ';
  return SERVICE_TYPE_ORDER.filter((t) => types.includes(t))
    .map((t) => SERVICE_TYPE_LABELS[t])
    .join(', ');
}

/** Tóm tắt dưới tên quy tắc: "Khách sạn · Hạng sao 4★…; đêm thứ 6, thứ 7". */
export function ruleSummary(
  rule: { serviceTypes: ServiceType[]; conditions: RuleCondition[] },
  name: CatalogName,
) {
  return `${serviceTypesText(rule.serviceTypes)} · ${describeConditions(rule.conditions, name)}`;
}

export function focText(policy: FocPolicy | undefined): string {
  return policy ? `${policy.paid}+${policy.free}` : '—';
}

/** Giá trị điều chỉnh hiển thị ở bảng: +15% · −10% · 15+1 · 2 đêm · +650.000 ₫ · 12%. */
export function ruleValueText(rule: {
  kind: SharedRuleKind;
  value: RuleValue;
  focPolicy?: FocPolicy;
  minNights?: number;
}): string {
  if (rule.kind === 'foc') return focText(rule.focPolicy);
  if (rule.kind === 'min_stay') return `${rule.minNights ?? 0} đêm`;
  if (rule.kind === 'markup' || rule.kind === 'margin_floor') return `${formatNumber(rule.value.amount, 0)}%`;
  if (rule.value.mode === 'percent') return formatSignedPercent(rule.value.amount);
  const money = formatMoney(rule.value.amount, rule.value.currency ?? 'VND');
  return rule.value.amount > 0 ? `+${money}` : money;
}

export function validityText(rule: { validFrom: string; validTo: string }): string {
  return `${formatDate(rule.validFrom)} – ${formatDate(rule.validTo)}`;
}
