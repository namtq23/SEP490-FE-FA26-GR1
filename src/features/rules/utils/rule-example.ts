import { addDays, diffDays, isWithin } from '@/lib/dates';
import { round2, toUsd } from '@/lib/money';
import type { FocPolicy, ISODate, ServiceType } from '@/types/common';
import type { PricingSeason } from '@/features/quotes/utils/pricing.types';
import { conditionMatches, type RuleEvalContext } from '@/features/quotes/utils/rule-matching';
import type { RuleSample } from '../services/rule-sample.types';
import type { ConditionAttribute, RuleCondition, RuleValue, SharedRuleKind } from '../services/rule.types';

/** Phần quy tắc cần để tính ví dụ (quy tắc chung, ngoại lệ, dùng chung, hoặc bản nháp trong form). */
export interface ExampleRule {
  kind: SharedRuleKind;
  value: RuleValue;
  serviceTypes: ServiceType[];
  conditions: RuleCondition[];
  validFrom: string;
  validTo: string;
  focPolicy?: FocPolicy;
  minNights?: number;
  supplierId?: string;
}

export interface ExampleLookup {
  today: ISODate;
  seasons: PricingSeason[];
  /** Tên hiển thị theo id (hạng sao, khu vực, phân khúc). */
  name: (attribute: ConditionAttribute, id: string) => string;
}

export interface RuleExample {
  sample: RuleSample;
  date?: ISODate;
  applies: boolean;
  /** "Không áp — 3★". */
  reason?: string;
  beforeUsd?: number;
  afterUsd?: number;
  /** "miễn 1 phòng", "cảnh báo khi đặt dưới 2 đêm". */
  note?: string;
}

/** Tỷ giá dùng cho dòng mẫu không có báo giá (VND/USD). */
export const SAMPLE_EXCHANGE_RATE = 26_000;

const DATE_ATTRIBUTES: ConditionAttribute[] = ['season', 'weekday', 'event', 'days_before'];
const SEARCH_DAYS = 400;
export const FOC_SAMPLE_QTY = 20;

export const SAMPLE_UNIT_NOUN: Record<ServiceType, string> = {
  hotel: 'phòng',
  vehicle: 'chuyến',
  restaurant: 'suất',
  attraction: 'vé',
  visa: 'khách',
};

function evalCtx(sample: RuleSample, lookup: ExampleLookup): RuleEvalContext {
  return {
    segmentId: sample.segmentId,
    totalPersons: sample.groupSize,
    bookingDate: lookup.today,
    seasons: lookup.seasons,
    nights: sample.nights,
  };
}

function dateMatches(rule: ExampleRule, sample: RuleSample, date: ISODate, lookup: ExampleLookup) {
  if (!isWithin(date, rule.validFrom, rule.validTo)) return false;
  const ctx = evalCtx(sample, lookup);
  return rule.conditions
    .filter((c) => DATE_ATTRIBUTES.includes(c.attribute))
    .every((c) => conditionMatches(c, sample, date, ctx));
}

/** Ngày đầu tiên trong hiệu lực (từ hôm nay) khớp các điều kiện theo ngày; ưu tiên ngày dùng của dòng mẫu. */
export function exampleDate(rule: ExampleRule, sample: RuleSample, lookup: ExampleLookup): ISODate | null {
  if (sample.useDate && dateMatches(rule, sample, sample.useDate, lookup)) return sample.useDate;
  const start = rule.validFrom > lookup.today ? rule.validFrom : lookup.today;
  const days = Math.min(SEARCH_DAYS, diffDays(start, rule.validTo));
  for (let i = 0; i <= days; i += 1) {
    const date = addDays(start, i);
    if (dateMatches(rule, sample, date, lookup)) return date;
  }
  return null;
}

function mismatchReason(c: RuleCondition, sample: RuleSample, lookup: ExampleLookup): string {
  switch (c.attribute) {
    case 'star_tier':
      return sample.starTierId ? lookup.name('star_tier', sample.starTierId) : 'chưa xếp hạng';
    case 'region': {
      const regionId = sample.vehicleRegionId ?? sample.regionId;
      return regionId ? `khu vực ${lookup.name('region', regionId)}` : 'khu vực khác';
    }
    case 'segment':
      return `phân khúc ${lookup.name('segment', sample.segmentId)}`;
    case 'group_size':
      return `đoàn ${sample.groupSize} khách`;
    case 'nights':
      return `tour ${sample.nights} đêm`;
    default:
      return 'không có ngày khớp điều kiện';
  }
}

function adjust(rule: ExampleRule, sample: RuleSample): Pick<RuleExample, 'beforeUsd' | 'afterUsd' | 'note'> {
  const before = sample.unitUsd;
  if (rule.kind === 'surcharge' || rule.kind === 'discount') {
    const delta =
      rule.value.mode === 'percent'
        ? (before * rule.value.amount) / 100
        : toUsd(rule.value.amount, rule.value.currency ?? 'USD', SAMPLE_EXCHANGE_RATE);
    return { beforeUsd: before, afterUsd: round2(before + delta) };
  }
  if (rule.kind === 'markup') {
    return {
      beforeUsd: before,
      afterUsd: round2(before * (1 + rule.value.amount / 100)),
      note: 'giá vốn → giá bán',
    };
  }
  if (rule.kind === 'foc' && rule.focPolicy) {
    const { paid, free } = rule.focPolicy;
    const freeQty = Math.floor(FOC_SAMPLE_QTY / (paid + free)) * free;
    const noun = SAMPLE_UNIT_NOUN[sample.serviceType];
    return {
      beforeUsd: round2(before * FOC_SAMPLE_QTY),
      afterUsd: round2(before * (FOC_SAMPLE_QTY - freeQty)),
      note: `${FOC_SAMPLE_QTY} ${noun}, miễn ${freeQty} ${noun}`,
    };
  }
  if (rule.kind === 'min_stay')
    return { note: `đặt dưới ${rule.minNights ?? 0} đêm → cảnh báo trong báo giá` };
  return {};
}

/** Tính ví dụ của một quy tắc trên một dòng mẫu (cùng bộ xét điều kiện với báo giá). */
export function evaluateExample(rule: ExampleRule, sample: RuleSample, lookup: ExampleLookup): RuleExample {
  if (!rule.serviceTypes.includes(sample.serviceType))
    return { sample, applies: false, reason: 'Không áp — loại dịch vụ' };
  if (rule.supplierId && rule.supplierId !== sample.supplierId)
    return { sample, applies: false, reason: 'Không áp — nhà cung cấp khác' };
  const date = exampleDate(rule, sample, lookup);
  if (!date) return { sample, applies: false, reason: 'Không áp — không có ngày khớp điều kiện' };
  const ctx = evalCtx(sample, lookup);
  const failed = rule.conditions.find(
    (c) => !DATE_ATTRIBUTES.includes(c.attribute) && !conditionMatches(c, sample, date, ctx),
  );
  if (failed)
    return { sample, date, applies: false, reason: `Không áp — ${mismatchReason(failed, sample, lookup)}` };
  return { sample, date, applies: true, ...adjust(rule, sample) };
}

/** Ví dụ cho trình sửa: dòng mẫu đầu tiên quy tắc áp được; không có thì dòng đầu cùng loại kèm lý do. */
export function pickExample(
  rule: ExampleRule,
  samples: RuleSample[],
  lookup: ExampleLookup,
): RuleExample | null {
  const candidates = samples.filter((s) => rule.serviceTypes.includes(s.serviceType));
  const ranked = rule.supplierId ? candidates.filter((s) => s.supplierId === rule.supplierId) : candidates;
  const examples = ranked.map((s) => evaluateExample(rule, s, lookup));
  // Ưu tiên dòng áp được đúng ngày dùng của chính nó trong báo giá gần nhất (ngữ cảnh thật),
  // chọn dòng giá cao nhất của báo giá đó để thấy rõ tác động; không có thì dòng áp được bất kỳ.
  const own = examples.filter((ex) => ex.applies && ex.date === ex.sample.useDate);
  const sameQuote = own.filter((ex) => ex.sample.quoteId === own[0]?.sample.quoteId);
  const best = [...sameQuote].sort((a, b) => b.sample.unitUsd - a.sample.unitUsd)[0];
  return best ?? examples.find((ex) => ex.applies) ?? examples[0] ?? null;
}

/** Bảng trước/sau (màn duyệt dùng chung): tối đa `limit` NCC khác nhau, có cả dòng không áp. */
export function exampleTable(
  rule: ExampleRule,
  samples: RuleSample[],
  lookup: ExampleLookup,
  limit = 4,
): RuleExample[] {
  const seen = new Set<string>();
  const rows = samples
    .filter((s) => rule.serviceTypes.includes(s.serviceType))
    .filter((s) => (seen.has(s.supplierId) ? false : (seen.add(s.supplierId), true)))
    .map((s) => evaluateExample(rule, s, lookup));
  const applied = rows.filter((r) => r.applies);
  const skipped = rows.filter((r) => !r.applies);
  return [...applied.slice(0, limit - Math.min(1, skipped.length)), ...skipped].slice(0, limit);
}
