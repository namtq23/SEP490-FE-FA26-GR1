import { now, today } from '@/lib/clock';
import { intersectRange } from '@/lib/dates';
import { approverIds, logAudit, notify, userName } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { contractStatus } from '@/features/suppliers/utils/contract-status';
import { canSubmitPriceSheetDirect } from '@/lib/permissions';
import { canSubmitSheet, isSheetEditable } from '../utils/sheet-status';
import { sheetProgress } from '../utils/sheet-progress';
import type { PriceSheetService } from './price-sheet.service';
import type { PriceSheet } from './price-sheet.types';
import { addHistory, applyPatch, sheetLabel } from './price-sheet-cells.mock';
import { logManualEdits } from './price-sheet-history.mock';
import { activeItemIds, addendumLabel, toDetail, toRow, withEffectiveStatus } from './price-sheet-views.mock';

export const priceSheetMock: PriceSheetService = {
  saveContractFile: (sheetId, file) =>
    respond(() =>
      mockStore.write(['contracts'], (db) => {
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        if (!isSheetEditable(sheet.status)) throw new MockError('Bảng giá đang khoá', 'locked');
        const contract = byId(db.contracts, sheet.contractId, 'hợp đồng');
        contract.file = file ?? undefined;
        contract.documentUrl = file?.url ?? null;
        return sheet;
      }),
    ),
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
      mockStore.write(['priceSheets', 'approvalHistory', 'contracts'], (db) => {
        const actor = requireActor(db);
        const supplier = byId(db.suppliers, input.supplierId, 'nhà cung cấp');
        const contract = byId(db.contracts, input.contractId, 'hợp đồng');
        if (contract.supplierId !== supplier.id) throw new MockError('Hợp đồng không thuộc nhà cung cấp này');
        if (contractStatus(contract, today()) === 'expired')
          throw new MockError(`HĐ ${contract.code} đã hết hạn`);
        // Phụ lục offer: bảng giá gắn vào phụ lục của chính HĐ nguyên tắc, không tạo HĐ mới (BE-PRC-29).
        if (input.addendumId) {
          const addendum = byId(db.contractAddenda, input.addendumId, 'phụ lục');
          if (addendum.contractId !== contract.id) throw new MockError('Phụ lục không thuộc hợp đồng này');
          if (!db.contractKinds.find((k) => k.code === addendum.kind)?.isAddendum)
            throw new MockError(`Phụ lục ${addendum.number} không phải loại phụ lục`);
        }
        const existing = db.priceSheets.find(
          (s) =>
            s.contractId === input.contractId &&
            (s.addendumId ?? undefined) === (input.addendumId ?? undefined) &&
            s.seasonId === input.seasonId &&
            s.status !== 'expired',
        );
        if (existing)
          throw new MockError(
            input.addendumId
              ? 'Mùa này đã có bảng giá cho phụ lục — mở bảng đã có'
              : 'Mùa này đã có bảng giá cho HĐ — mở bảng đã có',
            'exists',
          );
        const stamp = now();
        if (input.contractFile !== undefined) {
          contract.file = input.contractFile ?? undefined;
          contract.documentUrl = input.contractFile?.url ?? null;
        }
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
        // Sao chép giá chỉ lấy được nguồn trong cùng NCC (kể cả khi client tự gửi sheetId khác).
        if (meta.sourceSheetId) {
          const source = byId(db.priceSheets, meta.sourceSheetId, 'bảng giá nguồn');
          if (source.supplierId !== sheet.supplierId)
            throw new MockError('Chỉ sao chép được bảng giá của cùng nhà cung cấp', 'conflict');
        }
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
  saveFile: (sheetId, file) =>
    respond(() =>
      mockStore.write(['priceSheets'], (db) => {
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        if (!isSheetEditable(sheet.status))
          throw new MockError('Bảng giá đang khoá — không đổi file được', 'locked');
        sheet.file = file ?? undefined;
        sheet.updatedAt = now();
        return sheet;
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
        const stamp = now();
        Object.assign(sheet, {
          status: 'pending',
          submittedBy: actor.id,
          submittedAt: stamp,
          updatedAt: stamp,
        });
        addHistory(db, {
          sheetId,
          action: resubmit ? 'resubmitted' : 'submitted',
          actorId: actor.id,
          cellCount: progress.filled,
        });
        // Gửi thẳng: duyệt luôn, hiệu lực lấy trọn giao HĐ x mùa — không ai phải mở hàng đợi duyệt.
        if (canSubmitPriceSheetDirect(actor, null)) {
          const season = byId(db.seasons, sheet.seasonId, 'mùa');
          const range = intersectRange(
            contract.validFrom,
            contract.validTo,
            season.startDate,
            season.endDate,
          );
          if (!range) throw new MockError('HĐ và mùa không giao nhau — không duyệt được');
          db.priceSheets
            .filter(
              (s) =>
                s.id !== sheet.id &&
                s.contractId === sheet.contractId &&
                s.seasonId === sheet.seasonId &&
                s.status === 'approved',
            )
            .forEach((old) => Object.assign(old, { status: 'expired', updatedAt: stamp }));
          Object.assign(sheet, {
            status: 'approved',
            approvedBy: actor.id,
            approvedAt: stamp,
            effectiveFrom: range.from,
            effectiveTo: range.to,
            approvalNote: 'Bảng giá nhà hàng được duyệt ngay khi gửi',
            returnInfo: undefined,
          });
          addHistory(db, {
            sheetId,
            action: 'approved',
            actorId: actor.id,
            note: 'Bảng giá nhà hàng được duyệt ngay khi gửi',
            effectiveFrom: range.from,
            effectiveTo: range.to,
          });
          return sheet;
        }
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
          // Version mới vẫn thuộc đúng phụ lục offer của bản cũ.
          addendumId: source.addendumId,
          seasonId: source.seasonId,
          serviceType: source.serviceType,
          currency: source.currency,
          version: source.version + 1,
          status: 'draft',
          previousVersionId: source.id,
          // Phiên bản mới nhập lại trên cùng file NCC gửi về nên kế thừa file của bản cũ.
          file: source.file,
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
            contractId: s.contractId,
            contractCode: db.contracts.find((c) => c.id === s.contractId)?.code ?? '',
            addendumLabel: addendumLabel(db, s.addendumId),
            version: s.version,
            status: withEffectiveStatus(s).status,
            cellCount: db.priceCells.filter((c) => c.sheetId === s.id).length,
          }));
      }),
    ),
  listAddendumSheets: (contractId) =>
    respond(() =>
      mockStore.read((db) => {
        const addenda = db.contractAddenda.filter((a) => a.contractId === contractId);
        return db.priceSheets
          .filter((s) => s.addendumId && addenda.some((a) => a.id === s.addendumId))
          .map((s) => {
            const a = addenda.find((x) => x.id === s.addendumId)!;
            return {
              sheetId: s.id,
              seasonId: s.seasonId,
              seasonName: db.seasons.find((x) => x.id === s.seasonId)?.name ?? '',
              version: s.version,
              addendumId: a.id,
              addendumNumber: a.number,
              addendumKind: a.kind,
              addendumVersion: a.version,
              validFrom: a.validFrom,
              validTo: a.validTo,
              status: withEffectiveStatus(s).status,
              cellCount: db.priceCells.filter((c) => c.sheetId === s.id).length,
            };
          })
          .sort((x, y) => y.addendumVersion - x.addendumVersion || x.seasonName.localeCompare(y.seasonName));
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
