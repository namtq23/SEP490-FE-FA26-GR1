import type { DeptKpiSummary } from '../../services/report.types';
import styles from './DeptKpiStats.module.css';

interface DeptKpiStatsProps {
  summary: DeptKpiSummary;
}

export function DeptKpiStats({ summary }: DeptKpiStatsProps) {
  return (
    <div className={styles.grid}>
      {/* KPI 1: Tỷ lệ bao phủ giá */}
      <div className={`${styles.kpiCard} ${styles.primary}`}>
        <div className={styles.topRow}>
          <span className={styles.label}>Bao phủ giá Mùa Hè 2026</span>
          <div className={styles.iconWrap}>📈</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{summary.seasonCoverageRate}%</span>
            <span className={`${styles.trendBadge} ${styles.trendUp}`}>
              ↑ +{summary.seasonCoverageGrowth}%
            </span>
          </div>
          <p className={styles.subText}>
            Quản lý {summary.totalManagedHotels} khách sạn toàn hệ thống
          </p>
        </div>
      </div>

      {/* KPI 2: Bảng giá chờ duyệt */}
      <div className={`${styles.kpiCard} ${summary.overduePendingCount > 0 ? styles.warning : styles.primary}`}>
        <div className={styles.topRow}>
          <span className={styles.label}>Bảng giá chờ duyệt</span>
          <div className={styles.iconWrap}>⏳</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{summary.pendingApprovalCount}</span>
            <span className={styles.unit}>bảng giá</span>
            {summary.overduePendingCount > 0 && (
              <span className={`${styles.trendBadge} ${styles.trendDown}`}>
                {summary.overduePendingCount} quá 48h
              </span>
            )}
          </div>
          <p className={styles.subText}>
            Thời gian duyệt trung bình: <strong>{summary.avgApprovalHours} giờ</strong>
          </p>
        </div>
      </div>

      {/* KPI 3: Tỷ lệ duyệt lần 1 */}
      <div className={`${styles.kpiCard} ${styles.success}`}>
        <div className={styles.topRow}>
          <span className={styles.label}>Chất lượng nhập (Duyệt lần 1)</span>
          <div className={styles.iconWrap}>🎯</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{summary.firstTimeApprovalRate}%</span>
            <span className={`${styles.trendBadge} ${styles.trendUp}`}>Chuẩn hoá cao</span>
          </div>
          <p className={styles.subText}>
            Tỷ lệ bị trả về chỉnh sửa chỉ chiếm <strong>{summary.returnedRate}%</strong>
          </p>
        </div>
      </div>

      {/* KPI 4: Ngoại lệ giá đang hiệu lực */}
      <div className={`${styles.kpiCard} ${styles.warning}`}>
        <div className={styles.topRow}>
          <span className={styles.label}>Ngoại lệ giá đang hiệu lực</span>
          <div className={styles.iconWrap}>⚖️</div>
        </div>
        <div>
          <div className={styles.valRow}>
            <span className={styles.value}>{summary.activeExceptionsCount}</span>
            <span className={styles.unit}>quy tắc đặc biệt</span>
          </div>
          <p className={styles.subText}>
            Áp dụng cho khách đoàn MICE & series inbound
          </p>
        </div>
      </div>
    </div>
  );
}
