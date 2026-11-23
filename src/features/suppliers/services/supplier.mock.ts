import { now, today } from '@/lib/clock';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { MockDb } from '@/mocks/db.types';
import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { Id } from '@/types/common';
import { CONTRACT_CODE_TAKEN, suggestContractCode } from '../utils/contract-schema';
import { filterSuppliers } from '../utils/supplier-list';
import type { ServiceItem } from './service-item.types';
import type { SupplierService } from './supplier.service';
import type { SupplierFilter } from './supplier.types';
import { addendumMock } from './addendum.mock';
import { summarize, toContractView, toProfile } from './supplier-views.mock';

const listAll = (filter: SupplierFilter = {}) =>
  mockStore.read((db) => {
    const q = filter.search?.trim().toLowerCase();
    return db.suppliers
      .filter((s) => !filter.type || s.type === filter.type)
      .filter((s) => !filter.regionId || s.regionId === filter.regionId)
      .filter((s) => !q || `${s.name} ${s.code} ${s.nameEn ?? ''}`.toLowerCase().includes(q))
      .map((s) => summarize(db, s.id))
      .filter(
        (row) =>
          !filter.contractStatus ||
          (filter.contractStatus === 'none'
            ? !row.currentContract
            : row.currentContract?.status === filter.contractStatus),
      )
      .sort((a, b) => a.supplier.name.localeCompare(b.supplier.name, 'vi'));
  });

/** Số HĐ đã dùng của 1 NCC (bỏ qua HĐ đang sửa) — mã chỉ cần duy nhất trong phạm vi NCC. */
const takenCodes = (db: MockDb, supplierId: Id, excludeId?: Id) =>
  db.contracts.filter((c) => c.supplierId === supplierId && c.id !== excludeId).map((c) => c.code);

export const supplierMock: SupplierService = {
  list: (filter) => respond(() => listAll(filter)),
  // Trang danh sách: lọc ở "server" như API thật, rồi cắt trang.
  page: ({ page, pageSize, search, type, regionId, contractStatus, status }) =>
    respond(() => {
      const rows = filterSuppliers(listAll(), {
        q: search ?? '',
        type: type ?? 'all',
        region: regionId ?? 'all',
        contract: contractStatus ?? 'all',
        status: status ?? 'all',
      });
      const start = (page - 1) * pageSize;
      return {
        data: rows.slice(start, start + pageSize),
        meta: {
          page,
          pageSize,
          total: rows.length,
          totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
        },
      };
    }),
  get: (id) =>
    respond(() =>
      mockStore.read((db) => {
        byId(db.suppliers, id, 'nhà cung cấp');
        return toProfile(db, id);
      }),
    ),
  isCodeAvailable: (code, excludeId) =>
    respond(() => mockStore.read((db) => !db.suppliers.some((s) => s.code === code && s.id !== excludeId))),
  create: (input) =>
    respond(() =>
      mockStore.write(['suppliers', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (db.suppliers.some((s) => s.code === input.code))
          throw new MockError(`Mã NCC ${input.code} đã tồn tại`);
        const stamp = now();
        const supplier = {
          ...input,
          id: newId('sup'),
          contacts: input.contacts.map((c) => ({ ...c, id: newId('ct') })),
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.suppliers.push(supplier);
        logAudit(db, {
          actorId: actor.id,
          area: 'suppliers',
          action: 'thêm NCC',
          target: supplier.name,
          after: SERVICE_TYPE_LABELS[supplier.type],
        });
        return supplier;
      }),
    ),
  update: (id, input) =>
    respond(() =>
      mockStore.write(['suppliers'], (db) => {
        const supplier = byId(db.suppliers, id, 'nhà cung cấp');
        Object.assign(supplier, {
          ...input,
          contacts: input.contacts.map((c, i) => ({ ...c, id: supplier.contacts[i]?.id ?? newId('ct') })),
          updatedAt: now(),
        });
        return supplier;
      }),
    ),
  setStatus: (id, status) =>
    respond(() =>
      mockStore.write(['suppliers'], (db) => {
        const supplier = byId(db.suppliers, id, 'nhà cung cấp');
        supplier.status = status;
        supplier.updatedAt = now();
      }),
    ),
  remove: (id) =>
    respond(() =>
      mockStore.write(['suppliers', 'serviceItems'], (db) => {
        byId(db.suppliers, id, 'nhà cung cấp');
        const used =
          db.contracts.some((c) => c.supplierId === id) ||
          db.priceSheets.some((s) => s.supplierId === id) ||
          db.exceptions.some((e) => e.supplierId === id);
        if (used)
          throw new MockError(
            'Nhà cung cấp đã có hợp đồng, bảng giá hoặc quy tắc giá — không xoá được. Dùng "Ngừng dùng" để ẩn khỏi kho giá.',
          );
        db.serviceItems = db.serviceItems.filter((i) => i.supplierId !== id);
        db.suppliers = db.suppliers.filter((s) => s.id !== id);
      }),
    ),
  saveContacts: (supplierId, contacts) =>
    respond(() =>
      mockStore.write(['suppliers'], (db) => {
        const supplier = byId(db.suppliers, supplierId, 'nhà cung cấp');
        if (contacts.some((c) => !c.phone && !c.email && !c.zalo && !c.wechat)) {
          throw new MockError('Mỗi liên hệ cần ít nhất 1 kênh (điện thoại, email, Zalo hoặc WeChat)');
        }
        supplier.contacts = contacts.map((c) => ({ ...c, id: newId('ct') }));
        supplier.updatedAt = now();
        return supplier;
      }),
    ),
  getServiceItem: (id) => respond(() => mockStore.read((db) => byId(db.serviceItems, id, 'dịch vụ'))),
  saveServiceItem: (input, id) =>
    respond(() =>
      mockStore.write(['serviceItems'], (db) => {
        const supplier = byId(db.suppliers, input.supplierId, 'nhà cung cấp');
        if (supplier.type !== input.type) throw new MockError('Loại dịch vụ không khớp loại NCC');
        if (
          db.serviceItems.some(
            (i) => i.supplierId === input.supplierId && i.code === input.code && i.id !== id,
          )
        ) {
          throw new MockError(`Mã dịch vụ ${input.code} đã có ở NCC này`);
        }
        if (id) {
          const item = byId(db.serviceItems, id, 'dịch vụ');
          Object.assign(item, input);
          return item;
        }
        const item = { ...input, id: newId('svc') } as ServiceItem;
        db.serviceItems.push(item);
        return item;
      }),
    ),
  deactivateServiceItem: (id) =>
    respond(() =>
      mockStore.write(['serviceItems'], (db) => {
        const item = byId(db.serviceItems, id, 'dịch vụ');
        item.active = false;
        return item;
      }),
    ),
  listContracts: (supplierId) =>
    respond(() =>
      mockStore.read((db) =>
        db.contracts.filter((c) => !supplierId || c.supplierId === supplierId).map(toContractView),
      ),
    ),
  getContract: (id) =>
    respond(() => mockStore.read((db) => toContractView(byId(db.contracts, id, 'hợp đồng')))),
  saveContract: (input, id) =>
    respond(() =>
      mockStore.write(['contracts', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (input.validTo < input.validFrom) throw new MockError('Ngày hết hiệu lực phải sau ngày bắt đầu');
        if (takenCodes(db, input.supplierId, id).includes(input.code))
          throw new MockError(CONTRACT_CODE_TAKEN);
        if (id) {
          const contract = byId(db.contracts, id, 'hợp đồng');
          Object.assign(contract, input);
          return toContractView(contract);
        }
        const contract = { ...input, id: newId('ct'), createdBy: actor.id, createdAt: now() };
        db.contracts.push(contract);
        const supplier = db.suppliers.find((s) => s.id === input.supplierId);
        logAudit(db, {
          actorId: actor.id,
          area: 'suppliers',
          action: 'thêm HĐ giá',
          target: `${contract.code} — ${supplier?.name ?? ''}`,
        });
        return toContractView(contract);
      }),
    ),
  nextContractCode: (supplierId, year) =>
    respond(() =>
      mockStore.read((db) => {
        const supplier = byId(db.suppliers, supplierId, 'nhà cung cấp');
        const inYear = year ?? Number(today().slice(0, 4));
        const prefix = `${supplier.code.toUpperCase()}-${inYear}-`;
        const max = takenCodes(db, supplierId)
          .filter((code) => code.startsWith(prefix))
          .reduce((acc, code) => {
            const seq = Number(code.slice(prefix.length));
            return Number.isInteger(seq) ? Math.max(acc, seq) : acc;
          }, 0);
        return suggestContractCode(supplier.code, inYear, max + 1);
      }),
    ),
  isContractCodeAvailable: (supplierId, code, excludeId) =>
    respond(() => mockStore.read((db) => !takenCodes(db, supplierId, excludeId).includes(code))),
  ...addendumMock,
};
