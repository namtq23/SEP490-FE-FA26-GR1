import { isWithin } from '@/lib/dates';
import type { Id, ISODate } from '@/types/common';
import type { RuleCondition } from '@/features/rules/services/rule.types';
import { conditionMatches, type RuleEvalContext } from '@/features/quotes/utils/rule-matching';
import type { PricingRule, PricingSeason } from '@/features/quotes/utils/pricing.types';
import type { RateEntry, RateValidity } from '../services/rate.types';
import { pickApplicable } from './rate-grouping';

/** Một mùa (bảng giá) của NCC trong Kho giá. */
export interface PeekSeason {
  sheetId: Id;
  seasonId: Id;
  sheetVersion: number;
  validFrom: ISODate;
  validTo: ISODate;
  validity: RateValidity;
  contractCode: string;
  contractValidTo: ISODate;
  entries: RateEntry[];
}

export interface PeekCell {
  entry: RateEntry;
  /** NET mùa trước cùng (mục × phân khúc), nếu có. */
  previousNet: number | null;
  /** % so với mùa trước (làm tròn 1 số lẻ). */
  deltaPct: number | null;
}

export interface PeekRow {
  serviceItemId: Id;
  serviceName: string;
  cells: Record<Id, PeekCell>;
}

export interface PeekMatrix {
  current: PeekSeason;
  previous: PeekSeason | null;
  rows: PeekRow[];
}

/** Khoá phân khúc của ô giá áp cho mọi phân khúc (market_segment_id NULL) — xem use-rate-catalog. */
export const ALL_SEGMENTS_ID = 'all';

export interface PeekColumn {
  id: Id;
  name: string;
}

/**
 * E1-04 / K04: cột giá của ma trận Xem nhanh = các phân khúc có ô giá, cộng cột "Mọi phân khúc"
 * khi có ô giá không gắn phân khúc (vé tham quan, nhà hàng…). Thiếu cột này thì Xem nhanh không có giá.
 */
export function peekColumns(matrix: PeekMatrix, segments: readonly PeekColumn[]): PeekColumn[] {
  const has = (id: Id) => matrix.rows.some((r) => r.cells[id]);
  const cols = segments.filter((s) => s.id !== ALL_SEGMENTS_ID && has(s.id)).map(({ id, name }) => ({ id, name }));
  return has(ALL_SEGMENTS_ID) ? [{ id: ALL_SEGMENTS_ID, name: 'Mọi phân khúc' }, ...cols] : cols;
}

/**
 * Ô tham chiếu của một dòng cho cột PT đơn / FOC / km: ô ở phân khúc đang xem; dòng không có ô ở cột đó
 * (vd chỉ có giá Đông Á khi cột đầu là Mọi phân khúc) thì lấy ô đầu tiên có giá của chính dòng.
 */
export function peekReference(row: PeekRow, cols: readonly PeekColumn[], refSegmentId?: Id) {
  return (
    (refSegmentId ? row.cells[refSegmentId]?.entry : undefined) ??
    cols.map((c) => row.cells[c.id]?.entry).find((e) => e !== undefined)
  );
}

function seasonsOf(entries: readonly RateEntry[]): PeekSeason[] {
  const map = new Map<Id, PeekSeason>();
  for (const e of entries) {
    const s = map.get(e.sheetId);
    if (s) s.entries.push(e);
    else
      map.set(e.sheetId, {
        sheetId: e.sheetId,
        seasonId: e.seasonId,
        sheetVersion: e.sheetVersion,
        validFrom: e.validFrom,
        validTo: e.validTo,
        validity: e.validity,
        contractCode: e.contractCode,
        contractValidTo: e.contractValidTo,
        entries: [e],
      });
  }
  return [...map.values()];
}

/**
 * Ma trận giá của NCC cho ngày dùng: mùa áp dụng (hoặc gần nhất), so với mùa liền trước
 * (bảng có ngày kết thúc muộn nhất trước ngày bắt đầu của mùa áp dụng).
 */
export function buildPeekMatrix(entries: readonly RateEntry[]): PeekMatrix | null {
  const seasons = seasonsOf(entries);
  const pick = pickApplicable(seasons.map((s) => s.entries[0]));
  const current = seasons.find((s) => s.sheetId === pick?.sheetId);
  if (!current) return null;
  const previous =
    seasons
      .filter((s) => s.validTo < current.validFrom)
      .sort((a, b) => b.validTo.localeCompare(a.validTo))[0] ?? null;
  const prevNet = new Map(previous?.entries.map((e) => [`${e.serviceItemId}|${e.segmentId}`, e.net]) ?? []);
  const rows = new Map<Id, PeekRow>();
  for (const e of current.entries) {
    const row = rows.get(e.serviceItemId) ?? {
      serviceItemId: e.serviceItemId,
      serviceName: e.serviceName,
      cells: {},
    };
    const prev = prevNet.get(`${e.serviceItemId}|${e.segmentId}`) ?? null;
    row.cells[e.segmentId] = {
      entry: e,
      previousNet: prev,
      deltaPct: prev ? Math.round(((e.net - prev) / prev) * 1000) / 10 : null,
    };
    rows.set(e.serviceItemId, row);
  }
  const firstNet = (r: PeekRow) => Math.min(...Object.values(r.cells).map((c) => c.entry.net));
  return { current, previous, rows: [...rows.values()].sort((a, b) => firstNet(a) - firstNet(b)) };
}

/** Điều kiện chỉ biết khi có báo giá (cỡ đoàn, số đêm, đặt trước, phân khúc khi chưa chọn). */
const QUOTE_DEPENDENT = new Set(['group_size', 'nights', 'days_before']);

export interface PeekRule {
  rule: PricingRule;
  /** Điều kiện còn chờ báo giá cụ thể; rỗng = chắc chắn áp vào ngày dùng. */
  pending: RuleCondition[];
}

interface PeekRuleSubject {
  serviceType: RateEntry['serviceType'];
  supplierId: Id;
  starTierId?: Id;
  regionId?: Id;
  /** Vùng miền NCC vận chuyển — quy tắc xe khớp theo vùng này. */
  vehicleRegionId?: Id;
}

const SOURCE_ORDER: Record<PricingRule['source'], number> = { exception: 0, shared: 1, rule: 2 };

/**
 * Quy tắc/ngoại lệ sẽ áp lên NCC vào ngày dùng. Điều kiện phụ thuộc báo giá được giữ lại dưới dạng
 * "tuỳ điều kiện". Ngoại lệ NCC thắng quy tắc chung cùng loại (như bộ tính báo giá).
 */
export function peekRules(
  rules: readonly PricingRule[],
  subject: PeekRuleSubject,
  date: ISODate,
  seasons: PricingSeason[],
  segmentId?: Id,
): PeekRule[] {
  const ctx: RuleEvalContext = { segmentId: segmentId ?? '', totalPersons: 0, bookingDate: date, seasons };
  const out: PeekRule[] = [];
  for (const rule of rules) {
    if (!rule.enabled || !rule.serviceTypes.includes(subject.serviceType)) continue;
    if (!isWithin(date, rule.validFrom, rule.validTo)) continue;
    if (rule.source === 'exception' && rule.supplierId !== subject.supplierId) continue;
    const pending: RuleCondition[] = [];
    let ok = true;
    for (const c of rule.conditions) {
      if (QUOTE_DEPENDENT.has(c.attribute) || (c.attribute === 'segment' && !segmentId)) pending.push(c);
      else if (!conditionMatches(c, subject, date, ctx)) ok = false;
    }
    if (ok) out.push({ rule, pending });
  }
  const exceptionKinds = new Set(
    out.filter((r) => r.rule.source === 'exception' && !r.pending.length).map((r) => r.rule.kind),
  );
  return out
    .filter((r) => r.rule.source === 'exception' || !exceptionKinds.has(r.rule.kind))
    .sort((a, b) => SOURCE_ORDER[a.rule.source] - SOURCE_ORDER[b.rule.source]);
}
