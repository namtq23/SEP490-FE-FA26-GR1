import type { PriceRepositoryStats } from '../../services/priceRepository.types';
import styles from './RepositoryStats.module.css';

interface RepositoryStatsProps {
  stats: PriceRepositoryStats | null;
  loading?: boolean;
}

export function RepositoryStats({ stats, loading }: RepositoryStatsProps) {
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
        <div className={`${styles.iconWrapper} ${styles.iconBlue}`}>📚</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Tổng bảng giá kho lưu trữ</span>
          <span className={styles.statValue}>{stats.totalActiveSheets}</span>
          <span className={styles.statSubtext}>
            Đã duyệt & sẵn sàng báo giá
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconGreen}`}>🏨</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Khách sạn & Resort phủ giá</span>
          <span className={styles.statValue}>{stats.totalHotelsCovered}</span>
          <span className={styles.statSubtext}>
            Phân khúc 3★ — 5★ toàn quốc
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconPurple}`}>☀️</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Độ phủ giá Cao điểm 2026</span>
          <span className={styles.statValue}>{stats.peakSeasonCoverage}%</span>
          <span className={styles.statSubtext}>
            Mục tiêu tối thiểu: <span className={styles.statSubtextHighlight}>80%</span>
          </span>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconOrange}`}>⚠️</div>
        <div className={styles.statInfo}>
          <span className={styles.statLabel}>Hợp đồng sắp hết hiệu lực</span>
          <span className={styles.statValue}>{stats.expiringContractsCount}</span>
          <span className={styles.statSubtext}>
            <span className={styles.statSubtextWarning}>Cần tái ký trong 30 ngày</span>
          </span>
        </div>
      </div>
    </div>
  );
}
