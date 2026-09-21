import type { SeasonSummaryStats } from '../../services/season.types';
import { Spinner } from '@/components';
import styles from './SeasonStats.module.css';

interface SeasonStatsProps {
  stats: SeasonSummaryStats | null;
  loading?: boolean;
}

export function SeasonStats({ stats, loading = false }: SeasonStatsProps) {
  if (loading || !stats) {
    return (
      <div className={styles.grid}>
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className={`${styles.card} ${styles.cardPrimary}`} style={{ minHeight: 110, justifyContent: 'center', alignItems: 'center' }}>
            <Spinner size="sm" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {/* 1. Tổng số mùa */}
      <div className={`${styles.card} ${styles.cardPrimary}`}>
        <div className={styles.topRow}>
          <span className={styles.title}>TỔNG SỐ MÙA GIÁ</span>
          <div className={`${styles.iconWrap} ${styles.iconPrimary}`}>🗓️</div>
        </div>
        <div className={styles.value}>{stats.totalSeasons}</div>
        <div className={styles.desc}>
          Quy hoạch chiến dịch giá từ <strong>2025 – 2027</strong>
        </div>
      </div>

      {/* 2. Đang có hiệu lực */}
      <div className={`${styles.card} ${styles.cardSuccess}`}>
        <div className={styles.topRow}>
          <span className={styles.title}>ĐANG CÓ HIỆU LỰC</span>
          <div className={`${styles.iconWrap} ${styles.iconSuccess}`}>⚡</div>
        </div>
        <div className={styles.value}>{stats.activeSeasons}</div>
        <div className={styles.desc}>
          Áp dụng tính giá cho các báo giá Tour hiện hành
        </div>
      </div>

      {/* 3. Mùa Cao điểm & Lễ Tết */}
      <div className={`${styles.card} ${styles.cardWarning}`}>
        <div className={styles.topRow}>
          <span className={styles.title}>MÙA CAO ĐIỂM / LỄ TẾT</span>
          <div className={`${styles.iconWrap} ${styles.iconWarning}`}>🔥</div>
        </div>
        <div className={styles.value}>{stats.peakSeasons}</div>
        <div className={styles.desc}>
          Biên độ phụ thu khuyến nghị từ <strong>+20% đến +45%</strong>
        </div>
      </div>

      {/* 4. Độ phủ giá trung bình */}
      <div className={`${styles.card} ${styles.cardInfo}`}>
        <div className={styles.topRow}>
          <span className={styles.title}>ĐỘ PHỦ GIÁ TRUNG BÌNH</span>
          <div className={`${styles.iconWrap} ${styles.iconInfo}`}>🏨</div>
        </div>
        <div className={styles.value}>{stats.avgCoveragePercent}%</div>
        <div className={styles.desc}>
          Mức độ hoàn thiện biểu giá cho <strong>50+ khách sạn</strong>
        </div>
      </div>
    </div>
  );
}
