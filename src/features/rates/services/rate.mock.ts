import { today } from '@/lib/clock';
import { respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import { netPrice } from '@/features/price-sheets/utils/cell-price';
import { addendumLabel, withEffectiveStatus } from '@/features/price-sheets/services/price-sheet-views.mock';
import { rateValidity } from '../utils/rate-validity';
import type { RateService } from './rate.service';
import type { RateEntry } from './rate.types';

/** Nối ô giá của bảng Đã duyệt/Hết hiệu lực với NCC, mục dịch vụ, HĐ. */
export function buildRateEntries(db: Readonly<MockDb>, useDate: string): RateEntry[] {
  const out: RateEntry[] = [];
  for (const sheet of db.priceSheets) {
    if (
      !(sheet.status === 'approved' || sheet.status === 'expired') ||
      !sheet.effectiveFrom ||
      !sheet.effectiveTo
    )
      continue;
    // Phiên bản đã bị thay (có bản mới hơn cùng HĐ × mùa) chỉ còn trong lịch sử phiên bản.
    const superseded = db.priceSheets.some(
      (s) =>
        s.contractId === sheet.contractId &&
        s.seasonId === sheet.seasonId &&
        s.version > sheet.version &&
        (s.status === 'approved' || s.status === 'expired'),
    );
    if (superseded) continue;
    const supplier = db.suppliers.find((s) => s.id === sheet.supplierId);
    const contract = db.contracts.find((c) => c.id === sheet.contractId);
    if (!supplier || !contract) continue;
    for (const cell of db.priceCells.filter((c) => c.sheetId === sheet.id)) {
      const net = netPrice(cell);
      const item = db.serviceItems.find((i) => i.id === cell.serviceItemId);
      if (net === null || !item) continue;
      out.push({
        cellId: cell.id,
        sheetId: sheet.id,
        sheetVersion: sheet.version,
        supplierId: supplier.id,
        supplierName: supplier.name,
        serviceItemId: item.id,
        serviceCode: item.code,
        serviceName: item.name,
        serviceType: item.type,
        regionId: supplier.regionId,
        vehicleRegionId: supplier.vehicleRegionId,
        starTierId: supplier.hotel?.starTierId,
        segmentId: cell.segmentId,
        seasonId: sheet.seasonId,
        contractId: contract.id,
        contractCode: contract.code,
        contractValidTo: contract.validTo,
        currency: cell.currency,
        net,
        commonPrice: cell.commonPrice,
        offerPrice: cell.offerPrice,
        singleSupplement: cell.singleSupplement,
        focPolicy: cell.focPolicy,
        extraKmPrice: cell.extraKmPrice,
        validFrom: sheet.effectiveFrom,
        validTo: sheet.effectiveTo,
        validity: rateValidity(sheet.effectiveFrom, sheet.effectiveTo, useDate),
      });
    }
  }
  return out;
}

export const rateMock: RateService = {
  search: (query = {}) =>
    respond(() =>
      mockStore.read((db) => {
        const useDate = query.useDate || today();
        const q = query.search?.trim().toLowerCase();
        return buildRateEntries(db, useDate)
          .filter((e) => !query.serviceType || e.serviceType === query.serviceType)
          .filter((e) => !query.regionId || e.regionId === query.regionId)
          .filter((e) => !query.segmentId || e.segmentId === query.segmentId)
          .filter((e) => !query.supplierId || e.supplierId === query.supplierId)
          .filter(
            (e) => !query.starTierIds?.length || (e.starTierId && query.starTierIds.includes(e.starTierId)),
          )
          .filter((e) => ((query.onlyValid ?? true) ? e.validity === 'valid' : true))
          .filter(
            (e) => !q || `${e.supplierName} ${e.serviceName} ${e.serviceCode}`.toLowerCase().includes(q),
          )
          .sort(
            (a, b) =>
              a.supplierName.localeCompare(b.supplierName, 'vi') ||
              a.serviceName.localeCompare(b.serviceName, 'vi'),
          );
      }),
    ),
  getEntries: (cellIds, useDate) =>
    respond(() =>
      mockStore.read((db) =>
        buildRateEntries(db, useDate || today()).filter((e) => cellIds.includes(e.cellId)),
      ),
    ),
  itemRates: (serviceItemIds, useDate) =>
    respond(() =>
      mockStore.read((db) =>
        buildRateEntries(db, useDate || today()).filter((e) => serviceItemIds.includes(e.serviceItemId)),
      ),
    ),
  versions: (supplierId) =>
    respond(() =>
      mockStore.read((db) =>
        db.priceSheets
          .filter((s) => s.supplierId === supplierId)
          .map(withEffectiveStatus)
          .map((s) => ({
            sheetId: s.id,
            seasonId: s.seasonId,
            version: s.version,
            status: s.status,
            effectiveFrom: s.effectiveFrom,
            effectiveTo: s.effectiveTo,
            approvedBy: s.approvedBy,
            approvedAt: s.approvedAt,
            seasonName: db.seasons.find((x) => x.id === s.seasonId)?.name,
            contractCode: db.contracts.find((c) => c.id === s.contractId)?.code,
            addendumLabel: addendumLabel(db, s.addendumId),
            approvedByName: db.users.find((u) => u.id === s.approvedBy)?.name,
            superseded: db.priceSheets.some(
              (o) =>
                o.contractId === s.contractId &&
                (o.addendumId ?? undefined) === (s.addendumId ?? undefined) &&
                o.seasonId === s.seasonId &&
                o.version > s.version &&
                (o.status === 'approved' || o.status === 'expired'),
            ),
          }))
          .sort(
            (a, b) =>
              (b.effectiveFrom ?? '9999').localeCompare(a.effectiveFrom ?? '9999') || b.version - a.version,
          ),
      ),
    ),
};
