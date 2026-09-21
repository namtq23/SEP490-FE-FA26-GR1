import type { SharedRuleStatsSummary, SharedRuleStatus } from '../../services/sharedRule.types';
import styles from './SharedRuleStats.module.css';

interface SharedRuleStatsProps {
  stats: SharedRuleStatsSummary;
  activeFilter: SharedRuleStatus | 'all';
  onFilterChange: (status: SharedRuleStatus | 'all') => void;
}

export function SharedRuleStats({ stats, activeFilter, onFilterChange }: SharedRuleStatsProps) {
  return (
    <div className={styles.grid}>
      {/* Card 1: Chờ duyệt */}
      <div
        className={`${styles.card} ${styles.warning} ${
          activeFilter === 'pending' ? styles.cardActive : ''
        }`}
        onClick={() => onFilterChange(activeFilter === 'pending' ? 'all' : 'pending')}
      >
        <div className={styles.header}>
          <span className={styles.label}>Đề xuất chờ duyệt</span>
          <div className={styles.iconWrap}>⏳</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{stats.pendingCount}</span>
            <span className={styles.unit}>quy tắc</span>
            {stats.urgentPendingCount > 0 && (
              <span className={styles.urgentBadge}>
                {stats.urgentPendingCount} khẩn cấp
              </span>
            )}
          </div>
          <p className={styles.subText}>Cần Tổng quản xem xét & phê duyệt</p>
        </div>
      </div>

      {/* Card 2: Đã phê duyệt */}
      <div
        className={`${styles.card} ${styles.success} ${
          activeFilter === 'approved' ? styles.cardActive : ''
        }`}
        onClick={() => onFilterChange(activeFilter === 'approved' ? 'all' : 'approved')}
      >
        <div className={styles.header}>
          <span className={styles.label}>Đã duyệt áp dụng</span>
          <div className={styles.iconWrap}>✅</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{stats.approvedCount}</span>
            <span className={styles.unit}>quy tắc</span>
          </div>
          <p className={styles.subText}>Đang kích hoạt trên toàn hệ thống tour</p>
        </div>
      </div>

      {/* Card 3: Đã từ chối */}
      <div
        className={`${styles.card} ${styles.danger} ${
          activeFilter === 'rejected' ? styles.cardActive : ''
        }`}
        onClick={() => onFilterChange(activeFilter === 'rejected' ? 'all' : 'rejected')}
      >
        <div className={styles.header}>
          <span className={styles.label}>Từ chối / Yêu cầu sửa</span>
          <div className={styles.iconWrap}>🛑</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{stats.rejectedCount}</span>
            <span className={styles.unit}>quy tắc</span>
          </div>
          <p className={styles.subText}>Đã trả về cho phòng ban chỉnh sửa</p>
        </div>
      </div>

      {/* Card 4: Tổng quy tắc dùng chung */}
      <div
        className={`${styles.card} ${styles.primary} ${
          activeFilter === 'all' ? styles.cardActive : ''
        }`}
        onClick={() => onFilterChange('all')}
      >
        <div className={styles.header}>
          <span className={styles.label}>Tất cả quy tắc</span>
          <div className={styles.iconWrap}>🌐</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{stats.totalActiveCount + stats.pendingCount}</span>
            <span className={styles.unit}>tổng số</span>
          </div>
          <p className={styles.subText}>Kho chính sách định giá liên ngành</p>
        </div>
      </div>
    </div>
  );
}
