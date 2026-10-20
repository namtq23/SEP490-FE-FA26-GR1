import { RouteTabs } from '@/components/common/RouteTabs';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

/** Quản trị: Người dùng · Vai trò & quyền · Nhật ký (Tổng quản chỉ thấy Nhật ký). */
export function AdminTabs() {
  const { can } = usePermissions();
  const admin = !can('admin.view');
  return (
    <RouteTabs
      label="Quản trị"
      tabs={[
        { to: '/admin/users', label: 'Người dùng', hidden: admin },
        { to: '/admin/roles', label: 'Vai trò & quyền', hidden: admin },
        { to: '/admin/regions', label: 'Khu vực', hidden: admin },
        { to: '/admin/audit-log', label: 'Nhật ký', hidden: !can('audit.view') },
      ]}
    />
  );
}
