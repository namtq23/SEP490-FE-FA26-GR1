import { now, today } from '@/lib/clock';
import { isWithin } from '@/lib/dates';
import type { MockDb } from '@/mocks/db.types';
import type { Id } from '@/types/common';
import { netPrice } from '@/features/price-sheets/utils/cell-price';
import type { PriceSheet } from '@/features/price-sheets/services/price-sheet.types';
import { verdictOf, weightedScore } from '@/features/surveys/utils/survey-score';
import { contractDaysLeft, contractStatus, pickCurrentContract } from '../utils/contract-status';
import { supplierScale } from '../utils/supplier-scale';
import type { PriceContract } from './contract.types';
import type { ContractView, ProfileNetPrices, SupplierProfile, SupplierSummary } from './supplier-view.types';

/** Dựng read-model NCC từ kho mock (giả lập phép nối phía backend). */

type Db = Readonly<MockDb>;

export function toContractView(contract: PriceContract): ContractView {
  const day = today();
  return { ...contract, status: contractStatus(contract, day), daysLeft: contractDaysLeft(contract, day) };
}

/** Bảng Đã duyệt quá ngày hiệu lực tính là Hết hiệu lực. */
const effectiveStatus = (s: PriceSheet) =>
  s.status === 'approved' && s.effectiveTo && s.effectiveTo < today() ? 'expired' : s.status;

export function summarize(db: Db, supplierId: Id): SupplierSummary {
  const supplier = db.suppliers.find((s) => s.id === supplierId)!;
  const contracts = db.contracts.filter((c) => c.supplierId === supplierId).map(toContractView);
  const contractCounts: SupplierSummary['contractCounts'] = {};
  contracts.forEach((c) => (contractCounts[c.status] = (contractCounts[c.status] ?? 0) + 1));
  const sheets = db.priceSheets.filter((s) => s.supplierId === supplierId);
  const sheetCounts: SupplierSummary['sheetCounts'] = {};
  sheets.forEach((s) => {
    const status = effectiveStatus(s);
    sheetCounts[status] = (sheetCounts[status] ?? 0) + 1;
  });
  const survey = db.surveys
    .filter((s) => s.supplierId === supplierId && s.status !== 'draft')
    .sort((a, b) => b.surveyDate.localeCompare(a.surveyDate))[0];
  const score = survey ? weightedScore(survey.scores, db.surveyCriteria) : null;
  const starTierName = supplier.hotel
    ? db.starTiers.find((t) => t.id === supplier.hotel?.starTierId)?.name
    : undefined;
  const items = db.serviceItems.filter((i) => i.supplierId === supplierId);
  const stamps = [
    supplier.updatedAt,
    ...contracts.map((c) => c.createdAt),
    ...sheets.map((s) => s.updatedAt),
  ];
  return {
    supplier,
    regionName: db.regions.find((r) => r.id === supplier.regionId)?.name ?? '',
    starTierName,
    scale: supplierScale(supplier.type, items, starTierName),
    currentContract: pickCurrentContract(contracts),
    contractCounts,
    sheetCounts,
    serviceCount: items.filter((i) => i.active).length,
    latestSurvey: survey
      ? { id: survey.id, date: survey.surveyDate, score, verdict: score === null ? null : verdictOf(score) }
      : null,
    // Mốc tương lai (HĐ ghi trước ngày hiệu lực) không tính là "cập nhật".
    lastActivityAt:
      stamps
        .filter((t) => t <= now())
        .sort()
        .at(-1) ?? supplier.updatedAt,
  };
}

/** Mục dịch vụ → các mùa có giá (bảng chưa hết hiệu lực), mới nhất trước. */
function itemSeasons(db: Db, supplierId: Id): Record<Id, string[]> {
  const out: Record<Id, string[]> = {};
  const sheets = db.priceSheets
    .filter((s) => s.supplierId === supplierId && effectiveStatus(s) !== 'expired')
    .map((s) => ({ s, season: db.seasons.find((x) => x.id === s.seasonId) }))
    .sort((a, b) => (a.season?.startDate ?? '').localeCompare(b.season?.startDate ?? ''));
  for (const { s, season } of sheets) {
    if (!season) continue;
    db.priceCells
      .filter((c) => c.sheetId === s.id && netPrice(c) !== null)
      .forEach((c) => {
        const list = (out[c.serviceItemId] ??= []);
        if (!list.includes(season.name)) list.push(season.name);
      });
  }
  return out;
}

/** Giá NET của phân khúc đầu tiên, từ bảng Đã duyệt của mùa đang/sắp áp dụng gần nhất. */
function netPrices(db: Db, supplierId: Id): ProfileNetPrices | null {
  const day = today();
  const segment = [...db.segments].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  const sheet = db.priceSheets
    .filter((s) => s.supplierId === supplierId && effectiveStatus(s) === 'approved')
    .map((s) => ({ s, season: db.seasons.find((x) => x.id === s.seasonId)! }))
    .filter((x) => x.season && x.season.endDate >= day)
    .sort((a, b) => a.season.startDate.localeCompare(b.season.startDate) || b.s.version - a.s.version)[0];
  if (!sheet || !segment) return null;
  const byItem: Record<Id, number> = {};
  db.priceCells
    .filter((c) => c.sheetId === sheet.s.id && c.segmentId === segment.id)
    .forEach((c) => {
      const net = netPrice(c);
      if (net !== null) byItem[c.serviceItemId] = net;
    });
  return { seasonName: sheet.season.name, segmentName: segment.name, currency: sheet.s.currency, byItem };
}

export function toProfile(db: Db, supplierId: Id): SupplierProfile {
  const summary = summarize(db, supplierId);
  const day = today();
  return {
    ...summary,
    items: db.serviceItems
      .filter((i) => i.supplierId === supplierId)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    contracts: db.contracts
      .filter((c) => c.supplierId === supplierId)
      .map(toContractView)
      .sort((a, b) => b.validTo.localeCompare(a.validTo)),
    createdByName: db.users.find((u) => u.id === summary.supplier.createdBy)?.name ?? '',
    itemSeasons: itemSeasons(db, supplierId),
    netPrices: netPrices(db, supplierId),
    activeExceptions: db.exceptions
      .filter(
        (e) => e.supplierId === supplierId && e.status === 'active' && isWithin(day, e.validFrom, e.validTo),
      )
      .map((e) => e.name),
  };
}
