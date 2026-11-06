import { now } from '@/lib/clock';
import { addDays } from '@/lib/dates';
import { MockError, byId, newId } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { computeQuotation } from '../utils/pricing';
import type { QuotationCalculation } from '../utils/pricing.types';
import type { Quotation, QuotationItem, QuotationTotalsSnapshot } from './quotation.types';

export function findQuote(db: MockDb, id: string): Quotation {
  return byId(db.quotations, id, 'báo giá');
}

/** Chỉ Nháp (chưa bị thay bởi bản sửa) mới sửa được. */
export function editableQuote(db: MockDb, id: string): Quotation {
  const quote = findQuote(db, id);
  if (quote.status !== 'draft' || quote.supersededById)
    throw new MockError('Báo giá chỉ đọc — không sửa được', 'read_only');
  return quote;
}

export function calculate(db: Readonly<MockDb>, quote: Quotation): QuotationCalculation {
  const ctx = buildPricingContext({
    rules: db.rules,
    exceptions: db.exceptions,
    sharedRules: db.sharedRules,
    seasons: db.seasons,
    onDate: quote.departureDate,
  });
  return computeQuotation(quote, ctx);
}

export function totalsSnapshot(calc: QuotationCalculation): QuotationTotalsSnapshot {
  const t = calc.totals;
  return {
    totalCostUsd: t.totalCostUsd,
    totalRevenueUsd: t.totalRevenueUsd,
    grossMarginUsd: t.grossMarginUsd,
    marginPct: t.marginPct,
    pricePerPaxUsd: t.pricePerPaxUsd,
    singleSupplementPerPaxUsd: t.singleSupplementPerPaxUsd,
    capturedAt: now(),
  };
}

/** Mã báo giá mới: BG-<năm>-<số 4 chữ số>. */
export function nextQuoteCode(db: MockDb): string {
  const n = mockStore.nextCounter(db, 'quotation');
  return `BG-${now().slice(0, 4)}-${String(n).padStart(4, '0')}`;
}

export function touch(quote: Quotation): Quotation {
  quote.updatedAt = now();
  return quote;
}

/** Ngày dùng của một ngày lịch trình. */
export function serviceDateOfDay(quote: Quotation, dayNo: number): string {
  return addDays(quote.departureDate, dayNo - 1);
}

/** Dòng báo giá từ một ô Kho giá — lưu snapshot giá vốn tại thời điểm thêm. */
export function itemFromRate(
  db: Readonly<MockDb>,
  entry: RateEntry,
  quote: Quotation,
  dayNo: number,
  sortOrder: number,
): QuotationItem {
  const item = db.serviceItems.find((i) => i.id === entry.serviceItemId);
  const persons = quote.pax + quote.groupFoc;
  const isHotel = entry.serviceType === 'hotel';
  const rooms = Math.ceil(persons / 2);
  const quantity = isHotel ? rooms : entry.serviceType === 'vehicle' ? 1 : persons;
  return {
    id: newId('qi'),
    dayNo,
    sortOrder,
    serviceType: entry.serviceType,
    source: 'repository',
    sourceCellId: entry.cellId,
    sheetId: entry.sheetId,
    supplierId: entry.supplierId,
    serviceItemId: entry.serviceItemId,
    supplierName: entry.supplierName,
    serviceName: entry.serviceName,
    serviceNameEn: item?.nameEn,
    serviceNameZh: item?.nameZh,
    starTierId: entry.starTierId,
    regionId: entry.regionId,
    vehicleRegionId: entry.vehicleRegionId,
    snapshot: {
      currency: entry.currency,
      net: entry.net,
      singleSupplement: entry.singleSupplement,
      focPolicy: entry.focPolicy,
      extraKmPrice: entry.extraKmPrice,
      validFrom: entry.validFrom,
      validTo: entry.validTo,
      contractCode: entry.contractCode,
      contractValidTo: entry.contractValidTo,
      segmentId: entry.segmentId,
      seasonId: entry.seasonId,
      sheetVersion: entry.sheetVersion,
      capturedAt: now(),
    },
    quantity,
    rooms: isHotel ? rooms : undefined,
    nights: isHotel ? 1 : undefined,
    focQty: null,
    quotedUnitUsd: null,
  };
}

/** Bản sao báo giá (nhân bản / bản sửa) với id dòng mới, giữ snapshot. */
export function cloneQuote(source: Quotation, patch: Partial<Quotation>): Quotation {
  const idMap = new Map<string, string>();
  const items = source.items.map((i) => {
    const id = newId('qi');
    idMap.set(i.id, id);
    return { ...structuredClone(i), id };
  });
  const stamp = now();
  return {
    ...structuredClone(source),
    id: newId('q'),
    items,
    ruleDecisions: source.ruleDecisions
      .filter((d) => idMap.has(d.itemId))
      .map((d) => ({ ...d, itemId: idMap.get(d.itemId) as string })),
    status: 'draft',
    sentAt: undefined,
    confirmedAt: undefined,
    cancelledAt: undefined,
    cancelReason: undefined,
    totalsSnapshot: undefined,
    supersededById: undefined,
    createdAt: stamp,
    updatedAt: stamp,
    ...patch,
  };
}
