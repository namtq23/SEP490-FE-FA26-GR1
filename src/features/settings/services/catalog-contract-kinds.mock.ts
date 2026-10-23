import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '@/features/admin/utils/audit-diff';
import { CONTRACT_KIND_FIELDS } from '../utils/catalog-audit';
import { actorOf, blockDelete, catalogUsage } from './catalog-mock-utils';
import type { CatalogService } from './catalog.service';

type ContractKindMock = Pick<
  CatalogService,
  | 'listContractKinds'
  | 'createContractKind'
  | 'updateContractKind'
  | 'setContractKindDisabled'
  | 'deleteContractKind'
>;

/**
 * Loại HĐ (Cấu hình › Loại hợp đồng): mã duy nhất, khoá thay vì xoá khi đã có HĐ dùng,
 * mọi lần ghi có Nhật ký — giống các danh mục nền khác.
 */
export const contractKindMock: ContractKindMock = {
  listContractKinds: () =>
    respond(() =>
      mockStore.read((db) => {
        const used = catalogUsage(db).contractKinds;
        return [...db.contractKinds]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((k) => ({ ...k, usageCount: used[k.id] ?? 0 }));
      }),
    ),
  createContractKind: (input) =>
    respond(() =>
      mockStore.write(['contractKinds', 'auditLogs'], (db) => {
        if (db.contractKinds.some((k) => k.code === input.code))
          throw new MockError(`Mã loại ${input.code} đã tồn tại`);
        const sortOrder = Math.max(0, ...db.contractKinds.map((k) => k.sortOrder)) + 1;
        const kind = { ...input, sortOrder, id: newId('ck') };
        db.contractKinds.push(kind);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'thêm loại hợp đồng',
          target: kind.name,
          changes: initialFields(kind, CONTRACT_KIND_FIELDS),
        });
        return { ...kind, usageCount: 0 };
      }),
    ),
  updateContractKind: (id, input) =>
    respond(() =>
      mockStore.write(['contractKinds', 'auditLogs'], (db) => {
        if (db.contractKinds.some((k) => k.id !== id && k.code === input.code))
          throw new MockError(`Mã loại ${input.code} đã tồn tại`);
        const kind = byId(db.contractKinds, id, 'loại hợp đồng');
        const before = structuredClone(kind);
        Object.assign(kind, input);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'sửa loại hợp đồng',
          target: kind.name,
          changes: diffFields(before, kind, CONTRACT_KIND_FIELDS),
        });
        return { ...kind, usageCount: catalogUsage(db).contractKinds[id] ?? 0 };
      }),
    ),
  setContractKindDisabled: (id, disabled) =>
    respond(() =>
      mockStore.write(['contractKinds', 'auditLogs'], (db) => {
        const kind = byId(db.contractKinds, id, 'loại hợp đồng');
        kind.disabled = disabled || undefined;
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: disabled ? 'khoá loại hợp đồng' : 'mở lại loại hợp đồng',
          target: kind.name,
          changes: [
            {
              field: 'Trạng thái',
              before: disabled ? 'Đang dùng' : 'Đã khoá',
              after: disabled ? 'Đã khoá' : 'Đang dùng',
            },
          ],
        });
        return { ...kind, usageCount: catalogUsage(db).contractKinds[id] ?? 0 };
      }),
    ),
  deleteContractKind: (id) =>
    respond(() =>
      mockStore.write(['contractKinds', 'auditLogs'], (db) => {
        blockDelete(catalogUsage(db).contractKinds[id] ?? 0, 'loại hợp đồng', 'hợp đồng');
        const kind = byId(db.contractKinds, id, 'loại hợp đồng');
        db.contractKinds = db.contractKinds.filter((k) => k.id !== id);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'xoá loại hợp đồng',
          target: kind.name,
          before: kind.code,
        });
      }),
    ),
};
