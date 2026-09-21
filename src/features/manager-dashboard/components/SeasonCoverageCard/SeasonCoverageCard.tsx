import { useNavigate } from 'react-router-dom';
import { Button, Badge } from '@/components';
import type { ManagerSeasonCoverageItem } from '../../services/manager-dashboard.types';
import styles from './SeasonCoverageCard.module.css';

interface SeasonCoverageCardProps {
  seasons: ManagerSeasonCoverageItem[];
}

export function SeasonCoverageCard({ seasons }: SeasonCoverageCardProps) {
  const navigate = useNavigate();

  const getProgressClass = (percent: number) => {
    if (percent >= 80) return styles.progressHigh;
    if (percent >= 60) return styles.progressMedium;
    return styles.progressLow;
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}>🏨</span>
          <div>
            <h3 className={styles.title}>Độ phủ Giá Mùa Khách sạn</h3>
            <span className={styles.subtitle}>
              Tiến độ hoàn thiện biểu giá phòng theo mùa cho mạng lưới 50+ khách sạn
            </span>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/hotels')}>
          Danh sách khách sạn →
        </Button>
      </div>

      <div className={styles.seasonList}>
        {seasons.map((season) => (
          <div key={season.seasonId} className={styles.seasonItem}>
            <div className={styles.seasonTop}>
              <div className={styles.seasonNameRow}>
                <span className={styles.seasonName}>{season.seasonName}</span>
                <Badge variant={season.seasonType === 'peak' ? 'warning' : 'default'}>
                  {season.seasonType === 'peak' ? 'Cao điểm' : 'Thấp điểm'}
                </Badge>
              </div>
              <span className={styles.coveragePercent}>{season.coveragePercent}%</span>
            </div>

            <div className={styles.seasonPeriod}>Hiệu lực: {season.period}</div>

            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressBar} ${getProgressClass(season.coveragePercent)}`}
                style={{ width: `${Math.min(100, season.coveragePercent)}%` }}
              />
            </div>

            <div className={styles.statsRow}>
              <div className={styles.badgeGroup}>
                <span>
                  Đã duyệt: <strong>{season.approvedSheets}</strong>
                </span>
                <span>•</span>
                <span>
                  Chờ duyệt: <strong>{season.pendingSheets}</strong>
                </span>
                <span>•</span>
                <span style={{ color: 'var(--color-danger)' }}>
                  Chưa có giá: <strong>{season.missingSheets}</strong>
                </span>
              </div>
              <span>
                Tổng: <strong>{season.totalHotels}</strong> KS
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
          Mục tiêu tối thiểu trước mùa: <strong>90% độ phủ</strong>
        </span>
        <Button variant="primary" size="sm" onClick={() => navigate('/price-sheets')}>
          Nhập giá bổ sung →
        </Button>
      </div>
    </div>
  );
}
