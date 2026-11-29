import { diffDays } from '@/lib/dates';
import { formatDate, localDateOf } from '@/lib/format';
import type { ISODate } from '@/types/common';
import { USER_STATUS_LABELS, type User } from '@/features/admin/services/user.types';
import type { Tour } from '@/features/tours/services/tours.types';
import type { AdminWork, TaskItem } from '../services/dashboard.types';
import { sortTasks, tasksSubtitle } from './task-helpers';

/** Tài khoản tạo quá số ngày này mà chưa đăng nhập lần nào thì nhắc Quản trị kiểm tra. */
export const NEVER_LOGGED_IN_DAYS = 7;
/** Quá số tài khoản bị khoá này thì gộp thành một thẻ. */
export const LOCKED_GROUP_AFTER = 3;

const usersLink = (params: Record<string, string>) => `/admin/users?${new URLSearchParams(params)}`;

/**
 * "Việc của tôi" của Quản trị — ghép từ danh sách người dùng và tour đang dùng chung:
 * - Tour dùng chung của người đã khoá / ngưng hoạt động: không ai còn sửa được → rà và gỡ chia sẻ.
 * - Tài khoản bị khoá: mở khoá nếu đúng người (vd nhập sai mật khẩu nhiều lần).
 * - Tài khoản tạo lâu mà chưa đăng nhập: kiểm tra email chào mừng hoặc khoá nếu không dùng.
 */
export function adminWork({
  users,
  tours,
  day,
  partnerCount,
}: {
  users: User[];
  tours: Tour[];
  day: ISODate;
  /** Số đối tác đại lý; null/undefined = chưa tải được → "—". */
  partnerCount?: number | null;
}): AdminWork {
  const byId = new Map(users.map((u) => [u.id, u]));
  const shared = tours.filter((t) => t.status === 'ACTIVE');

  const orphanTours: TaskItem[] = shared.flatMap((tour) => {
    const owner = byId.get(String(tour.createdBy));
    if (!owner || owner.status === 'active') return [];
    return [
      {
        id: `tour-${tour.id}`,
        kind: 'tour_owner_inactive' as const,
        title: tour.name,
        code: tour.code,
        reason: `Người tạo ${owner.name} đã ${USER_STATUS_LABELS[owner.status].toLowerCase()} — tour vẫn đang dùng chung, không ai sửa được.`,
        urgency: 'warning' as const,
        action: { label: 'Xem & gỡ chia sẻ', to: `/tours/${tour.id}` },
      },
    ];
  });

  const lockedUsers = users.filter((u) => u.status === 'locked');
  // Nhiều tài khoản bị khoá thì gộp một thẻ dẫn tới danh sách đã lọc, không làm ngập danh sách việc.
  const locked: TaskItem[] =
    lockedUsers.length > LOCKED_GROUP_AFTER
      ? [
          {
            id: 'locked-group',
            kind: 'user_locked',
            title: `${lockedUsers.length} tài khoản đang bị khoá`,
            reason: `Mở khoá tài khoản còn dùng, ngưng hoạt động tài khoản đã nghỉ. Gồm ${lockedUsers
              .slice(0, 3)
              .map((u) => u.name)
              .join(', ')}…`,
            urgency: 'warning',
            action: { label: 'Mở danh sách', to: usersLink({ status: 'locked' }) },
          },
        ]
      : lockedUsers.map((u) => ({
          id: `locked-${u.id}`,
          kind: 'user_locked' as const,
          title: u.name,
          code: u.employeeCode,
          reason: `Tài khoản đang bị khoá — mở khoá nếu đúng người cần dùng. ${u.email}`,
          urgency: 'warning' as const,
          action: { label: 'Mở người dùng', to: usersLink({ status: 'locked', q: u.email }) },
        }));

  const idle = users.filter(
    (u) =>
      u.status === 'active' &&
      !u.lastLoginAt &&
      diffDays(localDateOf(u.createdAt), day) >= NEVER_LOGGED_IN_DAYS,
  );
  const neverLoggedIn: TaskItem[] = idle.map((u) => ({
    id: `idle-${u.id}`,
    kind: 'user_never_logged_in' as const,
    title: u.name,
    code: u.employeeCode,
    reason: `Tạo ngày ${formatDate(u.createdAt)}, chưa đăng nhập lần nào — kiểm tra email chào mừng hoặc khoá nếu không dùng.`,
    urgency: 'normal' as const,
    at: u.createdAt,
    action: { label: 'Mở người dùng', to: usersLink({ q: u.email }) },
  }));

  const todo = sortTasks([...orphanTours, ...locked, ...neverLoggedIn]);
  const active = users.filter((u) => u.status === 'active').length;
  return {
    role: 'admin',
    // Không có việc thì không ghi "không còn việc nào" (ô trống bên dưới đã nói).
    subtitle: todo.length ? tasksSubtitle(todo.length) : '',
    todo,
    kpis: [
      {
        key: 'active-users',
        label: 'Người dùng hoạt động',
        value: active,
        format: 'count',
        note: `trên ${users.length} tài khoản`,
        link: usersLink({ status: 'active' }),
      },
      {
        key: 'locked-users',
        label: 'Tài khoản bị khoá',
        value: lockedUsers.length,
        format: 'count',
        link: usersLink({ status: 'locked' }),
      },
      {
        key: 'partners',
        label: 'Đối tác đại lý',
        value: partnerCount ?? null,
        format: 'count',
        link: '/partners',
      },
      {
        key: 'shared-tours',
        label: 'Tour đang mở',
        value: shared.length,
        format: 'count',
        link: '/tours',
      },
    ],
  };
}
