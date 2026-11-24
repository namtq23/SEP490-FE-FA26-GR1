import { describe, it, expect } from 'vitest';
import { isGroupSeller, isVisaTransport } from './role-access';
import { visibleNav } from '@/app/router/nav-config';
describe('Phân vai Đoàn khách và Xe–Visa', () => {
  it('seller chỉ có Đoàn khách, không có khu vực xử lý', () => {
    const user = { role: 'seller' as const, department: 'sales' as const };
    const items = visibleNav(() => true, user).flatMap((g) => g.items.map((i) => i.key));
    expect(items).toContain('customer-groups');
    expect(items).not.toContain('visa-transport');
    expect(isGroupSeller(user)).toBe(true);
    expect(isVisaTransport(user)).toBe(false);
  });
  it('nhân viên xe visa chỉ có hàng đợi chuyên trách', () => {
    const user = { role: 'staff' as const, department: 'vehicle_visa' as const };
    const items = visibleNav(() => true, user).flatMap((g) => g.items.map((i) => i.key));
    expect(items).toContain('visa-transport');
    expect(items).not.toContain('customer-groups');
  });
  it('staff lưu trú không vào khu vực xe visa dù có quyền giá', () => {
    const user = { role: 'staff' as const, department: 'accommodation' as const };
    expect(isVisaTransport(user)).toBe(false);
    expect(isGroupSeller(user)).toBe(false);
    expect(
      visibleNav(() => true, user)
        .flatMap((g) => g.items)
        .some((i) => ['customer-groups', 'visa-transport'].includes(i.key)),
    ).toBe(false);
  });
});
