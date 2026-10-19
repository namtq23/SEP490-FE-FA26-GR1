import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';

export interface RouteTab {
  to: string;
  label: string;
  /** Ẩn tab khi thiếu quyền. */
  hidden?: boolean;
}

/** Tab điều hướng giữa các trang con (Quy tắc giá, Cấu hình, Quản trị) — mỗi tab một URL. */
export function RouteTabs({ tabs, label }: { tabs: RouteTab[]; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 border-b border-rule-strong">
      {tabs
        .filter((t) => !t.hidden)
        .map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end
            className={({ isActive }) =>
              cn(
                '-mb-px border-b-2 border-transparent px-3 py-2 text-table text-ink-3 transition-colors hover:text-ink',
                'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                isActive && 'border-primary font-semibold text-ink',
              )
            }
          >
            {t.label}
          </NavLink>
        ))}
    </nav>
  );
}
