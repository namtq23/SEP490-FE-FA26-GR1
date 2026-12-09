import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { adminMock } from './admin.mock';
import { localDateOf } from '@/lib/format';

/** Gaps not already exercised by admin.test.ts: filters/pagination, createUser/deleteUser/
 * setRolePermissions branches, and audit-log filtering/pagination. */
describe('adminMock — bộ lọc & phân trang listUsers', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('lọc theo từ khoá (tên, email hoặc mã NV), không phân biệt hoa thường', async () => {
    const target = mockStore.read((db) => db.users.find((u) => u.id === 'u-minh'))!;
    const byName = await adminMock.listUsers({ q: target.name.slice(0, 4).toUpperCase() });
    expect(byName.data.map((u) => u.id)).toContain('u-minh');
    const byEmail = await adminMock.listUsers({ q: target.email.toUpperCase() });
    expect(byEmail.data.map((u) => u.id)).toEqual(['u-minh']);
    const minhWithCode = (await adminMock.listUsers()).data.find((u) => u.id === 'u-minh')!;
    const byCode = await adminMock.listUsers({ q: minhWithCode.employeeCode! });
    expect(byCode.data.map((u) => u.id)).toContain('u-minh');
    expect((await adminMock.listUsers({ q: 'khong-ai-ten-nhu-vay' })).data).toEqual([]);
  });

  it('lọc theo bộ phận, vai trò, trạng thái và phân trang', async () => {
    const byDept = await adminMock.listUsers({ dept: 'accommodation' });
    expect(byDept.data.every((u) => u.department === 'accommodation')).toBe(true);
    expect(byDept.data.length).toBeGreaterThan(0);

    const byRole = await adminMock.listUsers({ role: 'seller' });
    expect(byRole.data.every((u) => u.role === 'seller')).toBe(true);
    expect(byRole.data.length).toBeGreaterThan(0);

    const byStatus = await adminMock.listUsers({ status: 'active' });
    expect(byStatus.data.every((u) => u.status === 'active')).toBe(true);

    const all = await adminMock.listUsers();
    const paged = await adminMock.listUsers({ page: 2, pageSize: 2 });
    expect(paged.meta).toMatchObject({ page: 2, pageSize: 2 });
    expect(paged.data).toEqual(all.data.slice(2, 4));

    // 'all' nghĩa là không lọc theo trường đó.
    expect((await adminMock.listUsers({ dept: 'all', role: 'all', status: 'all' })).data).toHaveLength(
      all.data.length,
    );
  });
});

describe('adminMock — tạo người dùng', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('không tạo được người dùng với vai trò Quản trị', async () => {
    await expect(
      adminMock.createUser({
        name: 'Người mới',
        shortName: 'Mới',
        email: 'moi@bbk.vn',
        role: 'admin',
        department: null,
        status: 'active',
        isDemoPrimary: false,
      }),
    ).rejects.toThrow('Không cấp được vai trò Quản trị');
  });

  it('tạo người dùng mới, cấp mã NV và ghi nhật ký', async () => {
    const before = await adminMock.listUsers();
    const created = await adminMock.createUser({
      name: 'Trần Văn Tân',
      shortName: 'Tân',
      email: 'Tan.Tran@bbktravel.vn',
      role: 'seller',
      department: 'sales',
      status: 'active',
      isDemoPrimary: false,
    });
    expect(created).toMatchObject({ email: 'tan.tran@bbktravel.vn', role: 'seller' });
    expect(created.employeeCode).toBeTruthy();
    const after = await adminMock.listUsers();
    expect(after.data).toHaveLength(before.data.length + 1);
    const logs = await adminMock.listAuditLogs({ area: 'users' });
    expect(logs[0]).toMatchObject({ action: 'tạo người dùng' });
  });
});

describe('adminMock — sửa người dùng: quyền của quản trị viên khác & cấp quyền quản trị', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('không cấp được vai trò Quản trị cho người đang không phải Quản trị', async () => {
    const seller = mockStore.read((db) => db.users.find((u) => u.role === 'seller'))!;
    await expect(adminMock.updateUser(seller.id, { role: 'admin' })).rejects.toThrow(
      'Không cấp được vai trò Quản trị',
    );
  });

  it('báo email trùng khi sửa hồ sơ bằng email đã có người dùng', async () => {
    const [a, b] = mockStore.read((db) => db.users.filter((u) => u.id !== 'u-quan'));
    await expect(adminMock.updateUser(a!.id, { email: b!.email })).rejects.toThrow('đã được dùng');
  });

  it('sửa thành công: ghi nhật ký so trường và xoá bộ phận khi đổi sang vai trò toàn công ty', async () => {
    const seller = mockStore.read((db) => db.users.find((u) => u.role === 'seller'))!;
    const updated = await adminMock.updateUser(seller.id, {
      name: 'Tên Mới',
      role: 'department_head',
    });
    expect(updated).toMatchObject({ name: 'Tên Mới', role: 'department_head', department: null });
    const [log] = await adminMock.listAuditLogs({ area: 'users' });
    expect(log).toMatchObject({ action: 'sửa người dùng', target: 'Tên Mới' });
    expect(log!.changes!.length).toBeGreaterThan(0);
  });
});

describe('adminMock — xoá người dùng', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('không tự xoá được tài khoản của chính mình', async () => {
    await expect(adminMock.deleteUser('u-quan')).rejects.toThrow('Không thể xoá tài khoản của chính mình');
  });

  it('không xoá được quản trị viên cuối cùng', async () => {
    setSessionUserId('u-minh');
    await expect(adminMock.deleteUser('u-quan')).rejects.toThrow('Không xoá được quản trị viên cuối cùng');
  });

  it('xoá người dùng khác thành công và ghi nhật ký', async () => {
    const seller = mockStore.read((db) => db.users.find((u) => u.role === 'seller'))!;
    await adminMock.deleteUser(seller.id);
    expect(mockStore.read((db) => db.users.some((u) => u.id === seller.id))).toBe(false);
    const [log] = await adminMock.listAuditLogs({ area: 'users' });
    expect(log).toMatchObject({ action: 'xoá người dùng' });
  });
});

describe('adminMock — bộ quyền theo vai trò (UC-10/UC-11)', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('liệt kê vai trò kèm mã quyền và danh sách quyền', async () => {
    const data = await adminMock.listRolePermissions();
    expect(data.roles.map((r) => r.code)).toContain('QUAN_TRI');
    expect(data.permissions.map((p) => p.code)).toContain('user.admin');
  });

  it('không tìm thấy vai trò', async () => {
    await expect(adminMock.setRolePermissions(9999, [])).rejects.toThrow('Không tìm thấy vai trò');
  });

  it('không sửa được bộ quyền của vai trò Quản trị (khoá)', async () => {
    const { roles } = await adminMock.listRolePermissions();
    const admin = roles.find((r) => r.code === 'QUAN_TRI')!;
    await expect(adminMock.setRolePermissions(admin.id, ['user.admin'])).rejects.toThrow(
      'Không sửa được bộ quyền của vai trò Quản trị',
    );
  });

  it('không gán được user.admin cho vai trò khác Quản trị', async () => {
    const { roles } = await adminMock.listRolePermissions();
    const manager = roles.find((r) => r.code === 'QUAN_LY')!;
    await expect(adminMock.setRolePermissions(manager.id, ['user.admin', 'price.view'])).rejects.toThrow(
      'Không gán được quyền user.admin',
    );
  });

  it('đổi bộ quyền vai trò thành công, lọc mã quyền không hợp lệ và ghi nhật ký', async () => {
    const { roles } = await adminMock.listRolePermissions();
    const sale = roles.find((r) => r.code === 'SALE')!;
    const updated = await adminMock.setRolePermissions(sale.id, [
      'quotation.view',
      'price.view',
      'not.a.real.code',
    ]);
    expect(updated.permissions.sort()).toEqual(['price.view', 'quotation.view']);
    const [log] = await adminMock.listAuditLogs({ area: 'permissions' });
    expect(log).toMatchObject({ action: `đổi bộ quyền ${sale.name}` });
    const reloaded = await adminMock.listRolePermissions();
    expect(reloaded.roles.find((r) => r.id === sale.id)?.permissions.sort()).toEqual([
      'price.view',
      'quotation.view',
    ]);
  });
});

describe('adminMock — nhật ký: lọc theo người/khu vực/ngày & phân trang', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('lọc theo actorId và khoảng ngày (from/to)', async () => {
    await adminMock.setUserStatus('u-linh', 'locked');
    const [log] = await adminMock.listAuditLogs({ actorId: 'u-quan' });
    expect(log!.actorId).toBe('u-quan');
    // Bộ lọc so theo ngày giờ máy (CI đặt TZ=Asia/Ho_Chi_Minh), không phải ngày UTC của ISO.
    const today = localDateOf(log!.at);
    expect(await adminMock.listAuditLogs({ from: today, to: today })).toContainEqual(log);
    expect(await adminMock.listAuditLogs({ from: '2999-01-01' })).toEqual([]);
    expect(await adminMock.listAuditLogs({ to: '1999-01-01' })).toEqual([]);
  });

  it('listAuditLogPage phân trang trên danh sách đã lọc, mới nhất trước', async () => {
    await adminMock.setUserStatus('u-linh', 'locked');
    await adminMock.setUserStatus('u-linh', 'active');
    const all = await adminMock.listAuditLogs({ area: 'users' });
    expect(all.length).toBeGreaterThanOrEqual(2);
    const page1 = await adminMock.listAuditLogPage({ area: 'users' }, 1, 1);
    expect(page1).toEqual({ data: [all[0]], total: all.length });
    const page2 = await adminMock.listAuditLogPage({ area: 'users' }, 2, 1);
    expect(page2.data).toEqual([all[1]]);
  });
});
