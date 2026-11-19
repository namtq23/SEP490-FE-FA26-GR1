import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import {
  describeOverrideChange,
  draftToOverrides,
  effectivePermissions,
  normalizeOverrides,
  overrideChanges,
  toggleDraft,
} from '../utils/user-permission-draft';
import { resetUserPermissionMock, userPermissionMock as service } from './user-permission.mock';

const ROLE = ['price.view', 'quotation.manage'];

describe('user-permission-draft', () => {
  it('quyền hiệu lực = vai trò + GRANT − REVOKE', () => {
    expect(
      effectivePermissions(ROLE, [
        { code: 'rule.manage', effect: 'GRANT' },
        { code: 'quotation.manage', effect: 'REVOKE' },
      ]),
    ).toEqual(['price.view', 'rule.manage']);
  });

  it('bật/tắt: khác vai trò → GRANT/REVOKE, trùng vai trò → bỏ quyền riêng', () => {
    let d = toggleDraft({}, ROLE, 'rule.manage', true);
    expect(d).toEqual({ 'rule.manage': 'GRANT' });
    d = toggleDraft(d, ROLE, 'price.view', false);
    expect(d).toEqual({ 'rule.manage': 'GRANT', 'price.view': 'REVOKE' });
    d = toggleDraft(d, ROLE, 'price.view', true);
    expect(draftToOverrides(d)).toEqual([{ code: 'rule.manage', effect: 'GRANT' }]);
  });

  it('bỏ quyền riêng thừa và liệt kê thay đổi so với bản đã lưu', () => {
    expect(
      normalizeOverrides(ROLE, [
        { code: 'price.view', effect: 'GRANT' },
        { code: 'rule.view', effect: 'REVOKE' },
        { code: 'rule.manage', effect: 'GRANT' },
      ]),
    ).toEqual([{ code: 'rule.manage', effect: 'GRANT' }]);
    const changes = overrideChanges([{ code: 'price.view', effect: 'REVOKE' }], { 'rule.manage': 'GRANT' });
    expect(changes.map((c) => describeOverrideChange(c))).toEqual([
      'price.view: bớt → theo vai trò',
      'rule.manage: theo vai trò → cho thêm',
    ]);
  });
});

describe('Quyền riêng theo người dùng (mock)', () => {
  beforeEach(() => {
    mockStore.reset();
    resetUserPermissionMock();
    setSessionUserId('u-quan');
  });

  it('cho thêm / bớt quyền một người, hiện trong danh sách và ghi Nhật ký', async () => {
    const seller = mockStore.read((db) => db.users.find((u) => u.role === 'seller'))!;
    const before = await service.getUserPermissions(seller.id);
    expect(before.overrides).toEqual([]);
    expect(before.effectivePermissions).toEqual(before.rolePermissions);

    const after = await service.setUserPermissions(seller.id, [
      { code: 'rule.view', effect: 'GRANT' },
      { code: 'quotation.manage', effect: 'REVOKE' },
    ]);
    expect(after.effectivePermissions).toContain('rule.view');
    expect(after.effectivePermissions).not.toContain('quotation.manage');

    const list = await service.listUsersWithOverrides();
    expect(list.map((u) => u.id)).toEqual([seller.id]);
    expect(list[0]!.overrides.map((o) => `${o.effect}:${o.code}`)).toEqual([
      'REVOKE:quotation.manage',
      'GRANT:rule.view',
    ]);
    const logs = mockStore.read((db) => db.auditLogs);
    expect(logs[0]?.action).toBe(`đổi quyền riêng của ${seller.name}`);

    await service.setUserPermissions(seller.id, []);
    expect(await service.listUsersWithOverrides()).toEqual([]);
  });

  it('chặn user.admin và quyền của quản trị viên khác', async () => {
    const users = mockStore.read((db) => db.users);
    const seller = users.find((u) => u.role === 'seller')!;
    await expect(
      service.setUserPermissions(seller.id, [{ code: 'user.admin', effect: 'GRANT' }]),
    ).rejects.toThrow(/vai trò Quản trị/);
    const otherAdmin = users.find((u) => u.role === 'admin' && u.id !== 'u-quan');
    if (otherAdmin)
      await expect(service.setUserPermissions(otherAdmin.id, [])).rejects.toThrow(/quản trị viên khác/);
  });
});
