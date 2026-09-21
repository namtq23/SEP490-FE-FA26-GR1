import { Badge } from '@/components';
import type { ManagerRecentActivityItem } from '../../services/manager-dashboard.types';
import styles from './ManagerRecentActivities.module.css';

interface ManagerRecentActivitiesProps {
  activities: ManagerRecentActivityItem[];
}

export function ManagerRecentActivities({ activities }: ManagerRecentActivitiesProps) {
  const getDotClass = (variant: string) => {
    switch (variant) {
      case 'success':
        return styles.dotSuccess;
      case 'danger':
        return styles.dotDanger;
      case 'warning':
        return styles.dotWarning;
      case 'primary':
        return styles.dotPrimary;
      default:
        return styles.dotInfo;
    }
  };

  const formatTime = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return ts;
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}>🕒</span>
          <div>
            <h3 className={styles.title}>Nhật ký Phê duyệt &amp; Điều hành Vận hành</h3>
          </div>
        </div>
        <Badge variant="default">{activities.length} hoạt động gần nhất</Badge>
      </div>

      <div className={styles.timeline}>
        {activities.map((act) => (
          <div key={act.id} className={styles.activityItem}>
            <span className={`${styles.dot} ${getDotClass(act.statusBadgeVariant)}`} />
            <div className={styles.content}>
              <div className={styles.topRow}>
                <span className={styles.activityTitle}>{act.title}</span>
                <span className={styles.timestamp}>{formatTime(act.timestamp)}</span>
              </div>
              <div className={styles.targetName}>{act.targetName}</div>
              {act.note && <div className={styles.note}>"{act.note}"</div>}
              <div className={styles.actor}>
                Thực hiện bởi: <strong>{act.actor}</strong> ({act.actorRole})
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
