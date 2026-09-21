import styles from './Spinner.module.css';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export function Spinner({ size = 'md', text, className }: SpinnerProps) {
  return (
    <div className={`${styles.wrapper} ${className ?? ''}`}>
      <div className={`${styles.spinner} ${styles[size]}`} aria-label="Đang tải" />
      {text && <span className={styles.text}>{text}</span>}
    </div>
  );
}
