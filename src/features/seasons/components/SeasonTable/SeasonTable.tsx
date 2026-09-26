import type { Season, SeasonType, SeasonStatus } from '../../services/season.types';
import type { Id } from '@/types/common';
import { Badge } from '@/components';
import type { BadgeVariant } from '@/components';
import styles from './SeasonTable.module.css';

interface SeasonTableProps {
  items: Season[];
  loading?: boolean;
  onEdit: (season: Season) => void;
  onViewDetail: (season: Season) => void;
  onDuplicate: (season: Season) => void;
  onToggleStatus: (id: Id) => void;
  onDelete: (season: Season) => void;
}

const TYPE_CONFIG: Record<SeasonType, { label: string; variant: BadgeVariant }> = {
  peak: { label: '🔥 Cao điểm', variant: 'warning' },
  'off-peak': { label: '❄️ Thấp điểm', variant: 'info' },
  shoulder: { label: '🍂 Trung điểm', variant: 'default' },
  holiday: { label: '🎉 Lễ Tết', variant: 'danger' },
};

const STATUS_CONFIG: Record<SeasonStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Đang áp dụng', variant: 'success' },
  upcoming: { label: 'Sắp diễn ra', variant: 'primary' },
  expired: { label: 'Đã kết thúc', variant: 'default' },
  inactive: { label: 'Tạm ngưng', variant: 'danger' },
};

/** "2026-06-01" → { d: "01", m: "06", y: "2026" } */
function splitDate(dStr: string) {
  const [y = '', m = '', d = ''] = dStr.split('-');
  return { d, m, y };
}

/** Gộp năm khi hai ngày cùng năm: "01/06 – 31/08/2026" */
function formatDateRange(from: string, to: string): string {
  if (!from || !to) return '';
  const a = splitDate(from);
  const b = splitDate(to);
  if (a.y === b.y) return `${a.d}/${a.m} – ${b.d}/${b.m}/${b.y}`;
  return `${a.d}/${a.m}/${a.y} – ${b.d}/${b.m}/${b.y}`;
}

function calculateDays(from: string, to: string): number {
  if (!from || !to) return 0;
  const t1 = new Date(from).getTime();
  const t2 = new Date(to).getTime();
  const diff = Math.round((t2 - t1) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(0, diff);
}

function formatSurcharge(pct: number): string {
  return pct > 0 ? `+${pct}%` : `${pct}%`;
}

export function SeasonTable({
  items,
  loading = false,
  onEdit,
  onViewDetail,
  onDuplicate,
  onToggleStatus,
  onDelete,
}: SeasonTableProps) {
  if (loading) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>⏳</div>
          <p>Đang tải danh sách mùa du lịch...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🗓️</div>
          <p>Không tìm thấy mùa du lịch nào khớp với điều kiện lọc.</p>
        </div>
      </div>
    );
  }

  const getProgressColorClass = (pct: number) => {
    if (pct >= 80) return styles.progressFillHigh;
    if (pct >= 60) return styles.progressFillMedium;
    return styles.progressFillLow;
  };

  const getSurchargeClass = (pct: number) => {
    if (pct > 0) return styles.surchargePositive;
    if (pct < 0) return styles.surchargeNegative;
    return styles.surchargeZero;
  };

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Tên mùa</th>
            <th className={styles.colCenter}>Loại</th>
            <th>Thời gian</th>
            <th className={styles.colCenter}>Phụ thu</th>
            <th className={styles.colCenter}>Độ phủ</th>
            <th className={styles.colCenter}>Trạng thái</th>
            <th className={styles.colCenter}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((season) => {
            const typeInfo = TYPE_CONFIG[season.type] ?? { label: season.type, variant: 'default' };
            const statusInfo = STATUS_CONFIG[season.status] ?? { label: season.status, variant: 'default' };
            const days = calculateDays(season.fromDate, season.toDate);
            const coveragePercent =
              season.totalHotelsCount > 0
                ? Math.round((season.hotelCoverageCount / season.totalHotelsCount) * 100)
                : 0;
            const isActive = season.status === 'active';

            return (
              <tr key={season.id}>
                {/* 1. Tên mùa */}
                <td>
                  <div className={styles.seasonNameCol}>
                    <span className={styles.seasonName}>{season.name}</span>
                    {season.description && (
                      <span className={styles.seasonDesc} title={season.description}>
                        {season.description}
                      </span>
                    )}
                  </div>
                </td>

                {/* 2. Loại */}
                <td className={styles.colCenter}>
                  <Badge variant={typeInfo.variant}>{typeInfo.label}</Badge>
                </td>

                {/* 3. Thời gian */}
                <td>
                  <div className={styles.dateCol}>
                    <span className={styles.dateRange}>
                      {formatDateRange(season.fromDate, season.toDate)}
                    </span>
                    <span className={styles.dateDuration}>{days} ngày</span>
                  </div>
                </td>

                {/* 4. Phụ thu */}
                <td className={styles.colCenter}>
                  <span
                    className={`${styles.surchargeBadge} ${getSurchargeClass(season.defaultSurchargePercent)}`}
                  >
                    {formatSurcharge(season.defaultSurchargePercent)}
                  </span>
                </td>

                {/* 5. Độ phủ giá khách sạn */}
                <td className={styles.colCenter}>
                  <div
                    className={styles.coverageCol}
                    title={`${season.hotelCoverageCount}/${season.totalHotelsCount} khách sạn đã có giá`}
                  >
                    <span className={styles.coverageMeta}>
                      {season.hotelCoverageCount}/{season.totalHotelsCount} · {coveragePercent}%
                    </span>
                    <div className={styles.progressBar}>
                      <div
                        className={`${styles.progressFill} ${getProgressColorClass(coveragePercent)}`}
                        style={{ width: `${Math.min(100, coveragePercent)}%` }}
                      />
                    </div>
                  </div>
                </td>

                {/* 6. Trạng thái */}
                <td className={styles.colCenter}>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                </td>

                {/* 7. Thao tác */}
                <td className={styles.colCenter}>
                  <div className={styles.actionsCell}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Xem chi tiết độ phủ theo địa bàn & danh sách khách sạn"
                      aria-label="Xem chi tiết mùa"
                      onClick={() => onViewDetail(season)}
                    >
                      👁
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Chỉnh sửa thông tin mùa"
                      aria-label="Sửa mùa"
                      onClick={() => onEdit(season)}
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Nhân bản mùa sang năm tiếp theo"
                      aria-label="Nhân bản mùa"
                      onClick={() => onDuplicate(season)}
                    >
                      📑
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title={isActive ? 'Tạm ngưng mùa' : 'Kích hoạt mùa'}
                      aria-label={isActive ? 'Tạm ngưng mùa' : 'Kích hoạt mùa'}
                      onClick={() => onToggleStatus(season.id)}
                    >
                      {isActive ? '⏸' : '▶'}
                    </button>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                      title="Xóa mùa du lịch"
                      aria-label="Xóa mùa"
                      onClick={() => onDelete(season)}
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
