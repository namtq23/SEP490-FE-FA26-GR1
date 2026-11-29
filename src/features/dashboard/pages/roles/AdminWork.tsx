import { Link } from 'react-router';
import {
  ArrowRight,
  Map,
  ScrollText,
  Settings,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { Permission } from '@/lib/permissions';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { AdminWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';
import { Panel } from '../../components/panels/Panel';
import { TaskList } from '../../components/TaskCard';

/** Cỡ chữ to hơn cho màn Quản trị, giống các trang /admin (xem styles/type-scale.css). */
export const ADMIN_TYPE_SCALE = 'type-scale-lg';

const SHORTCUTS: { label: string; to: string; icon: LucideIcon; permission: Permission }[] = [
  { label: 'Người dùng', to: '/admin/users', icon: UsersRound, permission: 'admin.view' },
  { label: 'Vai trò & quyền', to: '/admin/roles', icon: ShieldCheck, permission: 'admin.view' },
  { label: 'Mùa, phân khúc, hạng sao', to: '/settings/seasons', icon: Settings, permission: 'catalog.view' },
  { label: 'Chương trình dùng chung', to: '/tours', icon: Map, permission: 'tours.moderate' },
  { label: 'Nhật ký', to: '/admin/audit-log', icon: ScrollText, permission: 'audit.view' },
];

/**
 * Quản trị: việc về tài khoản và chương trình dùng chung. Không có tạo tour/báo giá — Quản trị chỉ giữ hệ thống
 * chạy đúng người, đúng quyền, và gỡ chương trình dùng chung không còn ai chịu trách nhiệm.
 */
export function AdminWorkView({ work }: { work: AdminWork }) {
  const { can } = usePermissions();
  const shortcuts = SHORTCUTS.filter((s) => can(s.permission));
  return (
    <>
      <KpiRow kpis={work.kpis} layout="bottom" />
      <div className="grid items-start gap-section-gap xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-section-gap">
          {work.todo.length ? (
            <TaskList
              id="admin-todo"
              title="Cần xử lý"
              description="chương trình của người đã nghỉ · tài khoản bị khoá · chưa đăng nhập"
              tasks={work.todo}
            />
          ) : (
            <AllClear
              role="admin"
              description="Không có tài khoản hay chương trình dùng chung nào cần xử lý."
            />
          )}
        </div>
        <Panel id="admin-shortcuts" title="Quản trị nhanh">
          <ul className="-mx-3 flex flex-col">
            {shortcuts.map((s) => (
              <li key={s.to}>
                <Link
                  to={s.to}
                  className="group flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <s.icon
                    aria-hidden
                    className="size-4.5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5"
                  />
                  <span className="min-w-0 flex-1 text-body font-medium text-ink transition-transform group-hover:translate-x-0.5">
                    {s.label}
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
