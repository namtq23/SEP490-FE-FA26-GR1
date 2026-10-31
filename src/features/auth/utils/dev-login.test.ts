import { describe, expect, it } from 'vitest';
import { SEED_USERS } from '@/mocks/seed/users';
import { devLoginFor } from './dev-login';

describe('devLoginFor', () => {
  it('maps each demo card to the BE dev account with the same role and department', () => {
    const byId = Object.fromEntries(SEED_USERS.map((u) => [u.id, devLoginFor(u)]));
    expect(byId).toMatchObject({
      'u-tuan': 'TQ-01',
      'u-minh': 'QL-LT',
      'u-lan': 'NV-LT',
      'u-thuha': 'SALE-01',
      'u-quan': 'QT-ADMIN',
      'u-hung': 'QL-XV',
      'u-duc': 'NV-XV',
      'u-hang': 'QL-NH',
      'u-mai': 'NV-NH',
    });
  });

  it('returns null for a manager or staff without a department', () => {
    expect(devLoginFor({ role: 'manager', department: null })).toBeNull();
  });
  it('offers the restaurant-attraction employee as a primary quick-login card', () => {
    const user = SEED_USERS.find((u) => u.id === 'u-mai')!;
    expect(user.isDemoPrimary).toBe(true);
    expect(devLoginFor(user)).toBe('NV-NH');
  });
});
