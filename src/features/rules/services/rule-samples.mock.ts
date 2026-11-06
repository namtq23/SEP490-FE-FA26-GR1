import { addDays } from '@/lib/dates';
import { round2, toUsd } from '@/lib/money';
import type { MockDb } from '@/mocks/db.types';
import { SAMPLE_EXCHANGE_RATE } from '../utils/rule-example';
import type { RuleSample } from './rule-sample.types';

const SAMPLE_SEGMENT = 'seg-east-asia';

/** Dòng mẫu từ báo giá gần nhất (mỗi dịch vụ một dòng), rồi bù khách sạn chưa có bằng ô giá của bảng giá. */
export function ruleSamples(db: Readonly<MockDb>): RuleSample[] {
  const out = new Map<string, RuleSample>();
  const suppliers = new Map(db.suppliers.map((s) => [s.id, s]));
  const quotes = db.quotations
    .filter((q) => !q.supersededById)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  for (const q of quotes) {
    for (const item of q.items) {
      if (!item.supplierId || !item.serviceItemId) continue;
      const key = `${item.supplierId}:${item.serviceItemId}`;
      if (out.has(key)) continue;
      const supplier = suppliers.get(item.supplierId);
      out.set(key, {
        key,
        supplierId: item.supplierId,
        supplierName: supplier?.name ?? item.supplierName,
        serviceName: item.serviceName,
        serviceType: item.serviceType,
        starTierId: item.starTierId ?? supplier?.hotel?.starTierId,
        regionId: item.regionId ?? supplier?.regionId,
        vehicleRegionId: item.vehicleRegionId ?? supplier?.vehicleRegionId,
        unitUsd: round2(toUsd(item.snapshot.net, item.snapshot.currency, q.exchangeRate)),
        useDate: addDays(q.departureDate, item.dayNo - 1),
        quoteId: q.id,
        segmentId: q.segmentId,
        groupSize: q.pax + q.groupFoc,
        nights: q.nights,
      });
    }
  }

  const sampledSuppliers = new Set([...out.values()].map((s) => s.supplierId));
  const seasons = new Map(db.seasons.map((s) => [s.id, s]));
  for (const supplier of db.suppliers) {
    if (supplier.type !== 'hotel' || supplier.status !== 'active' || sampledSuppliers.has(supplier.id))
      continue;
    // Ưu tiên bảng Đã duyệt/Hết hiệu lực (mùa mới nhất); không có thì lấy bảng bất kỳ — chỉ để minh hoạ ví dụ.
    const rank = (status: string) => (status === 'approved' || status === 'expired' ? 0 : 1);
    const sheets = db.priceSheets
      .filter((s) => s.supplierId === supplier.id)
      .sort(
        (a, b) =>
          rank(a.status) - rank(b.status) ||
          (seasons.get(b.seasonId)?.startDate ?? '').localeCompare(seasons.get(a.seasonId)?.startDate ?? ''),
      );
    const item = db.serviceItems
      .filter((i) => i.supplierId === supplier.id && i.active)
      .sort((a, b) => a.sortOrder - b.sortOrder)[0];
    if (!item) continue;
    const cell = sheets
      .map((sh) =>
        db.priceCells.find(
          (c) => c.sheetId === sh.id && c.serviceItemId === item.id && c.segmentId === SAMPLE_SEGMENT,
        ),
      )
      .find((c) => c && (c.offerPrice ?? c.commonPrice));
    if (!cell) continue;
    const net = cell.offerPrice ?? cell.commonPrice ?? 0;
    out.set(`${supplier.id}:${item.id}`, {
      key: `${supplier.id}:${item.id}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      serviceName: item.name,
      serviceType: 'hotel',
      starTierId: supplier.hotel?.starTierId,
      regionId: supplier.regionId,
      unitUsd: round2(toUsd(net, cell.currency, SAMPLE_EXCHANGE_RATE)),
      segmentId: SAMPLE_SEGMENT,
      groupSize: 21,
      nights: 4,
    });
  }
  return [...out.values()];
}
