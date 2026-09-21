import type { AuditStats } from '../../services/audit.types';
import { Spinner } from '@/components';
import styles from './AuditStats.module.css';

export interface AuditStatsCardsProps {
  stats: AuditStats | null;
  loading?: boolean;
}

export function AuditStatsCards({ stats, loading }: AuditStatsCardsProps) {
  if (loading && !stats) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner text="Đang tổng hợp số liệu kiểm toán..." />
      </div>
    );
  }

  const data = stats ?? {
    totalLogs: 0,
    todayLogs: 0,
    highOrCriticalLogs: 0,
    failedLogs: 0,
  };

  return (
    <div className={styles.grid}>
      <div className={styles.statCard}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Tổng sự kiện ghi nhận</span>
          <span className={`${styles.iconWrapper} ${styles.iconPrimary}`}>📜</span>
        </div>
        <div className={styles.cardValue}>{data.totalLogs.toLocaleString('vi-VN')}</div>
        <div className={styles.cardDesc}>Toàn bộ lịch sử thao tác hệ thống</div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Hoạt động trong ngày</span>
          <span className={`${styles.iconWrapper} ${styles.iconInfo}`}>⚡</span>
        </div>
        <div className={styles.cardValue}>{data.todayLogs.toLocaleString('vi-VN')}</div>
        <div className={styles.cardDesc}>Sự kiện phát sinh trong 24 giờ qua</div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Sự kiện Trọng yếu (High / Critical)</span>
          <span className={`${styles.iconWrapper} ${styles.iconWarning}`}>⚠️</span>
        </div>
        <div className={`${styles.cardValue} ${styles.valueWarning}`}>
          {data.highOrCriticalLogs.toLocaleString('vi-VN')}
        </div>
        <div className={styles.cardDesc}>Duyệt giá, đổi quyền & cấu hình hệ thống</div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Cảnh báo & Lỗi (Warning / Failed)</span>
          <span className={`${styles.iconWrapper} ${styles.iconDanger}`}>🛡️</span>
        </div>
        <div className={`${styles.cardValue} ${styles.valueDanger}`}>
          {data.failedLogs.toLocaleString('vi-VN')}
        </div>
        <div className={styles.cardDesc}>Từ chối duyệt hoặc lỗi xác thực</div>
      </div>
    </div>
  );
}
