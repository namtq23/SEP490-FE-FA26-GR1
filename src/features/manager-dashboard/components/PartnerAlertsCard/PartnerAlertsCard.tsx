import { useNavigate } from 'react-router-dom';
import { Button, Badge } from '@/components';
import type { ManagerPartnerAlertItem } from '../../services/manager-dashboard.types';
import styles from './PartnerAlertsCard.module.css';

interface PartnerAlertsCardProps {
  alerts: ManagerPartnerAlertItem[];
}

const SERVICE_ICONS: Record<string, string> = {
  restaurant: '🍽️',
  transport: '🚌',
  attraction: '🎟️',
  hotel: '🏨',
  guide: '🚩',
};

export function PartnerAlertsCard({ alerts }: PartnerAlertsCardProps) {
  const navigate = useNavigate();

  const getSeverityClass = (sev: string) => {
    switch (sev) {
      case 'critical':
        return styles.alertCritical;
      case 'warning':
        return styles.alertWarning;
      default:
        return styles.alertInfo;
    }
  };

  const getSeverityBadge = (alert: ManagerPartnerAlertItem) => {
    if (alert.severity === 'critical') {
      return <Badge variant="danger">Gấp ({alert.daysRemaining} ngày)</Badge>;
    }
    if (alert.severity === 'warning') {
      return (
        <Badge variant="warning">
          {alert.daysRemaining ? `${alert.daysRemaining} ngày` : `${alert.creditUsagePercent}% công nợ`}
        </Badge>
      );
    }
    return <Badge variant="primary">Thông tin</Badge>;
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}>🤝</span>
          <div>
            <h3 className={styles.title}>Cảnh báo Hợp đồng &amp; Công nợ Đối tác</h3>
            <span className={styles.subtitle}>
              Kiểm soát hạn mức công nợ &amp; các hợp đồng dịch vụ lữ hành sắp hết hạn
            </span>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/partners')}>
          Quản lý đối tác →
        </Button>
      </div>

      <div className={styles.alertList}>
        {alerts.map((alert) => (
          <div key={alert.id} className={`${styles.alertItem} ${getSeverityClass(alert.severity)}`}>
            <div className={styles.alertContent}>
              <div className={styles.partnerHeader}>
                <span>{SERVICE_ICONS[alert.serviceType] || '📦'}</span>
                <span className={styles.partnerName}>{alert.partnerName}</span>
                {alert.tier === 'strategic' && <Badge variant="warning">⭐ Chiến lược</Badge>}
                {getSeverityBadge(alert)}
              </div>
              <div className={styles.alertText}>{alert.alertText}</div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/partners/${alert.partnerId}`)}
            >
              Chi tiết →
            </Button>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <span className={styles.footerNote}>
          Hệ thống tự động cảnh báo trước <strong>45 ngày</strong> khi hợp đồng hết hạn.
        </span>
        <Button variant="primary" size="sm" onClick={() => navigate('/partners')}>
          Danh sách Đối tác Dịch vụ →
        </Button>
      </div>
    </div>
  );
}
