import { now } from '@/lib/clock';
import { clearSession, getSessionUserId, setSessionUserId } from '@/lib/session';
import { byId, MockError, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { AuthService, AuthSession } from './auth.service';

function sessionFor(userId: string | null): AuthSession | null {
  if (!userId) return null;
  return mockStore.read((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user || user.status !== 'active') return null;
    return { user, permissionMatrix: db.permissionMatrix };
  });
}

export const authMock: AuthService = {
  getSession: () =>
    respond(() => {
      const session = sessionFor(getSessionUserId());
      if (!session) clearSession();
      return session;
    }, 0),
  loginAs: (userId) =>
    respond(() => {
      const user = mockStore.read((db) => byId(db.users, userId, 'tài khoản'));
      if (user.status === 'locked')
        throw new MockError('Tài khoản đang bị khoá — liên hệ Quản trị', 'locked');
      if (user.status === 'inactive') throw new MockError('Tài khoản đã ngưng hoạt động', 'inactive');
      // Quản trị › Người dùng hiện "Đăng nhập gần nhất".
      mockStore.write(['users'], (db) => {
        const row = db.users.find((u) => u.id === userId);
        if (row) row.lastLoginAt = now();
      });
      setSessionUserId(userId);
      return sessionFor(userId) as AuthSession;
    }),
  // Demo không kiểm mật khẩu: tìm theo email hoặc mã nhân viên rồi đăng nhập như thẻ demo.
  login: ({ login }) => {
    const key = login.trim().toLowerCase();
    const user = mockStore.read((db) =>
      db.users.find((u) => u.email.toLowerCase() === key || u.employeeCode?.toLowerCase() === key),
    );
    if (!user)
      return respond(() => {
        throw new MockError('Sai mã nhân viên/email hoặc mật khẩu', 'invalid_credentials');
      });
    return authMock.loginAs(user.id);
  },
  logout: () => respond(() => clearSession(), 0),
  listDemoAccounts: () => respond(() => mockStore.read((db) => db.users), 0),
  resetDemoData: () => respond(() => mockStore.reset(), 0),
};
