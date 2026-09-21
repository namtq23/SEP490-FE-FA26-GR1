import styles from './RuleStats.module.css';

interface Props {
  activeRulesCount: number;
  activeExceptionsCount: number;
  expiringExceptionsCount: number;
  customPartnersCount: number;
}

export function RuleStats({
  activeRulesCount,
  activeExceptionsCount,
  expiringExceptionsCount,
  customPartnersCount,
}: Props) {
  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconRules}`}>⚙️</div>
        <div className={styles.info}>
          <span className={styles.label}>Quy tắc chuẩn đang chạy</span>
          <span className={styles.value}>{activeRulesCount}</span>
          <span className={styles.note}>Áp dụng tự động toàn hệ thống</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconExceptions}`}>⭐</div>
        <div className={styles.info}>
          <span className={styles.label}>Ngoại lệ giá hiệu lực</span>
          <span className={styles.value}>{activeExceptionsCount}</span>
          <span className={styles.note}>Chính sách đối tác phê chuẩn</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconWarning}`}>⏳</div>
        <div className={styles.info}>
          <span className={styles.label}>Ngoại lệ sắp hết hạn</span>
          <span className={styles.value}>{expiringExceptionsCount}</span>
          <span className={styles.note}>Cần tái đàm phán trong 30 ngày</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={`${styles.iconWrapper} ${styles.iconPartners}`}>🏨</div>
        <div className={styles.info}>
          <span className={styles.label}>Đối tác có chính sách riêng</span>
          <span className={styles.value}>{customPartnersCount}</span>
          <span className={styles.note}>Khách sạn & Chuỗi liên kết VIP</span>
        </div>
      </div>
    </div>
  );
}
