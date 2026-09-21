import { useNavigate } from 'react-router-dom';
import { Button, Badge } from '@/components';
import type { ManagerRuleHealth } from '../../services/manager-dashboard.types';
import styles from './PriceRuleHealthCard.module.css';

interface PriceRuleHealthCardProps {
  ruleHealth: ManagerRuleHealth[];
  activeExceptionsCount: number;
}

export function PriceRuleHealthCard({ ruleHealth, activeExceptionsCount }: PriceRuleHealthCardProps) {
  const navigate = useNavigate();

  const totalActive = ruleHealth.reduce((acc, r) => acc + r.activeCount, 0);
  const totalRules = ruleHealth.reduce((acc, r) => acc + r.totalCount, 0);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}>⚖️</span>
          <div>
            <h3 className={styles.title}>Sức khỏe Quy tắc &amp; Ngoại lệ Giá</h3>
            <span className={styles.subtitle}>
              Hệ thống {totalActive}/{totalRules} quy tắc đang vận hành và tự động áp dụng khi báo giá
            </span>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/rules')}>
          Cấu hình quy tắc →
        </Button>
      </div>

      {activeExceptionsCount > 0 && (
        <div className={styles.exceptionBanner}>
          <div className={styles.exceptionBannerText}>
            <span>⚠️</span>
            <span>
              Có <strong>{activeExceptionsCount} ngoại lệ giá (Price Exceptions)</strong> đang có hiệu lực do phòng kinh doanh đề xuất.
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/rules')}>
            Xem ngoại lệ
          </Button>
        </div>
      )}

      <div className={styles.ruleList}>
        {ruleHealth.map((rule) => (
          <div key={rule.category} className={styles.ruleItem}>
            <div className={styles.ruleLeft}>
              <span className={styles.ruleIcon}>{rule.icon}</span>
              <div className={styles.ruleInfo}>
                <span className={styles.ruleName}>{rule.categoryName}</span>
                <span className={styles.ruleDesc}>{rule.description}</span>
              </div>
            </div>

            <div className={styles.ruleRight}>
              <div className={styles.ruleStats}>
                <span className={styles.ruleCount}>
                  {rule.activeCount} / {rule.totalCount} active
                </span>
                {rule.exceptionsCount > 0 ? (
                  <span className={styles.exceptionTag}>+{rule.exceptionsCount} ngoại lệ</span>
                ) : (
                  <Badge variant="success">Chuẩn</Badge>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <Button variant="primary" size="sm" onClick={() => navigate('/rules')}>
          Quản lý Quy tắc &amp; Ngoại lệ →
        </Button>
      </div>
    </div>
  );
}
