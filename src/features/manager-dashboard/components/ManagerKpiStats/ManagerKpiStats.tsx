import { Badge } from '@/components';
import type { ManagerKpiSummary } from '../../services/manager-dashboard.types';
import styles from './ManagerKpiStats.module.css';

interface ManagerKpiStatsProps {
  summary: ManagerKpiSummary | null;
  onSelectPending?: () => void;
}

export function ManagerKpiStats({ summary, onSelectPending }: ManagerKpiStatsProps) {
  if (!summary) return null;

  return (
    <div className={styles.kpiGrid}>
      {/* 1. Hàng đợi Chờ duyệt */}
      <div
        className={`${styles.kpiCard} ${styles.cardDanger} ${onSelectPending ? styles.clickable : ''}`}
        onClick={onSelectPending}
        role={onSelectPending ? 'button' : undefined}
        tabIndex={onSelectPending ? 0 : undefined}
      >
        <div className={styles.cardHeader}>
          <span className={`${styles.iconWrap} ${styles.iconPending}`}>⏱️</span>
          {summary.urgentApprovalsCount > 0 ? (
            <Badge variant="danger">{summary.urgentApprovalsCount} khẩn cấp</Badge>
          ) : (
            <Badge variant="success">Bình thường</Badge>
          )}
        </div>
        <div className={styles.cardTitle}>Bảng giá Chờ Manager Duyệt</div>
        <div className={styles.cardValueRow}>
          <span className={styles.cardValue}>{summary.pendingApprovalsCount}</span>
          <span className={styles.cardUnit}>bảng giá</span>
        </div>
        <div className={styles.cardFooter}>
          <span className={styles.highlightWarning}>{summary.urgentApprovalsCount} bảng giá</span>
          <span>cần xử lý gấp &gt; 24h</span>
        </div>
      </div>

      {/* 2. Thời gian duyệt SLA */}
      <div className={`${styles.kpiCard} ${styles.cardSuccess}`}>
        <div className={styles.cardHeader}>
          <span className={`${styles.iconWrap} ${styles.iconSla}`}>⚡</span>
          <Badge variant="success">Đạt chuẩn SLA</Badge>
        </div>
        <div className={styles.cardTitle}>SLA Duyệt Trung Bình</div>
        <div className={styles.cardValueRow}>
          <span className={styles.cardValue}>{summary.avgApprovalTurnaroundHours}</span>
          <span className={styles.cardUnit}>giờ / bảng</span>
        </div>
        <div className={styles.cardFooter}>
          <span className={styles.highlightSuccess}>Mục tiêu &lt; 6.0 giờ</span>
          <span>(Tỷ lệ duyệt {summary.approvalRatePercent}%)</span>
        </div>
      </div>

      {/* 3. Quy tắc & Ngoại lệ giá */}
      <div className={`${styles.kpiCard} ${styles.cardPrimary}`}>
        <div className={styles.cardHeader}>
          <span className={`${styles.iconWrap} ${styles.iconRules}`}>⚖️</span>
          <Badge variant="primary">{summary.activeExceptionsCount} ngoại lệ</Badge>
        </div>
        <div className={styles.cardTitle}>Quy tắc & Ngoại lệ Giá</div>
        <div className={styles.cardValueRow}>
          <span className={styles.cardValue}>{summary.activeRulesCount}</span>
          <span className={styles.cardUnit}>quy tắc kích hoạt</span>
        </div>
        <div className={styles.cardFooter}>
          <span>Bao gồm markup &amp;</span>
          <span className={styles.highlightWarning}>{summary.activeExceptionsCount} ngoại lệ</span>
        </div>
      </div>

      {/* 4. Độ phủ giá mùa khách sạn */}
      <div className={`${styles.kpiCard} ${styles.cardWarning}`}>
        <div className={styles.cardHeader}>
          <span className={`${styles.iconWrap} ${styles.iconCoverage}`}>🏨</span>
          <Badge variant="warning">Mùa Hè 2026</Badge>
        </div>
        <div className={styles.cardTitle}>Độ phủ Giá Mùa Cao Điểm</div>
        <div className={styles.cardValueRow}>
          <span className={styles.cardValue}>{summary.hotelCoveragePercent}%</span>
          <span className={styles.cardUnit}>khách sạn</span>
        </div>
        <div className={styles.cardFooter}>
          <span>Mục tiêu hoàn tất:</span>
          <span className={styles.highlightSuccess}>95.0%</span>
          <span>(Toàn mạng lưới)</span>
        </div>
      </div>

      {/* 5. Mạng lưới Đối tác dịch vụ */}
      <div className={`${styles.kpiCard} ${styles.cardInfo}`}>
        <div className={styles.cardHeader}>
          <span className={`${styles.iconWrap} ${styles.iconPartners}`}>🤝</span>
          {summary.expiringContractsCount > 0 ? (
            <Badge variant="warning">{summary.expiringContractsCount} sắp hết hạn</Badge>
          ) : (
            <Badge variant="success">Ổn định</Badge>
          )}
        </div>
        <div className={styles.cardTitle}>Mạng lưới Đối tác Dịch vụ</div>
        <div className={styles.cardValueRow}>
          <span className={styles.cardValue}>{summary.totalPartnersCount}</span>
          <span className={styles.cardUnit}>đối tác</span>
        </div>
        <div className={styles.cardFooter}>
          <span className={styles.highlightWarning}>{summary.expiringContractsCount} hợp đồng</span>
          <span>cần gia hạn trong 45 ngày</span>
        </div>
      </div>
    </div>
  );
}
