import type { PartnerOverviewStats } from '../../services/partner.types';
import styles from './PartnerStats.module.css';

export interface PartnerStatsProps {
  stats: PartnerOverviewStats;
}

export function PartnerStats({ stats }: PartnerStatsProps) {
  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconPartner}`}>🤝</div>
        <div className={styles.info}>
          <span className={styles.label}>Tổng Đối Tác</span>
          <span className={styles.value}>{stats.totalPartners}</span>
          <span className={styles.note}>
            Đang hợp tác: <strong>{stats.activePartners}</strong> đối tác
          </span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconRestaurant}`}>🍽️</div>
        <div className={styles.info}>
          <span className={styles.label}>Nhà Hàng & F&B</span>
          <span className={styles.value}>{stats.restaurantCount}</span>
          <span className={styles.note}>Cung cấp set menu & gala</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconTransport}`}>🚌</div>
        <div className={styles.info}>
          <span className={styles.label}>Đơn Vị Vận Chuyển</span>
          <span className={styles.value}>{stats.transportCount}</span>
          <span className={styles.note}>Đội xe 4, 7, 16, 29, 45 chỗ & tàu</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconAttraction}`}>🎟️</div>
        <div className={styles.info}>
          <span className={styles.label}>Cảnh Điểm & Vé</span>
          <span className={styles.value}>{stats.attractionCount}</span>
          <span className={styles.note}>Vé cáp treo, show diễn, tham quan</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconStrategic}`}>⭐</div>
        <div className={styles.info}>
          <span className={styles.label}>Đối Tác Chiến Lược</span>
          <span className={styles.value}>{stats.strategicCount}</span>
          <span className={styles.note}>Chiết khấu & ưu đãi dịch vụ tốt nhất</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconAlert}`}>⚠️</div>
        <div className={styles.info}>
          <span className={styles.label}>Hợp Đồng Cần Tái Ký</span>
          <span
            className={styles.value}
            style={{ color: stats.expiringContractsCount > 0 ? 'var(--color-danger)' : 'inherit' }}
          >
            {stats.expiringContractsCount}
          </span>
          <span className={styles.note}>Hết hạn trong 30–60 ngày</span>
        </div>
      </div>
    </div>
  );
}
