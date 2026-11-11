import { Lock } from 'lucide-react';
import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { User } from '@/features/admin/services/user.types';
import type { Department } from '@/types/common';

interface OtherAccountsListProps {
  users: User[];
  onSelect: (user: User) => void;
  pending?: boolean;
}

const GROUPS: { key: Department | 'company'; label: string }[] = [
  { key: 'accommodation', label: DEPARTMENT_LABELS.accommodation },
  { key: 'restaurant_attraction', label: DEPARTMENT_LABELS.restaurant_attraction },
  { key: 'vehicle_visa', label: DEPARTMENT_LABELS.vehicle_visa },
  { key: 'company', label: 'Toàn công ty' },
];

/** "Tài khoản khác": nhân sự mẫu theo bộ phận (vd Đức · Nhân viên giá · Xe–Visa). Ngưng hoạt động thì ẩn. */
export function OtherAccountsList({ users, onSelect, pending }: OtherAccountsListProps) {
  const visible = users.filter((u) => u.status !== 'inactive');
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {GROUPS.map((group) => {
        const members = visible.filter((u) => (u.department ?? 'company') === group.key);
        if (!members.length) return null;
        return (
          <section key={group.key}>
            <h2 className="mb-1 font-sans text-label text-ink-3">{group.label}</h2>
            <ul className="divide-y divide-rule rounded-xl border border-rule bg-sheet shadow-card">
              {members.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={u.status !== 'active' || pending}
                    onClick={() => onSelect(u)}
                    title={u.status === 'locked' ? 'Tài khoản đang bị khoá' : undefined}
                    className={cn(
                      'flex h-row-comfort w-full items-center justify-between gap-2 px-3 text-left text-table hover:bg-sheet-2',
                      'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                    )}
                  >
                    <span className="font-semibold">{u.name}</span>
                    <span className="inline-flex items-center gap-1 text-caption text-ink-3">
                      {u.status === 'locked' && <Lock aria-label="Bị khoá" className="size-3" />}
                      {ROLE_LABELS[u.role]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
