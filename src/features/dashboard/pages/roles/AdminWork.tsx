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

const SHORTCUTS: { label: string; hint: string; to: string; icon: LucideIcon; permission: Permission }[] = [
  {
    label: 'Người dùng',
    hint: 'Tạo, khoá, đổi vai trò',
    to: '/admin/users',
    icon: UsersRound,
    permission: 'admin.view',
  },
  {
    label: 'Vai trò & quyền',
    hint: 'Ma trận quyền theo vai trò',
    to: '/admin/roles',
    icon: ShieldCheck,
    permission: 'admin.view',
  },
  {
    label: 'Danh mục nền',
    hint: 'Mùa, phân khúc, hạng sao',
    to: '/settings/seasons',
    icon: Settings,
    permission: 'catalog.view',
  },
  {
    label: 'Chương trình dùng chung',
    hint: 'Xem và gỡ chia sẻ',
    to: '/tours',
    icon: Map,
    permission: 'tours.moderate',
  },
  {
    label: 'Nhật ký',
    hint: 'Ai đổi gì, lúc nào',
    to: '/admin/audit-log',
    icon: ScrollText,
    permission: 'audit.view',
  },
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
      <KpiRow kpis={work.kpis} />
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="flex flex-col gap-section-gap xl:col-span-2">
          {work.todo.length ? (
            <TaskList
              id="admin-todo"
              title="Cần xử lý"
              description="chương trình của người đã nghỉ · tài khoản bị khoá · chưa đăng nhập"
              tasks={work.todo}
            />
          ) : (
            <AllClear role="admin" description="Không có tài khoản hay chương trình dùng chung nào cần xử lý." />
          )}
        </div>
        <Panel id="admin-shortcuts" title="Quản trị nhanh">
          <ul className="flex flex-col px-2 pb-3">
            {shortcuts.map((s) => (
              <li key={s.to}>
                <Link
                  to={s.to}
                  className="group flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <s.icon aria-hidden className="size-4 shrink-0 text-ink-3" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body font-medium text-ink">{s.label}</span>
                    <span className="text-caption text-ink-3">{s.hint}</span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-3.5 text-ink-3 transition-transform group-hover:translate-x-0.5"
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
