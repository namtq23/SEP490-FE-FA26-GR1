import type { SeasonProgressData } from '../../services/report.types';
import styles from './SeasonProgressBoard.module.css';

interface SeasonProgressBoardProps {
  data: SeasonProgressData;
}

export function SeasonProgressBoard({ data }: SeasonProgressBoardProps) {
  const getProgressColorClass = (percent: number, isUrgent?: boolean) => {
    if (isUrgent || percent < 75) return styles.barWarning;
    if (percent >= 90) return styles.barSuccess;
    return styles.barPrimary;
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Tiến độ thu thập & số hoá Bảng giá theo Mùa</h2>
          <p className={styles.subtitle}>
            Chiến dịch: <strong>{data.seasonName}</strong> ({data.startDate} đến {data.endDate})
          </p>
        </div>
        <div className={styles.overallBadge}>
          Toàn hệ thống: {data.overallCoverage}%
        </div>
      </div>

      <div className={styles.columns}>
        {/* Cột 1: Theo khu vực trọng điểm */}
        <div>
          <h3 className={styles.subSectionTitle}>
            <span>📍</span> Phân bổ theo Địa bàn / Thị trường
          </h3>
          <div className={styles.progressList}>
            {data.areaBreakdown.map((area) => (
              <div key={area.areaId} className={styles.progressItem}>
                <div className={styles.itemMeta}>
                  <span className={styles.itemName}>
                    {area.areaName}
                    {area.isUrgent && <span className={styles.urgentTag}>Cần đẩy nhanh</span>}
                  </span>
                  <span className={styles.itemCount}>
                    {area.completedHotels}/{area.totalHotels} KS ({area.coveragePercent}%)
                  </span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${getProgressColorClass(
                      area.coveragePercent,
                      area.isUrgent
                    )}`}
                    style={{ width: `${area.coveragePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cột 2: Theo phân khúc sao */}
        <div>
          <h3 className={styles.subSectionTitle}>
            <span>⭐</span> Phân bổ theo Phân khúc Khách sạn
          </h3>
          <div className={styles.progressList}>
            {data.starBreakdown.map((star, idx) => (
              <div key={idx} className={styles.progressItem}>
                <div className={styles.itemMeta}>
                  <span className={styles.itemName}>{star.starLabel}</span>
                  <span className={styles.itemCount}>
                    {star.completed}/{star.total} KS ({star.coveragePercent}%)
                  </span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${getProgressColorClass(star.coveragePercent)}`}
                    style={{ width: `${star.coveragePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.footerNote}>
        <span>ℹ️ Mục tiêu hoàn tất 100% bảng giá trước 15 ngày so với ngày bắt đầu áp dụng mùa cao điểm.</span>
        <span>Cập nhật lúc: 08:30 hôm nay</span>
      </div>
    </div>
  );
}
