import type { ApprovalQueueStats } from '../../hooks/useApprovalQueue';
import type { ApprovalStatus } from '../../services/approval.types';
import styles from './ApprovalStats.module.css';

interface Props {
  stats: ApprovalQueueStats;
  currentFilter: ApprovalStatus | 'all';
  onSelectFilter: (status: ApprovalStatus | 'all') => void;
}

export function ApprovalStats({ stats, currentFilter, onSelectFilter }: Props) {
  return (
    <div className={styles.grid}>
      <div
        className={`${styles.card} ${currentFilter === 'pending' ? styles.cardActive : ''}`}
        onClick={() => onSelectFilter('pending')}
        role="button"
        tabIndex={0}
      >
        <div className={`${styles.iconWrapper} ${styles.iconPending}`}>⏳</div>
        <div className={styles.info}>
          <span className={styles.label}>Chờ duyệt</span>
          <span className={styles.value}>{stats.pending}</span>
          <span className={styles.note}>Cần thẩm định & duyệt</span>
        </div>
      </div>

      <div
        className={`${styles.card} ${currentFilter === 'approved' ? styles.cardActive : ''}`}
        onClick={() => onSelectFilter('approved')}
        role="button"
        tabIndex={0}
      >
        <div className={`${styles.iconWrapper} ${styles.iconApproved}`}>✓</div>
        <div className={styles.info}>
          <span className={styles.label}>Đã phê duyệt</span>
          <span className={styles.value}>{stats.approved}</span>
          <span className={styles.note}>Đã mở cho Sale báo giá</span>
        </div>
      </div>

      <div
        className={`${styles.card} ${currentFilter === 'returned' ? styles.cardActive : ''}`}
        onClick={() => onSelectFilter('returned')}
        role="button"
        tabIndex={0}
      >
        <div className={`${styles.iconWrapper} ${styles.iconReturned}`}>↩</div>
        <div className={styles.info}>
          <span className={styles.label}>Yêu cầu sửa lại</span>
          <span className={styles.value}>{stats.returned}</span>
          <span className={styles.note}>Staff đang cập nhật</span>
        </div>
      </div>

      <div
        className={`${styles.card} ${currentFilter === 'all' ? styles.cardActive : ''}`}
        onClick={() => onSelectFilter('all')}
        role="button"
        tabIndex={0}
      >
        <div className={`${styles.iconWrapper} ${styles.iconAll}`}>📑</div>
        <div className={styles.info}>
          <span className={styles.label}>Tổng số bảng giá</span>
          <span className={styles.value}>{stats.total}</span>
          <span className={styles.note}>Toàn bộ hồ sơ mùa 2026</span>
        </div>
      </div>
    </div>
  );
}
