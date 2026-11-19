import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Lock, LockOpen, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import { PlaceholderAware } from './PlaceholderAware';
import { UserStatusBadge, UserStatusHeader } from './UserStatusBadge';
import { formatDateTime } from '@/lib/format';
import {
  LAST_ADMIN_DELETE_MESSAGE,
  LAST_ADMIN_MESSAGE,
  type User,
  type UserStatus,
} from '../../services/user.types';
import { departmentText, isLastActiveAdmin, roleText } from '../../utils/user-utils';
import { USE_MOCK } from '@/lib/config';

export interface UserColumnOptions {
  users: User[];
  currentUserId?: string;
  onEdit: (u: User) => void;
  onStatus: (u: User, status: UserStatus) => void;
  onDelete: (u: User) => void;
}

/** Cột bảng Người dùng (S26): mã NV mono · họ tên + email · bộ phận · vai trò · trạng thái · đăng nhập gần nhất · ⋯. */
export function userColumns(o: UserColumnOptions): ColumnDef<User, unknown>[] {
  return [
    {
      accessorKey: 'employeeCode',
      header: 'Mã NV',
      cell: ({ row }) => (
        <span className="font-mono text-mono text-ink-2">{row.original.employeeCode ?? '—'}</span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Họ tên',
      cell: ({ row }) => (
        <div className="min-w-48 py-1">
          <div className="font-semibold text-ink">
            {row.original.name}
            {row.original.id === o.currentUserId && (
              <span className="ml-1.5 font-normal text-ink-3">(bạn)</span>
            )}
          </div>
          <div className="text-caption text-ink-3">{row.original.email}</div>
        </div>
      ),
    },
    {
      id: 'department',
      header: 'Bộ phận',
      accessorFn: (u) => departmentText(u),
      cell: ({ row }) => (
        <div>
          <PlaceholderAware text={departmentText(row.original)} />
          {row.original.title && <div className="text-caption text-ink-3">{row.original.title}</div>}
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Vai trò',
      accessorFn: (u) => roleText(u),
      cell: ({ row }) => <PlaceholderAware text={roleText(row.original)} />,
    },
    {
      accessorKey: 'status',
      // Không sắp xếp: tiêu đề chứa nút "?" giải thích, không lồng trong nút sắp xếp (đã có bộ lọc trạng thái).
      enableSorting: false,
      header: () => <UserStatusHeader />,
      cell: ({ row }) => <UserStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'lastLoginAt',
      header: 'Đăng nhập gần nhất',
      cell: ({ row }) =>
        row.original.lastLoginAt ? (
          <span className="num whitespace-nowrap text-ink-2">{formatDateTime(row.original.lastLoginAt)}</span>
        ) : (
          <span className="text-ink-3">Chưa đăng nhập</span>
        ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Thao tác</span>,
      meta: { align: 'right', className: 'w-10' },
      cell: ({ row }) => {
        const u = row.original;
        const last = isLastActiveAdmin(u, o.users) ? LAST_ADMIN_MESSAGE : undefined;
        const deleteReason =
          u.id === o.currentUserId
            ? 'Không thể xoá tài khoản của chính mình'
            : isLastActiveAdmin(u, o.users)
              ? LAST_ADMIN_DELETE_MESSAGE
              : // Đã đăng nhập = đã có nhật ký mang tên họ; nhật ký là bản chốt nên BE không cho xoá (issue #15).
                !USE_MOCK && u.lastLoginAt
                ? 'Đã có lịch sử thao tác — hãy Ngưng hoạt động thay vì xoá'
                : undefined;
        return (
          <RowMenu
            label={`Thao tác cho ${u.name}`}
            items={[
              { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => o.onEdit(u) },
              u.status === 'locked'
                ? { key: 'unlock', label: 'Mở khoá', icon: LockOpen, onSelect: () => o.onStatus(u, 'active') }
                : {
                    key: 'lock',
                    label: 'Khoá',
                    icon: Lock,
                    onSelect: () => o.onStatus(u, 'locked'),
                    disabledReason: last,
                    hidden: u.status === 'inactive',
                  },
              u.status === 'inactive'
                ? {
                    key: 'reactivate',
                    label: 'Kích hoạt lại',
                    icon: RotateCcw,
                    onSelect: () => o.onStatus(u, 'active'),
                  }
                : {
                    key: 'deactivate',
                    label: 'Ngưng hoạt động',
                    icon: Ban,
                    destructive: true,
                    separatorBefore: true,
                    onSelect: () => o.onStatus(u, 'inactive'),
                    disabledReason: last,
                  },
              {
                key: 'delete',
                label: 'Xoá vĩnh viễn',
                icon: Trash2,
                destructive: true,
                separatorBefore: true,
                onSelect: () => o.onDelete(u),
                disabledReason: deleteReason,
              },
            ]}
          />
        );
      },
    },
  ];
}
