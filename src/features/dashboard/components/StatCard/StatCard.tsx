import type { ReactNode } from 'react';
import styles from './StatCard.module.css';

export type StatVariant = 'danger' | 'warning' | 'info' | 'success' | 'primary';

export interface StatCardProps {
  title: string;
  value: number | string;
  unit?: string;
  icon: ReactNode;
  subtitle?: string;
  variant?: StatVariant;
  badgeText?: string;
  isActive?: boolean;
  onClick?: () => void;
}

export function StatCard({
  title,
  value,
  unit,
  icon,
  subtitle,
  variant = 'primary',
  badgeText,
  isActive = false,
  onClick,
}: StatCardProps) {
  const isClickable = Boolean(onClick);

  return (
    <div
      className={`${styles.card} ${styles[variant]} ${isActive ? styles.active : ''} ${
        isClickable ? styles.clickable : ''
      }`}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        <div className={styles.iconWrapper}>{icon}</div>
      </div>

      <div className={styles.content}>
        <div className={styles.valueRow}>
          <span className={styles.value}>{value}</span>
          {unit && <span className={styles.unit}>{unit}</span>}
          {badgeText && <span className={styles.badge}>{badgeText}</span>}
        </div>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>

      {isClickable && (
        <div className={styles.footerHint}>
          <span>{isActive ? '● Đang xem danh sách này' : 'Nhấp để lọc danh sách →'}</span>
        </div>
      )}
    </div>
  );
}
