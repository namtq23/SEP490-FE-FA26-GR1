import { now } from '@/lib/clock';
import { intersectRange } from '@/lib/dates';
import { formatDateRange } from '@/lib/format';
import { logAudit, notify, userName } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import { toDetail, toRow } from '@/features/price-sheets/services/price-sheet-views.mock';
import { buildCellFlags, countConflicts } from '@/features/price-sheets/utils/cell-flags';
import { RETURN_REASON_LABELS, type PriceSheet } from '@/features/price-sheets/services/price-sheet.types';
import type { ApprovalService } from './approval.service';

function label(db: MockDb, sheet: PriceSheet): string {
  const supplier = db.suppliers.find((s) => s.id === sheet.supplierId)?.name ?? '';
  const season = db.seasons.find((s) => s.id === sheet.seasonId)?.name ?? '';
  return `${supplier} — ${season}`;
}

function pendingSheet(db: MockDb, sheetId: string): PriceSheet {
  const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
  if (sheet.status !== 'pending') throw new MockError('Bảng giá không ở trạng thái Chờ duyệt', 'not_pending');
  return sheet;
}

export const approvalMock: ApprovalService = {
  queue: (filter = {}) =>
    respond(() =>
      mockStore.read((db) =>
        db.priceSheets
          .filter((s) => s.status === 'pending')
          .filter((s) => !filter.serviceTypes || filter.serviceTypes.includes(s.serviceType))
          .sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''))
          .map((s) => {
            const detail = toDetail(db, s);
            const flags = buildCellFlags(detail.cells, detail.previous?.cells ?? []);
            return {
              ...toRow(db, s),
              submitterName: detail.people[s.submittedBy ?? s.createdBy] ?? '',
              conflictCount: countConflicts(flags),
            };
          }),
      ),
    ),
  approve: (sheetId, input) =>
    respond(() =>
      mockStore.write(['priceSheets', 'approvalHistory', 'notifications', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const sheet = pendingSheet(db, sheetId);
        const contract = byId(db.contracts, sheet.contractId, 'hợp đồng');
        const season = byId(db.seasons, sheet.seasonId, 'mùa');
        const range = intersectRange(contract.validFrom, contract.validTo, season.startDate, season.endDate);
        if (!range) throw new MockError('HĐ và mùa không giao nhau — không duyệt được');
        if (
          input.effectiveFrom < range.from ||
          input.effectiveTo > range.to ||
          input.effectiveTo < input.effectiveFrom
        ) {
          throw new MockError(`Hiệu lực phải nằm trong ${formatDateRange(range.from, range.to)} (HĐ ∩ mùa)`);
        }
        // Phiên bản cũ cùng HĐ × mùa thôi hiệu lực từ ngày bản mới bắt đầu.
        db.priceSheets
          .filter(
            (s) =>
              s.id !== sheet.id &&
              s.contractId === sheet.contractId &&
              s.seasonId === sheet.seasonId &&
              s.status === 'approved',
          )
          .forEach((old) => Object.assign(old, { status: 'expired', updatedAt: now() }));
        const stamp = now();
        Object.assign(sheet, {
          status: 'approved',
          approvedBy: actor.id,
          approvedAt: stamp,
          effectiveFrom: input.effectiveFrom,
          effectiveTo: input.effectiveTo,
          approvalNote: input.note,
          returnInfo: undefined,
          updatedAt: stamp,
        });
        db.approvalHistory.push({
          id: newId('ah'),
          sheetId,
          action: 'approved',
          actorId: actor.id,
          at: stamp,
          note: input.note,
          effectiveFrom: input.effectiveFrom,
          effectiveTo: input.effectiveTo,
        });
        notify(db, [sheet.submittedBy ?? sheet.createdBy], {
          kind: 'sheet_approved',
          title: `${userName(db, actor.id)} duyệt bảng giá ${label(db, sheet)}`,
          actorId: actor.id,
          link: `/price-sheets/${sheet.id}`,
        });
        logAudit(db, {
          actorId: actor.id,
          area: 'price_sheets',
          action: 'duyệt bảng giá',
          target: label(db, sheet),
          before: 'Chờ duyệt',
          after: 'Đã duyệt',
        });
        return sheet;
      }),
    ),
  returnSheet: (sheetId, input) =>
    respond(() =>
      mockStore.write(['priceSheets', 'approvalHistory', 'notifications', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (!input.note.trim()) throw new MockError('Nhập ghi chú lý do trả về');
        const sheet = pendingSheet(db, sheetId);
        const stamp = now();
        Object.assign(sheet, {
          status: 'returned',
          returnInfo: { ...input, by: actor.id, at: stamp },
          updatedAt: stamp,
        });
        db.approvalHistory.push({
          id: newId('ah'),
          sheetId,
          action: 'returned',
          actorId: actor.id,
          at: stamp,
          reason: input.reason,
          note: input.note,
          cellCount: input.flaggedCellIds.length,
        });
        notify(db, [sheet.submittedBy ?? sheet.createdBy], {
          kind: 'sheet_returned',
          title: `${userName(db, actor.id)} trả về bảng giá ${label(db, sheet)}: ${RETURN_REASON_LABELS[input.reason].toLowerCase()}`,
          actorId: actor.id,
          link: `/price-sheets/${sheet.id}`,
        });
        logAudit(db, {
          actorId: actor.id,
          area: 'price_sheets',
          action: 'trả về bảng giá',
          target: label(db, sheet),
          before: 'Chờ duyệt',
          after: 'Bị trả về',
        });
        return sheet;
      }),
    ),
};
