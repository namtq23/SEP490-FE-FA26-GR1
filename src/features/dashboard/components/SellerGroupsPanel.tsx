import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { USE_MOCK } from '@/lib/config';
import { httpClient } from '@/lib/http-client';
import { GROUP_BOARD_COLUMNS } from '@/features/group-operations/group-status';
import type { Group } from '@/features/group-operations/types';

/**
 * Khối "Đoàn của tôi" trên dashboard Seller, tách khỏi số liệu báo giá: đếm đoàn theo trạng thái vận hành
 * (Chuẩn bị / Đang chạy / Chờ feedback / Hoàn tất / Huỷ), bấm để mở trang đoàn.
 */
export function SellerGroupsPanel() {
  const groups = useQuery({
    queryKey: ['group-operations', 'dashboard'],
    queryFn: () => httpClient.get<Group[]>('/group-operations'),
    enabled: !USE_MOCK,
  });
  if (USE_MOCK || groups.isError) return null;
  const count = (status: string) => groups.data?.filter((g) => g.status === status).length ?? 0;
  return (
    <section
      aria-labelledby="seller-groups"
      className="flex flex-col gap-3 rounded-xl border border-rule bg-card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="seller-groups" className="text-section font-semibold text-ink">
          Đoàn của tôi
        </h2>
        <Link to="/customer-groups" className="text-caption text-primary hover:underline">
          Mở danh sách đoàn
        </Link>
      </div>
      {groups.isPending ? (
        <p className="text-caption text-ink-3">Đang tải…</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {GROUP_BOARD_COLUMNS.map((status) => (
            <li key={status} className="flex items-center justify-between gap-2">
              <StatusBadge entity="groupStatus" status={status} />
              <span className="text-body font-semibold text-ink tabular-nums">{count(status)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-caption text-ink-3">Đoàn tự tạo khi khách xác nhận báo giá.</p>
    </section>
  );
}
