import { Search } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ROLE_LABELS } from '@/lib/labels';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { cn } from '@/lib/utils';
import type { Id } from '@/types/common';
import { useUsers } from '../../hooks/use-admin';
import type { User } from '../../services/user.types';

interface UserPickerProps {
  selectedId: Id | null;
  onSelect: (user: User) => void;
}

/** Tìm người dùng theo tên, mã NV hoặc email để đặt quyền riêng. */
export function UserPicker({ selectedId, onSelect }: UserPickerProps) {
  const [q, setQ] = useState('');
  const search = useDebouncedValue(q.trim());
  const users = useUsers({ q: search, pageSize: 8 });
  const list = users.data?.data ?? [];

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="user-permission-search" className="text-caption font-medium text-ink-2">
        Chọn người dùng
      </label>
      <div className="relative">
        <Search aria-hidden className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-3" />
        <Input
          id="user-permission-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tên, mã NV hoặc email"
          className="pl-8"
          autoComplete="off"
        />
      </div>
      {users.isLoading ? (
        <Skeleton className="h-40 w-full" aria-label="Đang tìm người dùng" />
      ) : users.error ? (
        <p className="text-caption text-danger">Chưa tải được người dùng: {users.error.message}</p>
      ) : list.length === 0 ? (
        <p className="px-1 py-2 text-caption text-ink-3">Không có người dùng khớp “{search}”.</p>
      ) : (
        <ul
          className="flex flex-col divide-y divide-rule rounded-md border border-rule"
          aria-label="Kết quả tìm"
        >
          {list.map((u) => {
            const active = u.id === selectedId;
            return (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => onSelect(u)}
                  aria-current={active || undefined}
                  className={cn(
                    'flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring',
                    active && 'bg-primary-wash hover:bg-primary-wash',
                  )}
                >
                  <span className="text-table text-ink">
                    {u.name}
                    {u.status !== 'active' && (
                      <span className="ml-1 text-caption text-ink-3">(không hoạt động)</span>
                    )}
                  </span>
                  <span className="text-caption text-ink-3">
                    <span className="font-mono">{u.employeeCode ?? '—'}</span> · {ROLE_LABELS[u.role]} ·{' '}
                    {u.email}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
