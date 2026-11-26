import { describe, expect, it } from 'vitest';
import { SEED_ROLES } from '@/features/admin/services/role-permission.mock-data';
import { can } from './permissions';
import { levelsFromCodes, matrixFromCodes } from './permission-from-codes';
import { DEFAULT_PERMISSION_MATRIX } from './permission-matrix';

const codesOf = (code: string) => SEED_ROLES.find((r) => r.code === code)!.permissions;

describe('levelsFromCodes — quyền BE mặc định khớp ma trận FE', () => {
  it('Nhân viên giá, Quản lý, Quản trị giữ nguyên mức mặc định', () => {
    expect(levelsFromCodes('staff', codesOf('NHAN_VIEN_GIA'))).toEqual(DEFAULT_PERMISSION_MATRIX.staff);
    expect(levelsFromCodes('manager', codesOf('QUAN_LY'))).toEqual(DEFAULT_PERMISSION_MATRIX.manager);
    expect(levelsFromCodes('admin', codesOf('QUAN_TRI'))).toEqual(DEFAULT_PERMISSION_MATRIX.admin);
  });

  it('Sale: báo giá E (của mình); BE cho xem bảng giá & danh mục → R', () => {
    const l = levelsFromCodes('seller', codesOf('SALE'));
    expect(l.quotes).toBe('E');
    expect(l.price_entry).toBe('R');
    expect(l.catalog).toBe('R');
    expect(l.price_approval).toBe('none');
  });

  it('Quản trị kiêm Sale (seed QT-ADMIN): không có quyền báo giá/tour, vẫn kiểm duyệt tour', () => {
    const codes = [...codesOf('QUAN_TRI'), ...codesOf('SALE')];
    const l = levelsFromCodes('admin', codes);
    expect(l.quotes).toBe('none');
    expect(l.my_work).toBe('R');
    const admin = { id: 'u-quan', role: 'admin' as const, department: null };
    const matrix = matrixFromCodes('admin', codes);
    expect(can(admin, 'quotes.edit', { matrix })).toBe(false);
    expect(can(admin, 'tours.moderate', { matrix })).toBe(true);
  });

  it('Tổng quản không có price_sheet.approve → Duyệt giá chỉ xem; không vào được Quản trị', () => {
    const l = levelsFromCodes('department_head', codesOf('TONG_QUAN'));
    expect(l.price_approval).toBe('R');
    expect(l.admin).toBe('none');
  });
});

describe('levelsFromCodes — quản trị đổi quyền', () => {
  it('cấp thêm price_sheet.approve cho Sale → thấy Duyệt giá', () => {
    const l = levelsFromCodes('seller', [...codesOf('SALE'), 'price_sheet.approve']);
    expect(l.price_approval).toBe('A');
  });

  it('cấp quyền sửa cho vai trò theo bộ phận → E, vai trò khác → F', () => {
    expect(levelsFromCodes('staff', [...codesOf('NHAN_VIEN_GIA'), 'rule.manage']).rules).toBe('E');
    expect(levelsFromCodes('seller', [...codesOf('SALE'), 'rule.manage']).rules).toBe('F');
  });

  it('bỏ quyền sửa → còn xem; bỏ hết → không thấy', () => {
    const noEdit = codesOf('QUAN_LY').filter((c) => c !== 'supplier.manage');
    expect(levelsFromCodes('manager', noEdit).suppliers).toBe('R');
    const none = noEdit.filter((c) => c !== 'supplier.view');
    expect(levelsFromCodes('manager', none).suppliers).toBe('none');
  });

  it('Kho giá chỉ có R; khu vực BE chưa có mã quyền giữ mặc định', () => {
    const l = levelsFromCodes('manager', codesOf('QUAN_LY'));
    expect(l.rates).toBe('R');
    expect(l.reports).toBe(DEFAULT_PERMISSION_MATRIX.manager.reports);
    expect(l.shared_rules).toBe(DEFAULT_PERMISSION_MATRIX.manager.shared_rules);
  });

  it('matrixFromCodes chỉ thay hàng của vai trò đang đăng nhập; can() đọc theo', () => {
    const matrix = matrixFromCodes('seller', [...codesOf('SALE'), 'rule.view']);
    expect(matrix.staff).toEqual(DEFAULT_PERMISSION_MATRIX.staff);
    const seller = { id: 'u1', role: 'seller' as const };
    expect(can(seller, 'rules.view', { matrix })).toBe(true);
    expect(can(seller, 'rules.edit', { matrix })).toBe(false);
  });
});
