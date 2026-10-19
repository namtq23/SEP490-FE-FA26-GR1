import { PageHeader } from '@/components/common/PageHeader';
import { AdminTabs } from '../components/AdminTabs';

/**
 * S27 — Quản trị › Vai trò & quyền.
 * Tạm để trống: ma trận quyền của FE (5 role × 12 area × F/E/A/R/none) chỉ có ở mock,
 * chưa tích hợp với model phân quyền của BE (role + permission code qua role_permission).
 */
export function RolesPermissionsPage() {
  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader title="Quản trị" description="Vai trò & quyền" />
      <AdminTabs />
    </div>
  );
}
