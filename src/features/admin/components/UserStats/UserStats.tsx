import React from 'react';
import type { UserStatsSummary } from '../../services/user.types';
import styles from './UserStats.module.css';

interface UserStatsProps {
  stats: UserStatsSummary | null;
  loading?: boolean;
}

export const UserStats: React.FC<UserStatsProps> = ({ stats, loading }) => {
  if (loading || !stats) {
    return (
      <div className={styles.statsGrid}>
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className={styles.statCard}>
            <div className={`${styles.iconWrapper} ${styles.iconTotal}`}>⌛</div>
            <div className={styles.content}>
              <div className={styles.title}>Đang tải...</div>
              <div className={styles.value}>--</div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const managementCount = stats.roleCounts.admin + stats.roleCounts.manager + stats.roleCounts.department_head;

  return (
    <div className={styles.statsGrid}>
      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconTotal}`}>👥</div>
        <div className={styles.content}>
          <div className={styles.title}>Tổng tài khoản</div>
          <div className={styles.value}>{stats.totalUsers}</div>
          <div className={styles.subtext}>Nhân sự trên hệ thống</div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconActive}`}>🟢</div>
        <div className={styles.content}>
          <div className={styles.title}>Đang hoạt động</div>
          <div className={styles.value}>{stats.activeUsers}</div>
          <div className={styles.subtext}>
            {stats.totalUsers > 0 ? `${Math.round((stats.activeUsers / stats.totalUsers) * 100)}% tổng số` : '100%'}
          </div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconLocked}`}>🔒</div>
        <div className={styles.content}>
          <div className={styles.title}>Tài khoản bị khóa</div>
          <div className={styles.value}>{stats.lockedUsers}</div>
          <div className={styles.subtext}>Tạm dừng hoặc do bảo mật</div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={`${styles.iconWrapper} ${styles.iconRoles}`}>🛡️</div>
        <div className={styles.content}>
          <div className={styles.title}>Quản trị & Giám sát</div>
          <div className={styles.value}>{managementCount}</div>
          <div className={styles.subtext}>
            {stats.roleCounts.admin} Admin, {stats.roleCounts.manager} Manager, {stats.roleCounts.department_head} Head
          </div>
        </div>
      </div>
    </div>
  );
};
