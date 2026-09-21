import type { SegmentStats } from '../../services/segment.types';
import styles from './SegmentStats.module.css';

interface SegmentStatsProps {
  stats: SegmentStats | null;
  loading?: boolean;
}

export function SegmentStatsCards({ stats, loading }: SegmentStatsProps) {
  if (loading || !stats) {
    return (
      <div className={styles.statsGrid}>
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className={styles.statCard}>
            <div className={styles.iconWrapper} style={{ background: '#edf2f7' }}>...</div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>Đang tải dữ liệu...</span>
              <span className={styles.statValue}>--</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.statsGrid}>
      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconBlue}`}>🌐</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Tổng số phân khúc</span>
          <span className={styles.statValue}>{stats.totalSegments}</span>
          <span className={styles.statSubtext}>
            Quy hoạch thị trường mục tiêu
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconGreen}`}>✅</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Đang có hiệu lực</span>
          <span className={styles.statValue}>{stats.activeSegments}</span>
          <span className={styles.statSubtext}>
            Sẵn sàng định giá phòng & tour
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconPurple}`}>🏳️</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Quốc gia đã phân bổ</span>
          <span className={styles.statValue}>{stats.totalAssignedCountries}</span>
          <span className={styles.statSubtext}>
            Đã gán vào các phân khúc
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconOrange}`}>💡</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Quốc gia chưa gán</span>
          <span className={styles.statValue}>{stats.unassignedPopularCountriesCount}</span>
          <span className={styles.statSubtext}>
            Thị trường tiềm năng mở rộng
          </span>
        </div>
      </div>
    </div>
  );
}
