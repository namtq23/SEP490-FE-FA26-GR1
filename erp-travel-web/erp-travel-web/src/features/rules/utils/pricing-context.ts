import { isWithin } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { Season } from '@/features/settings/services/catalog.types';
import type { PricingContext, PricingRule } from '@/features/quotes/utils/pricing.types';
import type { PriceException, PriceRule, RuleKind, SharedRule } from '../services/rule.types';

/**
 * Sàn lãi gộp đang chi phối tại ngày `onDate`: quy tắc dùng chung loại "margin_floor" đã duyệt,
 * còn hiệu lực; nhiều quy tắc cùng hiệu lực → quy tắc duyệt gần nhất thắng.
 */
export function activeMarginFloor(sharedRules: SharedRule[], onDate: ISODate): SharedRule | undefined {
  return sharedRules
    .filter(
      (r) => r.kind === 'margin_floor' && r.status === 'approved' && isWithin(onDate, r.validFrom, r.validTo),
    )
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''))[0];
}

/**
 * Chuẩn hoá quy tắc chung + ngoại lệ NCC + quy tắc dùng chung ĐÃ DUYỆT thành ngữ cảnh cho bộ tính báo giá.
 * Sàn lãi gộp lấy từ quy tắc dùng chung loại "margin_floor" đã duyệt, còn hiệu lực tại ngày khởi hành.
 */
export function buildPricingContext(input: {
  rules: PriceRule[];
  exceptions: PriceException[];
  sharedRules: SharedRule[];
  seasons: Season[];
  /** Ngày xét sàn lãi gộp (thường là ngày khởi hành). */
  onDate: ISODate;
}): PricingContext {
  const general: PricingRule[] = input.rules.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    source: 'rule',
    value: r.value,
    serviceTypes: r.serviceTypes,
    conditions: r.conditions,
    validFrom: r.validFrom,
    validTo: r.validTo,
    enabled: r.status === 'active',
    focPolicy: r.focPolicy,
    minNights: r.minNights,
  }));
  const exceptions: PricingRule[] = input.exceptions.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    source: 'exception',
    supplierId: r.supplierId,
    value: r.value,
    serviceTypes: r.serviceTypes,
    conditions: r.conditions,
    validFrom: r.validFrom,
    validTo: r.validTo,
    enabled: r.status === 'active',
    focPolicy: r.focPolicy,
    minNights: r.minNights,
  }));
  const shared: PricingRule[] = input.sharedRules
    .filter((r): r is SharedRule & { kind: RuleKind } => r.status === 'approved' && r.kind !== 'margin_floor')
    .map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      source: 'shared',
      value: r.value,
      serviceTypes: r.serviceTypes,
      conditions: r.conditions,
      validFrom: r.validFrom,
      validTo: r.validTo,
      enabled: true,
      focPolicy: r.focPolicy,
      minNights: r.minNights,
    }));

  const floor = activeMarginFloor(input.sharedRules, input.onDate);

  return {
    rules: [...general, ...exceptions, ...shared],
    seasons: input.seasons.map((s) => ({
      id: s.id,
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
      priority: s.priority,
    })),
    marginFloorPct: floor ? floor.value.amount : null,
  };
}
