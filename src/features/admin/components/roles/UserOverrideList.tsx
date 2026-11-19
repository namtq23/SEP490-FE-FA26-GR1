import { Minus, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Id } from '@/types/common';
import { useUsersWithOverrides } from '../../hooks/use-user-permissions';
import type { UserWithOverrides } from '../../services/user-permission.types';

interface UserOverrideListProps {
  selectedId: Id | null;
  onSelect: (user: UserWithOverrides) => void;
}

/** "Người dùng đang có quyền riêng": ai được cho thêm (+) / bớt (−) quyền gì so với vai trò. */
export function UserOverrideList({ selectedId, onSelect }: UserOverrideListProps) {
  const query = useUsersWithOverrides();
  const list = query.data ?? [];

  return (
    <section aria-labelledby="user-override-list-title" className="flex flex-col gap-2">
      <h3 id="user-override-list-title" className="text-caption font-medium text-ink-2">
        Người dùng đang có quyền riêng {query.data && <span className="text-ink-3">({list.length})</span>}
      </h3>
      {query.isLoading ? (
        <Skeleton className="h-24 w-full" aria-label="Đang tải danh sách quyền riêng" />
      ) : query.error ? (
        <p className="text-caption text-danger">Chưa tải được: {query.error.message}</p>
      ) : list.length === 0 ? (
        <p className="rounded-md border border-dashed border-rule px-3 py-3 text-caption text-ink-3">
          Chưa ai có quyền riêng — mọi người đang dùng đúng quyền của vai trò.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-rule rounded-md border border-rule">
          {list.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onSelect(u)}
                aria-current={u.id === selectedId || undefined}
                className={cn(
                  'flex w-full flex-col items-start gap-1 px-3 py-2 text-left hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring',
                  u.id === selectedId && 'bg-primary-wash hover:bg-primary-wash',
                )}
              >
                <span className="text-table text-ink">
                  {u.name} <span className="font-mono text-caption text-ink-3">{u.employeeCode}</span>
                  <span className="text-caption text-ink-3">
                    {' '}
                    · {u.roles.map((r) => r.name).join(', ') || '—'}
                  </span>
                </span>
                <span className="flex flex-wrap gap-1">
                  {u.overrides.map((o) => (
                    <Badge
                      key={o.code}
                      variant={o.effect === 'GRANT' ? 'success' : 'danger'}
                      title={`${o.effect === 'GRANT' ? 'Cho thêm' : 'Bớt'}: ${o.name} (${o.code})`}
                    >
                      {o.effect === 'GRANT' ? <Plus aria-hidden /> : <Minus aria-hidden />}
                      <span className="sr-only">{o.effect === 'GRANT' ? 'Cho thêm' : 'Bớt'}:</span>
                      {o.name}
                    </Badge>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
