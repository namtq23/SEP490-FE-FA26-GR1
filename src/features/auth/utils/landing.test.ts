import { describe, expect, it } from 'vitest';
import { DEFAULT_PERMISSION_MATRIX } from '@/lib/permission-matrix';
import { landingPath } from './landing';

describe('Trang đích theo vai trò', () => {
  it('mọi vai trò → Việc của tôi', () => {
    expect(landingPath({ id: 'u-quan', role: 'admin' })).toBe('/');
    expect(landingPath({ id: 'u-lan', role: 'staff', department: 'accommodation' })).toBe('/');
    expect(landingPath({ id: 'u-thuha', role: 'seller' })).toBe('/');
    expect(landingPath(null)).toBe('/login');
  });

  it('ma trận ẩn Việc của tôi → rơi về mục còn xem được', () => {
    const matrix = {
      ...DEFAULT_PERMISSION_MATRIX,
      seller: { ...DEFAULT_PERMISSION_MATRIX.seller, my_work: 'none' as const },
    };
    expect(landingPath({ id: 'u-thuha', role: 'seller' }, matrix)).toBe('/quotes');
  });
});
