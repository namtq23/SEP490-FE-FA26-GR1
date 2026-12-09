import { CircleCheck } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import type { Permission } from '@/lib/permissions';
import type { Role } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

const SHORTCUTS: Partial<Record<Role, { label: string; to: string; permission: Permission }[]>> = {
  seller: [
    { label: 'Tạo báo giá', to: '/quotes/new', permission: 'quotes.edit' },
    { label: 'Mở Kho giá', to: '/rates', permission: 'rates.view' },
  ],
  staff: [
    { label: 'Tạo bảng giá', to: '/price-sheets/new', permission: 'price_sheets.edit' },
    { label: 'Mở Kho giá', to: '/rates', permission: 'rates.view' },
  ],
  manager: [
    { label: 'Mở hàng đợi duyệt', to: '/approvals', permission: 'approvals.view' },
    { label: 'Quy tắc giá', to: '/rules', permission: 'rules.view' },
  ],
  admin: [
    { label: 'Quản lý người dùng', to: '/admin/users', permission: 'admin.view' },
    { label: 'Xem nhật ký', to: '/admin/audit-log', permission: 'audit.view' },
  ],
  sales_head: [
    { label: 'Mở báo giá', to: '/quotes', permission: 'quotes.view' },
    { label: 'Đối tác đại lý', to: '/partners', permission: 'quotes.view' },
  ],
  department_head: [
    { label: 'Mở báo cáo', to: '/reports', permission: 'reports.view' },
    { label: 'Quy tắc dùng chung', to: '/rules/shared', permission: 'shared_rules.view' },
  ],
};

/** "Không còn việc nào." + 2 lối tắt theo vai trò (chỉ lối tắt có quyền). Chỉ số vẫn hiện ở trên. */
export function AllClear({ role, description }: { role: Role; description?: string }) {
  const { can } = usePermissions();
  const links = (SHORTCUTS[role] ?? []).filter((s) => can(s.permission));
  return (
    <EmptyState
      icon={CircleCheck}
      title="Không còn việc nào."
      description={description ?? 'Việc mới sẽ hiện ở đây ngay khi có.'}
      action={
        links.length ? (
          <div className="flex flex-wrap justify-center gap-2">
            {links.map((s, i) => (
              <Button key={s.to} asChild variant={i === 0 ? 'default' : 'outline'}>
                <Link to={s.to}>{s.label}</Link>
              </Button>
            ))}
          </div>
        ) : undefined
      }
    />
  );
}
