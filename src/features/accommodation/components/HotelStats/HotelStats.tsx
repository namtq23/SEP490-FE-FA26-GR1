import type { HotelOverviewStats } from '../../services/hotel.types';
import styles from './HotelStats.module.css';

export interface HotelStatsProps {
  stats: HotelOverviewStats;
  onFilterStar?: (star: number | 'all') => void;
  onFilterContract?: (status: 'expiring_soon' | 'all') => void;
}

export function HotelStats({ stats }: HotelStatsProps) {
  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconHotel}`}>🏨</div>
        <div className={styles.info}>
          <span className={styles.label}>Tổng Khách Sạn</span>
          <span className={styles.value}>{stats.totalHotels}</span>
          <span className={styles.note}>
            Đang hoạt động: <strong>{stats.activeHotelsCount}</strong> cơ sở
          </span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconStar}`}>⭐</div>
        <div className={styles.info}>
          <span className={styles.label}>Khách Sạn 5 Sao ({stats.fiveStarCount})</span>
          <div className={styles.tagGroup}>
            <span className={styles.miniTag}>🌐 {stats.fiveStarInternational} Quốc tế</span>
            <span className={styles.miniTag}>🇻🇳 {stats.fiveStarLocal} Địa phương</span>
            <span className={styles.miniTag}>⚖️ {stats.fiveStarNearThreshold} Cận chuẩn</span>
          </div>
          <span className={styles.note} style={{ marginTop: '4px' }}>
            Phân lớp chuẩn theo tiêu chí định giá tour
          </span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconRoom}`}>🛏️</div>
        <div className={styles.info}>
          <span className={styles.label}>Hạng Phòng Cấu Hình</span>
          <span className={styles.value}>{stats.totalRoomTypes}</span>
          <span className={styles.note}>Được thiết lập sức chứa & allotment</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconCoverage}`}>📊</div>
        <div className={styles.info}>
          <span className={styles.label}>Độ Phủ Bảng Giá</span>
          <span className={styles.value}>{stats.priceCoveragePercent}%</span>
          <span className={styles.note}>Đã duyệt giá hợp lệ cho các mùa</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconAlert}`}>⚠️</div>
        <div className={styles.info}>
          <span className={styles.label}>Hợp Đồng Sắp Hết Hạn</span>
          <span className={styles.value} style={{ color: stats.expiringContractsCount > 0 ? 'var(--color-danger)' : 'inherit' }}>
            {stats.expiringContractsCount}
          </span>
          <span className={styles.note}>Cần tái ký trong vòng 30–60 ngày</span>
        </div>
      </div>
    </div>
  );
}
