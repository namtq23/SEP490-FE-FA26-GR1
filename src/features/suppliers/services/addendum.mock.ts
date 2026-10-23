import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { today } from '@/lib/clock';
import type { ContractAddendum } from './contract.types';
import type { SupplierService } from './supplier.service';
import { contractStatus } from '../utils/contract-status';

/**
 * Phụ lục HĐ trong mock (BE-PRC-29). Giống BE: cùng (HĐ, loại) thì version = max+1 và phụ lục chưa bị
 * thay thế sẽ trỏ `supersededBy` sang bản mới — đó là cách các đợt offer của một HĐ nguyên tắc xếp
 * thành chuỗi so sánh được.
 */

type AddendumMock = Pick<SupplierService, 'listAddenda' | 'saveAddendum' | 'deleteAddendum'>;

const withStatus = (a: ContractAddendum, priceCount: number): ContractAddendum => ({
  ...a,
  status: contractStatus({ validTo: a.validTo, negotiating: false }, today()),
  priceCount,
});

export const addendumMock: AddendumMock = {
  listAddenda: (contractId) =>
    respond(() =>
      mockStore.read((db) =>
        db.contractAddenda
          .filter((a) => a.contractId === contractId)
          .sort((a, b) => a.kind.localeCompare(b.kind) || b.version - a.version)
          .map((a) => withStatus(a, db.priceSheets.filter((s) => s.addendumId === a.id).length)),
      ),
    ),
  saveAddendum: (contractId, input, id) =>
    respond(() =>
      mockStore.write(['contractAddenda', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const contract = byId(db.contracts, contractId, 'hợp đồng');
        const kind = db.contractKinds.find((k) => k.code === input.kind);
        if (!kind) throw new MockError(`Loại ${input.kind} không có trong danh mục`);
        if (!kind.isAddendum) throw new MockError(`${kind.name} là loại hợp đồng độc lập, không dùng cho phụ lục`);
        if (input.validTo < input.validFrom) throw new MockError('Ngày hết hiệu lực phải sau ngày bắt đầu');
        if (input.validFrom < contract.validFrom || input.validTo > contract.validTo)
          throw new MockError(`Hiệu lực phụ lục phải nằm trong HĐ ${contract.code}`);

        if (id) {
          const existing = byId(db.contractAddenda, id, 'phụ lục');
          Object.assign(existing, input, { number: input.number });
          return existing;
        }
        const sameKind = db.contractAddenda.filter((a) => a.contractId === contractId && a.kind === input.kind);
        const version = sameKind.reduce((max, a) => Math.max(max, a.version), 0) + 1;
        const addendum: ContractAddendum = {
          ...input,
          id: newId('ad'),
          contractId,
          version,
          supersededBy: null,
        };
        // Bản chưa bị thay thế của cùng loại nhường chỗ cho version mới.
        sameKind.filter((a) => !a.supersededBy).forEach((a) => (a.supersededBy = addendum.id));
        db.contractAddenda.push(addendum);
        logAudit(db, {
          actorId: actor.id,
          area: 'suppliers',
          action: 'thêm phụ lục HĐ',
          target: `${contract.code} · ${addendum.number} v${version}`,
        });
        return addendum;
      }),
    ),
  deleteAddendum: (id) =>
    respond(() =>
      mockStore.write(['contractAddenda', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const addendum = byId(db.contractAddenda, id, 'phụ lục');
        const sheets = db.priceSheets.filter((s) => s.addendumId === id).length;
        if (sheets > 0) throw new MockError(`Phụ lục đang có ${sheets} bảng giá — không xoá được`, 'conflict');
        db.contractAddenda
          .filter((a) => a.supersededBy === id)
          .forEach((a) => (a.supersededBy = addendum.supersededBy ?? null));
        db.contractAddenda = db.contractAddenda.filter((a) => a.id !== id);
        logAudit(db, {
          actorId: actor.id,
          area: 'suppliers',
          action: 'xoá phụ lục HĐ',
          target: `${addendum.number} v${addendum.version}`,
        });
      }),
    ),
};
