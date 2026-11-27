import { beforeEach, describe, expect, it } from 'vitest';
import { clearSession, setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { supplierMock } from './supplier.mock';
import type { SupplierInput } from './supplier.types';
import type { ServiceItemInput } from './service-item.types';
import type { PriceContractInput } from './contract.types';

const baseContact = {
  name: 'Nguyễn Văn A',
  isPrimary: true,
  phone: '0900000000',
};

const newSupplierInput = (overrides: Partial<SupplierInput> = {}): SupplierInput => ({
  code: 'ZZZ',
  name: 'NCC Thử Nghiệm',
  type: 'hotel',
  regionId: 'rg-dn',
  address: '1 Test Street',
  status: 'active',
  contacts: [{ ...baseContact }],
  ...overrides,
});

describe('supplierMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  describe('list', () => {
    it('trả danh sách sắp theo tên, lọc theo loại và vùng', async () => {
      const all = await supplierMock.list();
      expect(all.length).toBeGreaterThan(0);
      const names = all.map((r) => r.supplier.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'vi')));

      const hotels = await supplierMock.list({ type: 'hotel' });
      expect(hotels.length).toBeGreaterThan(0);
      expect(hotels.every((r) => r.supplier.type === 'hotel')).toBe(true);

      const dn = await supplierMock.list({ regionId: 'rg-dn' });
      expect(dn.every((r) => r.supplier.regionId === 'rg-dn')).toBe(true);
    });

    it('tìm theo tên/mã NCC, không phân biệt hoa thường', async () => {
      const rows = await supplierMock.list({ search: 'furama' });
      expect(rows.map((r) => r.supplier.code)).toContain('FUR');
      const rowsUpper = await supplierMock.list({ search: 'FUR' });
      expect(rowsUpper.map((r) => r.supplier.code)).toContain('FUR');
    });

    it('lọc theo contractStatus "none" chỉ lấy NCC chưa có HĐ hiện hành', async () => {
      const rows = await supplierMock.list({ contractStatus: 'none' });
      expect(rows.every((r) => !r.currentContract)).toBe(true);
    });

    it('lọc theo contractStatus cụ thể khớp trạng thái HĐ hiện hành', async () => {
      const all = await supplierMock.list();
      const withContract = all.find((r) => r.currentContract);
      expect(withContract).toBeDefined();
      const status = withContract!.currentContract!.status;
      const rows = await supplierMock.list({ contractStatus: status });
      expect(rows.every((r) => r.currentContract?.status === status)).toBe(true);
      expect(rows.map((r) => r.supplier.id)).toContain(withContract!.supplier.id);
    });
  });

  describe('page', () => {
    it('phân trang đúng kích thước và tổng số trang', async () => {
      const page1 = await supplierMock.page({ page: 1, pageSize: 2 });
      expect(page1.data).toHaveLength(2);
      expect(page1.meta.page).toBe(1);
      expect(page1.meta.pageSize).toBe(2);
      expect(page1.meta.total).toBeGreaterThan(2);
      expect(page1.meta.totalPages).toBe(Math.ceil(page1.meta.total / 2));

      const page2 = await supplierMock.page({ page: 2, pageSize: 2 });
      expect(page2.data[0].supplier.id).not.toBe(page1.data[0].supplier.id);
    });

    it('trang vượt quá tổng số trả danh sách rỗng nhưng vẫn có meta', async () => {
      const page1 = await supplierMock.page({ page: 1, pageSize: 5 });
      const far = await supplierMock.page({ page: page1.meta.totalPages + 10, pageSize: 5 });
      expect(far.data).toEqual([]);
      expect(far.meta.total).toBe(page1.meta.total);
    });

    it('áp dụng bộ lọc search/type/region/status trước khi cắt trang', async () => {
      const result = await supplierMock.page({ page: 1, pageSize: 50, type: 'hotel' });
      expect(result.data.every((r) => r.supplier.type === 'hotel')).toBe(true);
    });
  });

  describe('get', () => {
    it('trả hồ sơ đầy đủ của NCC tồn tại', async () => {
      const profile = await supplierMock.get('sup-furama');
      expect(profile.supplier.id).toBe('sup-furama');
      expect(profile.items.length).toBeGreaterThan(0);
      expect(profile.createdByName).not.toBe('');
    });

    it('báo lỗi khi NCC không tồn tại', async () => {
      await expect(supplierMock.get('sup-khong-ton-tai')).rejects.toThrow('Không tìm thấy nhà cung cấp');
    });
  });

  describe('isCodeAvailable', () => {
    it('mã đã tồn tại → false; mã mới → true; bỏ qua NCC đang sửa', async () => {
      expect(await supplierMock.isCodeAvailable('FUR')).toBe(false);
      expect(await supplierMock.isCodeAvailable('NEWCODE')).toBe(true);
      expect(await supplierMock.isCodeAvailable('FUR', 'sup-furama')).toBe(true);
    });
  });

  describe('create', () => {
    it('tạo NCC mới, gắn id liên hệ, ghi nhật ký', async () => {
      const input = newSupplierInput();
      const created = await supplierMock.create(input);
      expect(created.id).toBeTruthy();
      expect(created.code).toBe('ZZZ');
      expect(created.contacts[0].id).toBeTruthy();
      expect(created.createdBy).toBe('u-lan');

      const fetched = await supplierMock.get(created.id);
      expect(fetched.supplier.code).toBe('ZZZ');

      const logs = await import('@/mocks/store').then(({ mockStore: s }) =>
        s.read((db) => db.auditLogs.filter((l) => l.action === 'thêm NCC')),
      );
      expect(logs[0]).toMatchObject({ actorId: 'u-lan', target: 'NCC Thử Nghiệm' });
    });

    it('báo lỗi khi mã NCC đã tồn tại', async () => {
      await expect(supplierMock.create(newSupplierInput({ code: 'FUR' }))).rejects.toThrow(
        'Mã NCC FUR đã tồn tại',
      );
    });

    it('báo lỗi khi chưa đăng nhập', async () => {
      clearSession();
      await expect(supplierMock.create(newSupplierInput())).rejects.toThrow('Phiên đăng nhập đã hết');
    });
  });

  describe('update', () => {
    it('cập nhật NCC, giữ id liên hệ cũ theo vị trí và thêm id mới nếu dư liên hệ', async () => {
      const before = await supplierMock.get('sup-furama');
      const oldContactId = before.supplier.contacts[0].id;
      const updated = await supplierMock.update('sup-furama', {
        ...newSupplierInput({ code: before.supplier.code, name: 'Furama Đổi Tên' }),
        contacts: [
          { ...baseContact, name: 'Liên hệ 1' },
          { ...baseContact, name: 'Liên hệ 2' },
        ],
      });
      expect(updated.name).toBe('Furama Đổi Tên');
      expect(updated.contacts[0].id).toBe(oldContactId);
      expect(updated.contacts[1].id).toBeTruthy();
      expect(updated.contacts[1].id).not.toBe(oldContactId);
    });

    it('báo lỗi khi sửa NCC không tồn tại', async () => {
      await expect(supplierMock.update('sup-khong-ton-tai', newSupplierInput())).rejects.toThrow(
        'Không tìm thấy nhà cung cấp',
      );
    });
  });

  describe('setStatus / remove', () => {
    it('đổi trạng thái NCC', async () => {
      const updated = await supplierMock.setStatus('sup-furama', 'inactive');
      expect(updated).toBeUndefined();
      const profile = await supplierMock.get('sup-furama');
      expect(profile.supplier.status).toBe('inactive');
    });

    it('không xoá được NCC đã có hợp đồng', async () => {
      await expect(supplierMock.remove('sup-furama')).rejects.toThrow(
        'Nhà cung cấp đã có hợp đồng, bảng giá hoặc quy tắc giá',
      );
    });

    it('xoá được NCC mới tạo chưa có hợp đồng/bảng giá/quy tắc giá', async () => {
      const created = await supplierMock.create(newSupplierInput());
      await supplierMock.remove(created.id);
      await expect(supplierMock.get(created.id)).rejects.toThrow('Không tìm thấy nhà cung cấp');
    });

    it('báo lỗi khi xoá NCC không tồn tại', async () => {
      await expect(supplierMock.remove('sup-khong-ton-tai')).rejects.toThrow('Không tìm thấy nhà cung cấp');
    });
  });

  describe('saveContacts', () => {
    it('lưu danh sách liên hệ mới, gắn id mới cho mỗi liên hệ', async () => {
      const updated = await supplierMock.saveContacts('sup-furama', [
        { name: 'Liên hệ mới', isPrimary: true, phone: '0911111111' },
      ]);
      expect(updated.contacts).toHaveLength(1);
      expect(updated.contacts[0].name).toBe('Liên hệ mới');
      expect(updated.contacts[0].id).toBeTruthy();
    });

    it('báo lỗi khi liên hệ không có kênh liên lạc nào', async () => {
      await expect(
        supplierMock.saveContacts('sup-furama', [{ name: 'Không có kênh', isPrimary: true }]),
      ).rejects.toThrow('Mỗi liên hệ cần ít nhất 1 kênh');
    });

    it('báo lỗi khi NCC không tồn tại', async () => {
      await expect(supplierMock.saveContacts('sup-khong-ton-tai', [{ ...baseContact }])).rejects.toThrow(
        'Không tìm thấy nhà cung cấp',
      );
    });
  });

  describe('service items', () => {
    const itemInput = (overrides: Partial<ServiceItemInput> = {}): ServiceItemInput =>
      ({
        supplierId: 'sup-furama',
        type: 'hotel',
        code: 'NEW',
        name: 'Phòng mới',
        isRoh: false,
        capacity: 2,
        active: true,
        sortOrder: 99,
        pricing: { foc: { paid: 15, free: 1 } },
        ...overrides,
      }) as unknown as ServiceItemInput;

    it('lấy mục dịch vụ theo id', async () => {
      const item = await supplierMock.getServiceItem('svc-furama-dlx', 'hotel');
      expect(item.code).toBe('DLX');
    });

    it('báo lỗi khi mục dịch vụ không tồn tại', async () => {
      await expect(supplierMock.getServiceItem('svc-khong-ton-tai', 'hotel')).rejects.toThrow(
        'Không tìm thấy dịch vụ',
      );
    });

    it('tạo mục dịch vụ mới', async () => {
      const created = await supplierMock.saveServiceItem(itemInput());
      expect(created.id).toBeTruthy();
      expect(created.code).toBe('NEW');
    });

    it('sửa mục dịch vụ khi truyền id', async () => {
      const updated = await supplierMock.saveServiceItem(
        itemInput({ name: 'Deluxe đổi tên' }),
        'svc-furama-dlx',
      );
      expect(updated.id).toBe('svc-furama-dlx');
      expect(updated.name).toBe('Deluxe đổi tên');
    });

    it('báo lỗi khi loại dịch vụ không khớp loại NCC', async () => {
      await expect(supplierMock.saveServiceItem(itemInput({ type: 'vehicle' } as never))).rejects.toThrow(
        'Loại dịch vụ không khớp loại NCC',
      );
    });

    it('báo lỗi khi mã dịch vụ đã tồn tại ở NCC này', async () => {
      await expect(supplierMock.saveServiceItem(itemInput({ code: 'DLX' }))).rejects.toThrow(
        'Mã dịch vụ DLX đã có ở NCC này',
      );
    });

    it('báo lỗi khi NCC của mục dịch vụ không tồn tại', async () => {
      await expect(
        supplierMock.saveServiceItem(itemInput({ supplierId: 'sup-khong-ton-tai' })),
      ).rejects.toThrow('Không tìm thấy nhà cung cấp');
    });

    it('ngưng mục dịch vụ', async () => {
      const deactivated = await supplierMock.deactivateServiceItem('svc-furama-dlx');
      expect(deactivated.active).toBe(false);
    });
  });

  describe('contracts', () => {
    const contractInput = (overrides: Partial<PriceContractInput> = {}): PriceContractInput => ({
      supplierId: 'sup-sala',
      code: 'SAL-2099-01',
      kind: 'ANNUAL',
      validFrom: '2099-01-01',
      validTo: '2099-12-31',
      negotiating: false,
      ...overrides,
    });

    it('liệt kê HĐ theo NCC hoặc toàn bộ', async () => {
      const furamaContracts = await supplierMock.listContracts('sup-furama');
      expect(furamaContracts.every((c) => c.supplierId === 'sup-furama')).toBe(true);
      expect(furamaContracts.length).toBeGreaterThan(0);

      const all = await supplierMock.listContracts();
      expect(all.length).toBeGreaterThan(furamaContracts.length);
    });

    it('lấy chi tiết HĐ theo id', async () => {
      const contract = await supplierMock.getContract('ct-fur-2026');
      expect(contract.id).toBe('ct-fur-2026');
      expect(contract.status).toBeDefined();
    });

    it('báo lỗi khi HĐ không tồn tại', async () => {
      await expect(supplierMock.getContract('ct-khong-ton-tai')).rejects.toThrow('Không tìm thấy hợp đồng');
    });

    it('tạo HĐ mới và ghi nhật ký', async () => {
      const created = await supplierMock.saveContract(contractInput());
      expect(created.supplierId).toBe('sup-sala');
      expect(created.code).toBe('SAL-2099-01');

      const logs = await mockStore.read((db) => db.auditLogs.filter((l) => l.action === 'thêm HĐ giá'));
      expect(logs[0].target).toContain('SAL-2099-01');
    });

    it('sửa HĐ khi truyền id', async () => {
      const updated = await supplierMock.saveContract(
        { ...contractInput({ supplierId: 'sup-furama' }), code: 'FUR-2026-07', note: 'Đã sửa' },
        'ct-fur-2026',
      );
      expect(updated.id).toBe('ct-fur-2026');
      expect(updated.note).toBe('Đã sửa');
    });

    it('báo lỗi khi ngày hết hiệu lực trước ngày bắt đầu', async () => {
      await expect(
        supplierMock.saveContract(contractInput({ validFrom: '2099-12-31', validTo: '2099-01-01' })),
      ).rejects.toThrow('Ngày hết hiệu lực phải sau ngày bắt đầu');
    });

    it('báo lỗi khi mã HĐ đã dùng trong phạm vi NCC', async () => {
      await expect(
        supplierMock.saveContract(contractInput({ supplierId: 'sup-furama', code: 'FUR-2026-07' })),
      ).rejects.toThrow('Số HĐ đã tồn tại ở NCC này');
    });

    it('mã HĐ trùng vẫn được phép nếu thuộc NCC khác', async () => {
      const created = await supplierMock.saveContract(contractInput({ code: 'FUR-2026-07' }));
      expect(created.code).toBe('FUR-2026-07');
      expect(created.supplierId).toBe('sup-sala');
    });

    it('sinh số HĐ kế tiếp theo năm và quy ước <mã NCC>-<năm>-<NN>', async () => {
      const next = await supplierMock.nextContractCode('sup-furama', 2026);
      expect(next).toBe('FUR-2026-08');
    });

    it('báo lỗi khi sinh số HĐ cho NCC không tồn tại', async () => {
      await expect(supplierMock.nextContractCode('sup-khong-ton-tai')).rejects.toThrow(
        'Không tìm thấy nhà cung cấp',
      );
    });

    it('isContractCodeAvailable: trùng trong phạm vi NCC → false, bỏ qua HĐ đang sửa', async () => {
      expect(await supplierMock.isContractCodeAvailable('sup-furama', 'FUR-2026-07')).toBe(false);
      expect(await supplierMock.isContractCodeAvailable('sup-furama', 'FUR-2026-07', 'ct-fur-2026')).toBe(
        true,
      );
      expect(await supplierMock.isContractCodeAvailable('sup-furama', 'ANYTHING-NEW')).toBe(true);
    });
  });

  describe('addenda (spread từ addendumMock)', () => {
    it('listAddenda trả phụ lục của HĐ, sắp theo loại rồi version giảm', async () => {
      const addenda = await supplierMock.listAddenda('ct-nov-2025');
      expect(addenda.length).toBeGreaterThanOrEqual(2);
      expect(addenda[0].version).toBeGreaterThanOrEqual(addenda[1]?.version ?? 0);
    });
  });
});
