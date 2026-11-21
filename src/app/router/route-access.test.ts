import { describe, expect, it } from 'vitest';
import { can, type PermissionSubject } from '@/lib/permissions';
import { landingPath } from '@/features/auth/utils/landing';
import { canOpenPath, resolveReturnTo, returnToOnSessionEnd } from './route-access';
import { routes } from './routes';

const minh: PermissionSubject = { id: 'u-minh', role: 'manager', department: 'accommodation' };
const thuHa: PermissionSubject = { id: 'u-thuha', role: 'seller' };
const quan: PermissionSubject = { id: 'u-quan', role: 'admin' };

/** Đích sau đăng nhập của `user` khi trang đang mở dở là `from` — đúng như PublicOnly tính. */
const afterLogin = (user: PermissionSubject, from: string | undefined) =>
  resolveReturnTo(from, landingPath(user), (path) => canOpenPath(routes, path, (p) => can(user, p)));

describe('Mở được URL theo cây route + quyền', () => {
  it('trang so sánh kế thừa quyền xem báo giá và giữ cặp phiên bản sau đăng nhập', () => {
    const url = '/quotes/191/compare?left=191&right=192';
    expect(canOpenPath(routes, url, (p) => can(thuHa, p))).toBe(true);
    expect(canOpenPath(routes, url, () => false)).toBe(false);
    expect(afterLogin(thuHa, url)).toBe(url);
  });
  it('Sale không mở được Duyệt giá / Bảng giá; Quản lý mở được', () => {
    const sale = (path: string) => canOpenPath(routes, path, (p) => can(thuHa, p));
    expect(sale('/approvals')).toBe(false);
    expect(sale('/approvals/sh-lasiesta-td26')).toBe(false);
    expect(sale('/price-sheets/sh-furama-tet27')).toBe(false);
    expect(sale('/quotes/q-0142?tab=print')).toBe(true);
    expect(canOpenPath(routes, '/approvals/sh-lasiesta-td26', (p) => can(minh, p))).toBe(true);
  });

  it('route lồng nhiều tầng quyền: phải qua mọi tầng', () => {
    // Tạo phiếu khảo sát cần cả suppliers.view lẫn surveys.edit — Sale chỉ có suppliers.view.
    expect(canOpenPath(routes, '/suppliers/sup-1/surveys/new', (p) => can(thuHa, p))).toBe(false);
    expect(canOpenPath(routes, '/suppliers/sup-1', (p) => can(thuHa, p))).toBe(true);
  });
});

describe('Đăng xuất rồi đăng nhập tài khoản khác', () => {
  it('bấm "Đăng xuất" không nhớ trang đang mở; phiên mất giữa chừng thì nhớ', () => {
    expect(returnToOnSessionEnd('/approvals/sh-lasiesta-td26', true)).toBeUndefined();
    expect(returnToOnSessionEnd('/quotes/q-0142', false)).toBe('/quotes/q-0142');
  });

  it('trang cũ ngoài quyền người mới → trang đích của vai trò, không 403', () => {
    expect(afterLogin(thuHa, '/approvals')).toBe('/');
    expect(afterLogin(thuHa, '/price-sheets/sh-furama-tet27')).toBe('/');
    expect(afterLogin(quan, '/quotes/q-0142')).toBe('/');
  });

  it('trang cũ người mới xem được → quay lại đúng trang', () => {
    expect(afterLogin(minh, '/approvals/sh-lasiesta-td26')).toBe('/approvals/sh-lasiesta-td26');
    expect(afterLogin(thuHa, '/quotes/q-0142')).toBe('/quotes/q-0142');
  });

  it('không có / không hợp lệ / trang đăng nhập hay 403 → trang đích', () => {
    expect(afterLogin(minh, undefined)).toBe('/');
    expect(afterLogin(minh, '/login')).toBe('/');
    expect(afterLogin(minh, '/403')).toBe('/');
    expect(afterLogin(minh, '//evil.example/approvals')).toBe('/');
    expect(afterLogin(minh, 'https://evil.example/')).toBe('/');
  });
});
