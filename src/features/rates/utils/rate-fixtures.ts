import type { RateEntry } from '../services/rate.types';

/** Ô Kho giá mẫu cho test (khách sạn Đà Nẵng, Đông Á, Thu–Đông 2026, còn hiệu lực). */
export function rateEntry(cellId: string, net: number, extra: Partial<RateEntry> = {}): RateEntry {
  return {
    cellId,
    sheetId: 'sh-1',
    sheetVersion: 1,
    supplierId: 'sup-a',
    supplierName: 'NCC A',
    serviceItemId: `svc-${cellId}`,
    serviceCode: 'DLX',
    serviceName: 'Deluxe',
    serviceType: 'hotel',
    regionId: 'rg-dn',
    segmentId: 'seg-ea',
    seasonId: 'ss-td26',
    contractId: 'ct',
    contractCode: 'CT-1',
    contractValidTo: '2027-09-30',
    currency: 'VND',
    net,
    commonPrice: net,
    offerPrice: null,
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: null,
    validFrom: '2026-10-01',
    validTo: '2026-12-19',
    validity: 'valid',
    ...extra,
  };
}
