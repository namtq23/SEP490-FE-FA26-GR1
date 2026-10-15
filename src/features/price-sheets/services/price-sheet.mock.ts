import { now, today } from '@/lib/clock';
import { approverIds, logAudit, notify, userName } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { contractStatus } from '@/features/suppliers/utils/contract-status';
import { canSubmitSheet, isSheetEditable } from '../utils/sheet-status';
import { sheetProgress } from '../utils/sheet-progress';
import type { PriceSheetService } from './price-sheet.service';
import type { PriceSheet } from './price-sheet.types';
import { addHistory, applyPatch, sheetLabel } from './price-sheet-cells.mock';
import { logManualEdits } from './price-sheet-history.mock';
import { activeItemIds, toDetail, toRow, withEffectiveStatus } from './price-sheet-views.mock';

export const priceSheetMock: PriceSheetService = {
  list: (filter = {}) =>
    respond(() =>
      mockStore.read((db) => {
        const q = filter.search?.trim().toLowerCase();
        return db.priceSheets
          .map((s) => toRow(db, s))
          .filter((r) => !filter.status || r.sheet.status === filter.status)
          .filter((r) => !filter.serviceType || r.sheet.serviceType === filter.serviceType)
          .filter((r) => !filter.seasonId || r.sheet.seasonId === filter.seasonId)
          .filter((r) => !filter.supplierId || r.sheet.supplierId === filter.supplierId)
          .filter(
            (r) => !q || `${r.supplierName} ${r.contractCode} ${r.seasonName}`.toLowerCase().includes(q),
          )
          .sort((a, b) => b.sheet.updatedAt.localeCompare(a.sheet.updatedAt));
      }),
    ),
  get: (id) => respond(() => mockStore.read((db) => toDetail(db, byId(db.priceSheets, id, 'bảng giá')))),
  create: (input) =>
    respond(() =>
      mockStore.write(['priceSheets', 'approvalHistory'], (db) => {
        const actor = requireActor(db);
        const supplier = byId(db.suppliers, input.supplierId, 'nhà cung cấp');
        const contract = byId(db.contracts, input.contractId, 'hợp đồng');
        if (contract.supplierId !== supplier.id) throw new MockError('Hợp đồng không thuộc nhà cung cấp này');
        if (contractStatus(contract, today()) === 'expired')
          throw new MockError(`HĐ ${contract.code} đã hết hạn`);
        const existing = db.priceSheets.find(
          (s) => s.contractId === input.contractId && s.seasonId === input.seasonId && s.status !== 'expired',
        );
        if (existing) throw new MockError('Mùa này đã có bảng giá cho HĐ — mở bảng đã có', 'exists');
        const stamp = now();
        const sheet: PriceSheet = {
          id: newId('sh'),
          ...input,
          serviceType: supplier.type,
          currency: supplier.type === 'restaurant' || supplier.type === 'visa' ? 'USD' : 'VND',
          version: 1,
          status: 'draft',
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.priceSheets.push(sheet);
        addHistory(db, { sheetId: sheet.id, action: 'created', actorId: actor.id });
        return sheet;
      }),
    ),
  saveCells: (sheetId, patches, meta = { action: 'edited' }) =>
    respond(() =>
      mockStore.write(['priceCells', 'priceSheets', 'approvalHistory'], (db) => {
        const actor = requireActor(db);
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        if (!isSheetEditable(sheet.status))
          throw new MockError('Bảng giá đang khoá — không sửa được', 'locked');
        const cells = patches.map((p) => applyPatch(db, sheet, p));
        sheet.updatedAt = now();
        if (meta.action === 'edited') {
          logManualEdits(
            db,
            sheetId,
            actor.id,
            patches.map((p) => `${p.serviceItemId}:${p.segmentId}`),
          );
        } else {
          addHistory(db, {
            sheetId,
            action: meta.action,
            actorId: actor.id,
            cellCount: cells.length,
            sourceSeasonId: meta.sourceSeasonId,
            percent: meta.percent,
          });
        }
        return cells;
      }),
    ),
  submit: (sheetId) =>
    respond(() =>
      mockStore.write(['priceSheets', 'approvalHistory', 'notifications'], (db) => {
        const actor = requireActor(db);
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        const contract = byId(db.contracts, sheet.contractId, 'hợp đồng');
        const progress = sheetProgress(
          db.priceCells.filter((c) => c.sheetId === sheetId),
          activeItemIds(db, sheet.supplierId),
          db.segments.map((s) => s.id),
        );
        const check = canSubmitSheet(sheet, progress, contractStatus(contract, today()), contract.code);
        if (!check.ok) throw new MockError(check.reason, 'cannot_submit');
        const resubmit = sheet.status === 'returned';
        Object.assign(sheet, {
          status: 'pending',
          submittedBy: actor.id,
          submittedAt: now(),
          updatedAt: now(),
        });
        addHistory(db, {
          sheetId,
          action: resubmit ? 'resubmitted' : 'submitted',
          actorId: actor.id,
          cellCount: progress.filled,
        });
        notify(db, approverIds(db, sheet.serviceType), {
          kind: 'sheet_submitted',
          title: `${userName(db, actor.id)} gửi duyệt bảng giá ${sheetLabel(db, sheet)}`,
          actorId: actor.id,
          link: `/approvals/${sheet.id}`,
        });
        return sheet;
      }),
    ),
  createNewVersion: (sheetId) =>
    respond(() =>
      mockStore.write(['priceSheets', 'priceCells', 'approvalHistory', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const source = byId(db.priceSheets, sheetId, 'bảng giá');
        if (source.status !== 'approved') throw new MockError('Chỉ tạo phiên bản mới từ bảng Đã duyệt');
        const openDraft = db.priceSheets.find(
          (s) => s.previousVersionId === source.id && s.status !== 'expired',
        );
        if (openDraft) throw new MockError('Đã có phiên bản mới đang soạn', 'exists');
        const stamp = now();
        const sheet: PriceSheet = {
          id: newId('sh'),
          supplierId: source.supplierId,
          contractId: source.contractId,
          seasonId: source.seasonId,
          serviceType: source.serviceType,
          currency: source.currency,
          version: source.version + 1,
          status: 'draft',
          previousVersionId: source.id,
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.priceSheets.push(sheet);
        db.priceCells
          .filter((c) => c.sheetId === source.id)
          .forEach((c) => db.priceCells.push({ ...c, id: newId('cell'), sheetId: sheet.id }));
        addHistory(db, {
          sheetId: sheet.id,
          action: 'new_version',
          actorId: actor.id,
          note: `Từ v${source.version}`,
        });
        logAudit(db, {
          actorId: actor.id,
          area: 'price_sheets',
          action: 'tạo phiên bản mới',
          target: sheetLabel(db, sheet),
          after: `v${sheet.version}`,
        });
        return sheet;
      }),
    ),
  listCopySources: (sheetId) =>
    respond(() =>
      mockStore.read((db) => {
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        return db.priceSheets
          .filter((s) => s.supplierId === sheet.supplierId && s.id !== sheet.id && s.status !== 'draft')
          .map((s) => ({
            sheetId: s.id,
            seasonId: s.seasonId,
            seasonName: db.seasons.find((x) => x.id === s.seasonId)?.name ?? '',
            version: s.version,
            status: withEffectiveStatus(s).status,
            cellCount: db.priceCells.filter((c) => c.sheetId === s.id).length,
          }));
      }),
    ),
  getSourceCells: (sheetId) =>
    respond(() => mockStore.read((db) => db.priceCells.filter((c) => c.sheetId === sheetId))),
  history: (sheetId) =>
    respond(() =>
      mockStore.read((db) =>
        db.approvalHistory.filter((h) => h.sheetId === sheetId).sort((a, b) => b.at.localeCompare(a.at)),
      ),
    ),
};
