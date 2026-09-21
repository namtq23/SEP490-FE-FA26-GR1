import type { RecentActivity } from '../../services/dashboard.types';
import styles from './RecentActivities.module.css';

interface Props {
  activities: RecentActivity[];
  onSelectActivity?: (activity: RecentActivity) => void;
}

export function RecentActivities({ activities, onSelectActivity }: Props) {
  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'approved':
        return '✅';
      case 'returned':
        return '⚠️';
      case 'submitted':
        return '📤';
      case 'expiring_contract':
        return '⏰';
      case 'created':
        return '✨';
      default:
        return '📌';
    }
  };

  const getActivityTypeClass = (type: RecentActivity['type']) => {
    switch (type) {
      case 'approved':
        return styles.typeApproved;
      case 'returned':
        return styles.typeReturned;
      case 'submitted':
        return styles.typeSubmitted;
      case 'expiring_contract':
        return styles.typeWarning;
      case 'created':
        return styles.typeCreated;
      default:
        return '';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Lịch sử Hoạt động & Thông báo</h3>
        <span className={styles.activityCount}>{activities.length} mới nhất</span>
      </div>

      <div className={styles.timeline}>
        {activities.map((item) => (
          <div
            key={item.id}
            className={`${styles.activityItem} ${getActivityTypeClass(item.type)}`}
            onClick={() => onSelectActivity?.(item)}
          >
            <div className={styles.iconNode}>{getActivityIcon(item.type)}</div>
            <div className={styles.content}>
              <div className={styles.titleRow}>
                <span className={styles.itemTitle}>{item.title}</span>
                <span className={styles.timestamp}>{item.timestamp}</span>
              </div>
              <p className={styles.description}>{item.description}</p>
              {item.actorName && (
                <span className={styles.actor}>Thực hiện bởi: <strong>{item.actorName}</strong></span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
