import { describe, expect, it } from 'vitest';
import type { User } from '@/features/admin/services/user.types';
import type { Tour } from '@/features/tours/services/tours.types';
import { adminWork } from './admin-work';

const DAY = '2026-11-19';
const user = (id: string, patch: Partial<User> = {}): User => ({
  id,
  name: `Người ${id}`,
  shortName: id,
  email: `${id}@bbk.local`,
  role: 'seller',
  department: null,
  status: 'active',
  isDemoPrimary: false,
  createdAt: '2026-10-01T02:00:00.000Z',
  lastLoginAt: '2026-11-18T02:00:00.000Z',
  ...patch,
});
const tour = (id: number, createdBy: number, status = 'ACTIVE'): Tour => ({
  id,
  code: `TM-000${id}`,
  name: `Tour ${id}`,
  description: null,
  durationDays: 3,
  status,
  createdBy,
  createdByName: `Người ${createdBy}`,
  tourRequestId: null,
});

describe('Việc của tôi — Quản trị', () => {
  const users = [
    user('1'),
    user('2', { status: 'locked' }),
    user('3', { status: 'inactive' }),
    user('4', { lastLoginAt: undefined, createdAt: '2026-11-01T02:00:00.000Z' }),
    user('5', { lastLoginAt: undefined, createdAt: '2026-11-17T02:00:00.000Z' }),
  ];
  const tours = [tour(1, 1), tour(2, 2), tour(3, 3), tour(4, 3, 'DRAFT')];
  const work = adminWork({ users, tours, day: DAY });

  it('tour dùng chung của người đã khoá/ngưng → việc gỡ chia sẻ; bỏ qua tour nháp và tour của người còn hoạt động', () => {
    const toursTodo = work.todo.filter((t) => t.kind === 'tour_owner_inactive');
    expect(toursTodo.map((t) => t.action.to)).toEqual(['/tours/2', '/tours/3']);
    expect(toursTodo[0]?.reason).toContain('bị khoá');
  });

  it('tài khoản bị khoá và tài khoản tạo ≥ 7 ngày chưa đăng nhập; việc cần làm xếp trước', () => {
    expect(work.todo.filter((t) => t.kind === 'user_locked').map((t) => t.title)).toEqual(['Người 2']);
    expect(work.todo.filter((t) => t.kind === 'user_never_logged_in').map((t) => t.title)).toEqual([
      'Người 4',
    ]);
    expect(work.todo.at(-1)?.kind).toBe('user_never_logged_in');
    expect(work.subtitle).toBe('4 việc cần xử lý');
  });

  it('quá 3 tài khoản bị khoá → gộp một thẻ dẫn tới danh sách đã lọc', () => {
    const many = [1, 2, 3, 4].map((i) => user(`L${i}`, { status: 'locked' }));
    const grouped = adminWork({ users: many, tours: [], day: DAY });
    expect(grouped.todo).toHaveLength(1);
    expect(grouped.todo[0]).toMatchObject({
      title: '4 tài khoản đang bị khoá',
      action: { to: '/admin/users?status=locked' },
    });
    expect(grouped.kpis[1]?.value).toBe(4);
  });

  it('KPI: người dùng hoạt động, bị khoá, chưa đăng nhập, tour dùng chung', () => {
    expect(work.kpis.map((k) => [k.key, k.value])).toEqual([
      ['active-users', 3],
      ['locked-users', 1],
      ['never-logged-in', 1],
      ['shared-tours', 3],
    ]);
    expect(work.kpis[1]?.link).toBe('/admin/users?status=locked');
  });
});
