import { describe, expect, it } from 'vitest';
import { SEED_USERS } from '@/mocks/seed/users';
import { devLoginFor } from './dev-login';

describe('devLoginFor', () => {
  it('maps each demo card to the BE dev account with the same role and department', () => {
    const byId = Object.fromEntries(SEED_USERS.map((u) => [u.id, devLoginFor(u)]));
    expect(byId).toMatchObject({
      'u-tuan': 'TQ-01',
      'u-hoa': 'TBPS-01',
      'u-minh': 'QL-LT',
      'u-lan': 'NV-LT',
      'u-thuha': 'SALE-01',
      'u-linh': 'SALE-02',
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
  it('keeps the restaurant-attraction employee out of the primary quick-login cards', () => {
    const user = SEED_USERS.find((u) => u.id === 'u-mai')!;
    expect(user.isDemoPrimary).toBe(false);
    expect(devLoginFor(user)).toBe('NV-NH');
  });

  it('gives each active seller card a separate BE account and removes Vy from demo login', () => {
    expect(devLoginFor({ id: 'u-thuha', role: 'seller' })).toBe('SALE-01');
    expect(devLoginFor({ id: 'u-linh', role: 'seller' })).toBe('SALE-02');
    expect(devLoginFor({ id: 'u-vy', role: 'seller' })).toBeNull();
  });
});
