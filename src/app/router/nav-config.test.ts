import { describe, expect, it } from 'vitest';
import { can } from '@/lib/permissions';
import type { Role } from '@/types/common';
import { visibleNav } from './nav-config';

const labels = (role: Role) => {
  const user = {
    id: 'x',
    role,
    department: role === 'staff' || role === 'manager' ? ('accommodation' as const) : null,
  };
  return visibleNav((p) => can(user, p), user).flatMap((g) => g.items.map((i) => i.label));
};

describe('Sidebar theo vai trò (stitch-screens.md)', () => {
  it('Sale', () =>
    expect(labels('seller')).toEqual([
      'Việc của tôi',
      'Đoàn khách',
      'Nhà cung cấp',
      'Kho giá',
      'Đối tác đại lý',
      'Yêu cầu tour',
      'Chương trình tour',
      'Báo giá',
      'Cấu hình', // mọi vai trò đều vào được (Hình nền)
      'Trợ giúp', // mọi vai trò đều thấy
    ]));
  it('Nhân viên giá', () =>
    expect(labels('staff')).toEqual([
      'Việc của tôi',
      'Nhà cung cấp',
      'Bảng giá',
      'Kho giá',
      'Đối tác đại lý',
      'Quy tắc giá',
      'Cấu hình',
      'Trợ giúp', // mọi vai trò đều thấy
    ]));
  it('Quản lý', () =>
    expect(labels('manager')).toEqual([
      'Việc của tôi',
      'Nhà cung cấp',
      'Bảng giá',
      'Duyệt giá',
      'Kho giá',
      'Đối tác đại lý',
      'Yêu cầu tour',
      'Chương trình tour',
      'Báo giá',
      'Quy tắc giá',
      'Báo cáo',
      'Cấu hình',
      'Trợ giúp', // mọi vai trò đều thấy
    ]));
  it('Tổng quản', () =>
    expect(labels('department_head')).toEqual([
      'Việc của tôi',
      'Nhà cung cấp',
      'Bảng giá',
      'Duyệt giá',
      'Kho giá',
      'Đối tác đại lý',
      'Yêu cầu tour',
      'Chương trình tour',
      'Báo giá',
      'Quy tắc giá',
      'Báo cáo',
      'Cấu hình',
      'Trợ giúp', // mọi vai trò đều thấy
    ]));
  it('Quản trị', () =>
    // Có Việc của tôi + Tour (chỉ xem tour dùng chung, gỡ chia sẻ); không có Báo giá/Bản nháp.
    // Nhà cung cấp: chỉ xem, để xoá NCC tạo nhầm (quyền supplier.delete).
    expect(labels('admin')).toEqual([
      'Việc của tôi',
      'Nhà cung cấp',
      'Đối tác đại lý',
      'Chương trình tour',
      'Cấu hình',
      'Quản trị',
      'Trợ giúp',
    ]));
});
