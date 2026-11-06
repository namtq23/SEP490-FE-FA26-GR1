import { diffDays, isWithin, weekdayOf } from '@/lib/dates';
import type { Id, ISODate } from '@/types/common';
import type { RuleCondition } from '@/features/rules/services/rule.types';
import { dateInEvents } from '@/features/rules/utils/rule-events';
import type { QuotationItem } from '../services/quotation.types';
import type { PricingRule, PricingSeason } from './pricing.types';

/** Ngữ cảnh xét điều kiện quy tắc cho một báo giá. */
export interface RuleEvalContext {
  segmentId: Id;
  /** Cỡ đoàn = pax + FOC đoàn. */
  totalPersons: number;
  bookingDate: ISODate;
  seasons: PricingSeason[];
  /** Số đêm của tour (điều kiện "Số đêm"). */
  nights?: number;
}

type RuleSubject = Pick<
  QuotationItem,
  'serviceType' | 'supplierId' | 'starTierId' | 'regionId' | 'vehicleRegionId'
>;

/** Mùa của một ngày: mùa chứa ngày đó có ưu tiên cao nhất. */
export function seasonForDate(seasons: PricingSeason[], date: ISODate): PricingSeason | undefined {
  return seasons
    .filter((s) => isWithin(date, s.startDate, s.endDate))
    .sort((a, b) => b.priority - a.priority)[0];
}

function compareNumber(cond: RuleCondition, n: number): boolean {
  switch (cond.operator) {
    case 'gte':
      return n >= (cond.value ?? 0);
    case 'lte':
      return n <= (cond.value ?? Number.POSITIVE_INFINITY);
    case 'between':
      return n >= (cond.value ?? Number.NEGATIVE_INFINITY) && n <= (cond.max ?? Number.POSITIVE_INFINITY);
    default:
      return false;
  }
}

export function conditionMatches(
  cond: RuleCondition,
  item: RuleSubject,
  date: ISODate,
  ctx: RuleEvalContext,
): boolean {
  const values = cond.values ?? [];
  switch (cond.attribute) {
    case 'star_tier':
      return !!item.starTierId && values.includes(item.starTierId);
    case 'segment':
      return values.includes(ctx.segmentId);
    case 'season': {
      const season = seasonForDate(ctx.seasons, date);
      return !!season && values.includes(season.id);
    }
    case 'weekday':
      // Với khách sạn: "đêm thứ 7" = đêm bắt đầu ngày Thứ Bảy.
      return values.includes(String(weekdayOf(date)));
    case 'group_size':
      return compareNumber(cond, ctx.totalPersons);
    case 'days_before':
      return compareNumber(cond, diffDays(ctx.bookingDate, date));
    case 'region':
      // Dòng xe khớp theo vùng miền của NCC (Miền Bắc/Trung/Nam); dòng khác theo khu vực.
      return (
        (!!item.regionId && values.includes(item.regionId)) ||
        (!!item.vehicleRegionId && values.includes(item.vehicleRegionId))
      );
    case 'nights':
      return compareNumber(cond, ctx.nights ?? 0);
    case 'event':
      return dateInEvents(values, date);
    default:
      return false;
  }
}

export function ruleAppliesTo(
  rule: PricingRule,
  item: RuleSubject,
  date: ISODate,
  ctx: RuleEvalContext,
): boolean {
  if (!rule.enabled) return false;
  if (!rule.serviceTypes.includes(item.serviceType)) return false;
  if (!isWithin(date, rule.validFrom, rule.validTo)) return false;
  if (rule.source === 'exception' && rule.supplierId !== item.supplierId) return false;
  return rule.conditions.every((c) => conditionMatches(c, item, date, ctx));
}

/** Quy tắc khớp (dòng, ngày). Ngoại lệ NCC ưu tiên hơn quy tắc chung CÙNG LOẠI. */
export function matchingRules(
  rules: PricingRule[],
  item: RuleSubject,
  date: ISODate,
  ctx: RuleEvalContext,
): PricingRule[] {
  const matched = rules.filter((r) => ruleAppliesTo(r, item, date, ctx));
  const exceptionKinds = new Set(matched.filter((r) => r.source === 'exception').map((r) => r.kind));
  return matched.filter((r) => r.source === 'exception' || !exceptionKinds.has(r.kind));
}

const SOURCE_PRIORITY: Record<PricingRule['source'], number> = { exception: 3, shared: 2, rule: 1 };

/** Chọn một quy tắc khi chỉ được áp một (markup, FOC): ngoại lệ > dùng chung > chung. */
export function pickByPriority(rules: PricingRule[]): PricingRule | undefined {
  return [...rules].sort((a, b) => SOURCE_PRIORITY[b.source] - SOURCE_PRIORITY[a.source])[0];
}
