import { describe, expect, it } from 'vitest';
import { DEFAULT_PERMISSION_MATRIX, type PermissionMatrix } from './permission-matrix';
import { can, editableServiceTypes } from './permissions';

const lan = { id: 'u-lan', role: 'staff' as const, department: 'accommodation' as const };
const minh = { id: 'u-minh', role: 'manager' as const, department: 'accommodation' as const };
const tuan = { id: 'u-tuan', role: 'department_head' as const, department: null };
const thuha = { id: 'u-thuha', role: 'seller' as const, department: null };
const quan = { id: 'u-quan', role: 'admin' as const, department: null };

describe('can() theo ma trận roles-permissions.md', () => {
  it('menu: chỉ hiện khi có ít nhất R', () => {
    expect(can(thuha, 'rates.view')).toBe(true);
    expect(can(thuha, 'price_sheets.view')).toBe(false);
    expect(can(lan, 'approvals.view')).toBe(false);
    expect(can(quan, 'my_work.view')).toBe(true);
    expect(can(quan, 'tours.moderate')).toBe(true);
    expect(can(quan, 'quotes.view')).toBe(false);
    expect(can(thuha, 'tours.moderate')).toBe(false);
    expect(can(quan, 'admin.view')).toBe(true);
    expect(can(tuan, 'audit.view')).toBe(false);
    expect(can(tuan, 'admin.view')).toBe(false);
  });

  it('phạm vi bộ phận: Nhân viên giá Lưu trú chỉ sửa khách sạn', () => {
    expect(can(lan, 'price_sheets.edit', { serviceType: 'hotel' })).toBe(true);
    expect(can(lan, 'price_sheets.edit', { serviceType: 'vehicle' })).toBe(false);
    expect(can(minh, 'approvals.approve', { serviceType: 'hotel' })).toBe(true);
    expect(can(minh, 'approvals.approve', { serviceType: 'visa' })).toBe(false);
    expect(can(tuan, 'approvals.approve', { serviceType: 'visa' })).toBe(true);
    expect(editableServiceTypes(lan)).toEqual(['hotel']);
    expect(editableServiceTypes(tuan)).toBeNull();
  });

  it('báo giá: Sale sửa của mình, Quản lý/Tổng quản xem tất cả', () => {
    expect(can(thuha, 'quotes.edit', { ownerId: 'u-thuha' })).toBe(true);
    expect(can(thuha, 'quotes.edit', { ownerId: 'u-linh' })).toBe(false);
    expect(can(thuha, 'quotes.view_all')).toBe(false);
    expect(can(minh, 'quotes.view_all')).toBe(true);
    expect(can(minh, 'quotes.edit')).toBe(false);
  });

  it('khảo sát: Quản lý nhận xét, Nhân viên giá lập phiếu', () => {
    expect(can(minh, 'surveys.review', { serviceType: 'hotel' })).toBe(true);
    expect(can(minh, 'surveys.edit', { serviceType: 'hotel' })).toBe(false);
    expect(can(lan, 'surveys.edit', { serviceType: 'hotel' })).toBe(true);
    expect(can(lan, 'surveys.review', { serviceType: 'hotel' })).toBe(false);
  });

  it('quy tắc dùng chung: Quản lý đề xuất, Tổng quản duyệt', () => {
    expect(can(minh, 'shared_rules.propose')).toBe(true);
    expect(can(minh, 'shared_rules.approve')).toBe(false);
    expect(can(tuan, 'shared_rules.approve')).toBe(true);
  });

  it('ma trận đổi → quyền đổi theo (Danh mục nền × Quản lý: E → R)', () => {
    const matrix: PermissionMatrix = {
      ...DEFAULT_PERMISSION_MATRIX,
      manager: { ...DEFAULT_PERMISSION_MATRIX.manager, catalog: 'R' },
    };
    expect(can(minh, 'catalog.edit')).toBe(true);
    expect(can(minh, 'catalog.edit', { matrix })).toBe(false);
    expect(can(minh, 'catalog.view', { matrix })).toBe(true);
  });

  it('không có người dùng → không có quyền', () => {
    expect(can(null, 'rates.view')).toBe(false);
  });
});
