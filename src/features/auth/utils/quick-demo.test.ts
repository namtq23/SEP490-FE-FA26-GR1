import { describe, expect, it } from 'vitest';
import { SEED_USERS } from '@/mocks/seed/users';
import { isQuickDemo, QUICK_DEMO_IDS } from './quick-demo';

describe('isQuickDemo', () => {
  it('keeps only the requested demo roles in quick login', () => {
    expect(SEED_USERS.filter(isQuickDemo).map((user) => user.id)).toEqual([
      'u-tuan',
      'u-hoa',
      'u-minh',
      'u-thuha',
      'u-quan',
      'u-hang',
      'u-linh',
    ]);
  });

  it('moves other roles and employees to the other accounts section', () => {
    expect(isQuickDemo(SEED_USERS.find((user) => user.id === 'u-lan')!)).toBe(false);
    expect(isQuickDemo(SEED_USERS.find((user) => user.id === 'u-hung')!)).toBe(false);
    expect(isQuickDemo(SEED_USERS.find((user) => user.id === 'u-duc')!)).toBe(false);
    expect(isQuickDemo(SEED_USERS.find((user) => user.id === 'u-mai')!)).toBe(false);
  });

  it('does not rely on the legacy isDemoPrimary flag', () => {
    expect(QUICK_DEMO_IDS).toHaveLength(7);
  });
});
