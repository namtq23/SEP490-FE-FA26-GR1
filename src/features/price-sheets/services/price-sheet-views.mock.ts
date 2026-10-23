import { today } from '@/lib/clock';
import type { MockDb } from '@/mocks/db.types';
import type { Id } from '@/types/common';
import { toContractView } from '@/features/suppliers/services/supplier-views.mock';
import { sheetProgress } from '../utils/sheet-progress';
import type { PriceSheetDetail, PriceSheetRow } from './price-sheet-view.types';
import type { PriceSheet } from './price-sheet.types';

/** Bảng Đã duyệt quá ngày hiệu lực hiển thị "Hết hiệu lực" (tính theo hôm nay). */
export function withEffectiveStatus(sheet: PriceSheet): PriceSheet {
  if (sheet.status === 'approved' && sheet.effectiveTo && sheet.effectiveTo < today()) {
    return { ...sheet, status: 'expired' };
  }
  return sheet;
}

export function activeItemIds(db: Readonly<MockDb>, supplierId: Id): Id[] {
  return db.serviceItems
    .filter((i) => i.supplierId === supplierId && i.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((i) => i.id);
}

export function toRow(db: Readonly<MockDb>, raw: PriceSheet): PriceSheetRow {
  const sheet = withEffectiveStatus(raw);
  const supplier = db.suppliers.find((s) => s.id === sheet.supplierId)!;
  const contract = db.contracts.find((c) => c.id === sheet.contractId)!;
  const progress = sheetProgress(
    db.priceCells.filter((c) => c.sheetId === sheet.id),
    activeItemIds(db, sheet.supplierId),
    db.segments.map((s) => s.id),
  );
  return {
    sheet,
    supplierName: supplier.name,
    supplierCode: supplier.code,
    regionId: supplier.regionId,
    contractCode: contract.code,
    contractStatus: toContractView(contract).status,
    addendumLabel: addendumLabel(db, sheet.addendumId),
    seasonName: db.seasons.find((s) => s.id === sheet.seasonId)?.name ?? '',
    progress: { filled: progress.filled, total: progress.total },
  };
}

/** Bảng mùa liền trước của cùng NCC (để gắn cờ lệch >20%). */
export function previousSheet(db: Readonly<MockDb>, sheet: PriceSheet): PriceSheet | undefined {
  const season = db.seasons.find((s) => s.id === sheet.seasonId);
  if (!season) return undefined;
  return db.priceSheets
    .filter((s) => s.supplierId === sheet.supplierId && s.id !== sheet.id)
    .filter((s) => s.status === 'approved' || s.status === 'expired')
    .map((s) => ({ s, season: db.seasons.find((x) => x.id === s.seasonId) }))
    .filter((x) => x.season && x.season.endDate < season.startDate)
    .sort((a, b) => b.season!.endDate.localeCompare(a.season!.endDate) || b.s.version - a.s.version)[0]?.s;
}

/** Tên người cho lịch sử thao tác và banner (id → họ tên). */
export function peopleOf(db: Readonly<MockDb>, ids: (Id | undefined)[]): Record<Id, string> {
  const out: Record<Id, string> = { system: 'Hệ thống' };
  for (const id of ids) {
    if (!id || out[id]) continue;
    const user = db.users.find((u) => u.id === id);
    if (user) out[id] = user.name;
  }
  return out;
}

/** `PL-02 · v3` — nhãn nhận ra bảng giá thuộc đợt offer nào của HĐ nguyên tắc. */
export function addendumLabel(db: Readonly<MockDb>, addendumId?: Id): string | undefined {
  const a = addendumId ? db.contractAddenda.find((x) => x.id === addendumId) : undefined;
  return a ? `${a.number} · v${a.version}` : undefined;
}

export function toDetail(db: Readonly<MockDb>, raw: PriceSheet): PriceSheetDetail {
  const sheet = withEffectiveStatus(raw);
  const history = db.approvalHistory
    .filter((h) => h.sheetId === sheet.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const prev = previousSheet(db, sheet);
  const prevSeason = prev && db.seasons.find((s) => s.id === prev.seasonId);
  const itemIds = new Set(activeItemIds(db, sheet.supplierId));
  return {
    sheet,
    supplier: db.suppliers.find((s) => s.id === sheet.supplierId)!,
    contract: toContractView(db.contracts.find((c) => c.id === sheet.contractId)!),
    addendum: db.contractAddenda.find((a) => a.id === sheet.addendumId),
    season: db.seasons.find((s) => s.id === sheet.seasonId)!,
    items: db.serviceItems.filter((i) => itemIds.has(i.id)).sort((a, b) => a.sortOrder - b.sortOrder),
    segments: [...db.segments].sort((a, b) => a.sortOrder - b.sortOrder),
    cells: db.priceCells.filter((c) => c.sheetId === sheet.id),
    previous:
      prev && prevSeason
        ? {
            sheet: withEffectiveStatus(prev),
            season: prevSeason,
            cells: db.priceCells.filter((c) => c.sheetId === prev.id),
          }
        : null,
    history,
    people: peopleOf(db, [
      sheet.createdBy,
      sheet.submittedBy,
      sheet.approvedBy,
      sheet.returnInfo?.by,
      ...history.map((h) => h.actorId),
    ]),
  };
}
