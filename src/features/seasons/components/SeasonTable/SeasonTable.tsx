import type { Season, SeasonType, SeasonStatus } from '../../services/season.types';
import type { Id } from '@/types/common';
import { Badge, Button } from '@/components';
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

function formatDate(dStr: string): string {
  if (!dStr) return '';
  const parts = dStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dStr;
}

function calculateDays(from: string, to: string): number {
  if (!from || !to) return 0;
  const t1 = new Date(from).getTime();
  const t2 = new Date(to).getTime();
  const diff = Math.round((t2 - t1) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(0, diff);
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

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Mã &amp; Tên Mùa Du Lịch</th>
            <th>Loại &amp; Năm</th>
            <th>Thời Gian Hiệu Lực</th>
            <th>Ưu Tiên &amp; Phụ Thu</th>
            <th>Độ Phủ Giá Khách Sạn</th>
            <th>Trạng Thái</th>
            <th style={{ textAlign: 'right' }}>Thao Tác Quản Trị</th>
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

            return (
              <tr key={season.id}>
                {/* 1. Mã & Tên mùa */}
                <td>
                  <div className={styles.seasonNameCol}>
                    <div className={styles.seasonHeaderRow}>
                      <span className={styles.seasonCode}>{season.code}</span>
                      <span className={styles.seasonName}>{season.name}</span>
                    </div>
                    {season.description && (
                      <span className={styles.seasonDesc} title={season.description}>
                        {season.description}
                      </span>
                    )}
                  </div>
                </td>

                {/* 2. Loại & Năm */}
                <td>
                  <div className={styles.typeYearCol}>
                    <Badge variant={typeInfo.variant}>{typeInfo.label}</Badge>
                    <span className={styles.yearText}>Năm: <strong>{season.year}</strong></span>
                  </div>
                </td>

                {/* 3. Thời gian hiệu lực */}
                <td>
                  <div className={styles.dateCol}>
                    <div className={styles.dateRange}>
                      <span>📅 {formatDate(season.fromDate)}</span>
                      <span>➔</span>
                      <span>{formatDate(season.toDate)}</span>
                    </div>
                    <span className={styles.dateDuration}>Thời lượng: {days} ngày</span>
                  </div>
                </td>

                {/* 4. Ưu tiên & Phụ thu */}
                <td>
                  <div className={styles.priorityCol}>
                    <span className={styles.priorityBadge}>
                      Độ ưu tiên: {season.priority}/10
                    </span>
                    <span
                      className={`${styles.surchargeBadge} ${
                        season.defaultSurchargePercent > 0
                          ? styles.surchargePositive
                          : season.defaultSurchargePercent < 0
                          ? styles.surchargeNegative
                          : styles.surchargeZero
                      }`}
                    >
                      {season.defaultSurchargePercent > 0 ? `+${season.defaultSurchargePercent}%` : `${season.defaultSurchargePercent}%`} phụ thu
                    </span>
                  </div>
                </td>

                {/* 5. Độ phủ giá khách sạn */}
                <td>
                  <div className={styles.coverageCol}>
                    <div className={styles.coverageMeta}>
                      <span className={styles.coverageNumber}>
                        {season.hotelCoverageCount}/{season.totalHotelsCount} KS
                      </span>
                      <span className={styles.coveragePercent}>{coveragePercent}%</span>
                    </div>
                    <div className={styles.progressBar}>
                      <div
                        className={`${styles.progressFill} ${getProgressColorClass(coveragePercent)}`}
                        style={{ width: `${Math.min(100, coveragePercent)}%` }}
                      />
                    </div>
                  </div>
                </td>

                {/* 6. Trạng thái */}
                <td>
                  <div className={styles.statusCol}>
                    <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    <button
                      type="button"
                      className={styles.toggleBtn}
                      onClick={() => onToggleStatus(season.id)}
                      title={season.status === 'active' ? 'Tạm ngưng mùa' : 'Kích hoạt mùa'}
                    >
                      {season.status === 'active' ? '⏸ Khóa' : '▶ Bật'}
                    </button>
                  </div>
                </td>

                {/* 7. Thao tác */}
                <td>
                  <div className={styles.actionsCell}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetail(season)}
                      title="Xem chi tiết độ phủ theo địa bàn & danh sách khách sạn"
                    >
                      Chi tiết
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onEdit(season)}
                      title="Chỉnh sửa thông tin mùa"
                    >
                      Sửa
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onDuplicate(season)}
                      title="Nhân bản mùa sang năm tiếp theo"
                    >
                      Nhân bản
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDelete(season)}
                      title="Xóa mùa du lịch"
                    >
                      Xóa
                    </Button>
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
