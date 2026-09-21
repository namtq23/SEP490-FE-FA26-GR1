import type { SeasonCoverageItem, StaffDashboardSummary } from '../../services/dashboard.types';
import styles from './ProgressOverview.module.css';

interface Props {
  coverage: SeasonCoverageItem[];
  summary?: StaffDashboardSummary;
}

export function ProgressOverview({ coverage, summary }: Props) {
  const totalSheets = summary
    ? summary.approvedCount + summary.pendingCount + summary.draftCount + summary.returnedCount
    : 0;

  const approvedPercent = totalSheets ? Math.round(((summary?.approvedCount ?? 0) / totalSheets) * 100) : 0;
  const pendingPercent = totalSheets ? Math.round(((summary?.pendingCount ?? 0) / totalSheets) * 100) : 0;
  const draftPercent = totalSheets ? Math.round(((summary?.draftCount ?? 0) / totalSheets) * 100) : 0;
  const returnedPercent = totalSheets ? Math.round(((summary?.returnedCount ?? 0) / totalSheets) * 100) : 0;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Tiến độ Bao phủ Bảng giá</h3>
        <span className={styles.badgeSeason}>Mùa 2026 - 2027</span>
      </div>

      {/* Progress Bars by Season */}
      <div className={styles.seasonList}>
        {coverage.map((season) => (
          <div key={season.seasonId} className={styles.seasonItem}>
            <div className={styles.seasonHeader}>
              <span className={styles.seasonName}>
                {season.type === 'peak' ? '🔥 ' : '🍂 '}
                {season.seasonName}
              </span>
              <span className={styles.seasonRatio}>
                <strong>{season.completedHotels}</strong>/{season.targetHotels} KS ({season.percentage}%)
              </span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressBar} ${
                  season.percentage >= 80
                    ? styles.progressHigh
                    : season.percentage >= 50
                    ? styles.progressMed
                    : styles.progressLow
                }`}
                style={{ width: `${season.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Status Distribution Breakdown */}
      <div className={styles.breakdownSection}>
        <div className={styles.breakdownHeader}>
          <span className={styles.breakdownTitle}>Phân bổ trạng thái bảng giá</span>
          <span className={styles.totalBadge}>{totalSheets} bảng giá</span>
        </div>

        {/* Stacked Bar */}
        <div className={styles.stackedTrack}>
          {approvedPercent > 0 && (
            <div
              className={styles.stackApproved}
              style={{ width: `${approvedPercent}%` }}
              title={`Đã duyệt: ${summary?.approvedCount} (${approvedPercent}%)`}
            />
          )}
          {pendingPercent > 0 && (
            <div
              className={styles.stackPending}
              style={{ width: `${pendingPercent}%` }}
              title={`Chờ duyệt: ${summary?.pendingCount} (${pendingPercent}%)`}
            />
          )}
          {draftPercent > 0 && (
            <div
              className={styles.stackDraft}
              style={{ width: `${draftPercent}%` }}
              title={`Bản nháp: ${summary?.draftCount} (${draftPercent}%)`}
            />
          )}
          {returnedPercent > 0 && (
            <div
              className={styles.stackReturned}
              style={{ width: `${returnedPercent}%` }}
              title={`Bị trả về: ${summary?.returnedCount} (${returnedPercent}%)`}
            />
          )}
        </div>

        {/* Legend */}
        <div className={styles.legendGrid}>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.dotApproved}`} />
            <span className={styles.legendLabel}>Đã duyệt ({approvedPercent}%)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.dotPending}`} />
            <span className={styles.legendLabel}>Chờ duyệt ({pendingPercent}%)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.dotDraft}`} />
            <span className={styles.legendLabel}>Bản nháp ({draftPercent}%)</span>
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.legendDot} ${styles.dotReturned}`} />
            <span className={styles.legendLabel}>Trả về ({returnedPercent}%)</span>
          </div>
        </div>
      </div>

      {/* Helpful Tip for Staff */}
      <div className={styles.tipBox}>
        <div className={styles.tipIcon}>💡</div>
        <p className={styles.tipContent}>
          <strong>Mẹo nhập giá:</strong> Có thể sử dụng tính năng <em>"Sao chép từ mùa trước"</em> và tăng giảm tỷ lệ % để tiết kiệm 70% thời gian nhập ma trận phòng.
        </p>
      </div>
    </div>
  );
}
