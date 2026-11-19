import { beforeEach, describe, expect, it } from 'vitest';
import { visibleNav } from '@/app/router/nav-config';
import { can } from '@/lib/permissions';
import { DEFAULT_PERMISSION_MATRIX, type PermissionMatrix } from '@/lib/permission-matrix';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { authService } from '@/features/auth/services/auth.service';
import { toUserInput, userSchema, userFormValues } from '../components/users/user-form';
import { diffFields } from '../utils/audit-diff';
import { groupByDay } from '../utils/audit-view';
import { describeChange, matrixChanges } from '../utils/permission-draft';
import { isLastActiveAdmin, USER_FIELDS } from '../utils/user-utils';
import { adminService } from './admin.service';
import type { User } from './user.types';

const navLabels = (user: { id: string; role: 'admin' | 'manager' }, matrix: PermissionMatrix) =>
  visibleNav((p) =>
    can({ ...user, department: user.role === 'manager' ? 'accommodation' : null }, p, { matrix }),
  ).flatMap((g) => g.items.map((i) => i.label));

describe('Quản trị — người dùng, quyền, nhật ký', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-quan');
  });

  it('đăng nhập demo ghi lần đăng nhập gần nhất', async () => {
    const before = Date.now();
    await authService.loginAs('u-minh');
    const minh = (await adminService.listUsers()).data?.find((u) => u.id === 'u-minh');
    expect(new Date(minh?.lastLoginAt ?? 0).getTime()).toBeGreaterThanOrEqual(before - 1000);
  });

  it('danh sách có mã NV mono và lần đăng nhập gần nhất; người mới được cấp mã tiếp theo', async () => {
    const users = await adminService.listUsers();
    expect(users.data?.find((u) => u.id === 'u-minh')).toMatchObject({
      employeeCode: 'BBK-0014',
      lastLoginAt: expect.any(String),
    });
    const created = await adminService.createUser({
      name: 'Phan Minh Thư',
      shortName: 'Thư',
      email: 'Thu.Phan@bbktravel.vn',
      role: 'staff',
      department: 'accommodation',
      status: 'active',
      isDemoPrimary: false,
    });
    expect(created).toMatchObject({ employeeCode: 'BBK-0039', email: 'thu.phan@bbktravel.vn' });
    await expect(adminService.createUser({ ...created, email: 'thu.phan@bbktravel.vn' })).rejects.toThrow(
      'đã được dùng',
    );
  });

  it('không khoá / ngưng / đổi vai trò được quản trị viên cuối cùng — Nhật ký ghi "Bị chặn"', async () => {
    const users = await adminService.listUsers();
    expect(
      isLastActiveAdmin(
        users.data.find((u) => u.id === 'u-quan')!,
        users.data,
      ),
    ).toBe(true);
    await expect(adminService.setUserStatus('u-quan', 'locked')).rejects.toThrow(
      'Không khoá được quản trị viên cuối cùng',
    );
    await expect(adminService.updateUser('u-quan', { role: 'manager' })).rejects.toThrow(
      'Không đổi vai trò được: đây là quản trị viên cuối cùng',
    );
    const blocked = await adminService.listAuditLogs({ result: 'blocked' });
    expect(blocked.map((l) => l.action)).toEqual(['đổi vai trò', 'khoá tài khoản']);
    expect(blocked[0]).toMatchObject({ reason: 'quản trị viên cuối cùng', target: 'Đỗ Minh Quân' });
    expect((await adminService.listUsers()).data?.find((u) => u.id === 'u-quan')?.role).toBe('admin');
  });

  it('khoá → không đăng nhập được; mở khoá → Hoạt động; nhật ký có cũ → mới', async () => {
    await adminService.setUserStatus('u-linh', 'locked');
    await expect(authService.loginAs('u-linh')).rejects.toThrow('đang bị khoá');
    await adminService.setUserStatus('u-linh', 'active');
    const [log] = await adminService.listAuditLogs({ area: 'users' });
    expect(log).toMatchObject({
      action: 'mở khoá tài khoản',
      changes: [{ field: 'Trạng thái', before: 'Bị khoá', after: 'Hoạt động' }],
    });
  });

  it('Flow 5: Danh mục nền × Quản lý E → R; menu & quyền đổi ngay; thêm Báo cáo cho Quản trị → menu có Báo cáo', async () => {
    const saved = await adminService.getPermissionMatrix();
    const draft = structuredClone(saved);
    draft.manager.catalog = 'R';
    draft.admin.reports = 'R';
    const changes = matrixChanges(saved, draft);
    expect(changes.map((c) => describeChange(saved, c))).toEqual([
      'Quản lý · Danh mục nền (mùa, phân khúc, hạng sao): E → R',
      'Quản trị · Báo cáo: — → R',
    ]);
    const matrix = await adminService.savePermissionChanges(changes);

    const minh = { id: 'u-minh', role: 'manager' as const, department: 'accommodation' as const };
    expect(can(minh, 'catalog.edit', { matrix: DEFAULT_PERMISSION_MATRIX })).toBe(true);
    expect(can(minh, 'catalog.edit', { matrix })).toBe(false);
    expect(can(minh, 'catalog.view', { matrix })).toBe(true);
    expect(navLabels({ id: 'u-quan', role: 'admin' }, DEFAULT_PERMISSION_MATRIX)).not.toContain('Báo cáo');
    expect(navLabels({ id: 'u-quan', role: 'admin' }, matrix)).toContain('Báo cáo');

    setSessionUserId('u-minh');
    expect((await authService.getSession())?.permissionMatrix.manager.catalog).toBe('R');
    setSessionUserId('u-quan');
    const log = await adminService.listAuditLogs({ area: 'permissions' });
    expect(log).toHaveLength(2);
    await expect(
      adminService.savePermissionChanges([{ role: 'admin', area: 'admin', level: 'R' }]),
    ).rejects.toThrow('Không bỏ được quyền quản trị');
  });
});

describe('Tiện ích Quản trị', () => {
  it('form người dùng: bộ phận không bắt buộc (onboard); quản trị viên cuối không đổi vai trò', async () => {
    mockStore.reset();
    setSessionUserId('u-quan');
    const users = await adminService.listUsers();
    const quan = users.data.find((u) => u.id === 'u-quan')!;
    const errs = (v: unknown, editing = quan) => {
      const r = userSchema(users.data, editing).safeParse(v);
      return r.success ? [] : r.error.issues.map((i) => i.message);
    };
    expect(errs({ ...userFormValues(quan), role: 'manager', department: 'accommodation' })).toContain(
      'Không đổi vai trò được: đây là quản trị viên cuối cùng',
    );
    expect(errs({ ...userFormValues(quan), status: 'locked' })).toContain(
      'Không khoá được quản trị viên cuối cùng',
    );
    const lan = users.data.find((u) => u.id === 'u-lan')!;
    // Người mới chưa xếp bộ phận vẫn lưu được.
    expect(errs({ ...userFormValues(lan), department: '' }, lan)).toEqual([]);
    expect(
      toUserInput(
        userSchema(users.data).parse({ ...userFormValues(), name: 'Phạm Ngọc Lan', email: 'moi@bbk.vn' }),
      ),
    ).toMatchObject({ shortName: 'Lan', department: null });
    expect(errs({ ...userFormValues(lan), email: 'minh.le@bbktravel.vn' }, lan)).toContain(
      'Email minh.le@bbktravel.vn đã được dùng',
    );
  });

  it('so trường & nhóm nhật ký theo ngày', () => {
    const before: User = {
      id: '1',
      name: 'A',
      shortName: 'A',
      email: 'a@x.vn',
      role: 'staff',
      department: 'accommodation',
      status: 'active',
      isDemoPrimary: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const after: User = { ...before, status: 'locked' };
    expect(diffFields(before, after, USER_FIELDS)).toEqual([
      { field: 'Trạng thái', before: 'Hoạt động', after: 'Bị khoá' },
    ]);
    const groups = groupByDay([
      { id: '1', at: '2026-10-09T09:05:00.000Z', actorId: 'u', area: 'users', action: 'x' },
      { id: '2', at: '2026-10-09T02:00:00.000Z', actorId: 'u', area: 'users', action: 'y' },
      { id: '3', at: '2026-10-05T03:00:00.000Z', actorId: 'u', area: 'users', action: 'z' },
    ]);
    expect(groups.map((g) => g.rows.length)).toEqual([2, 1]);
  });
});
