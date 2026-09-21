import { Modal, Button, Badge } from '@/components';
import type { PriceRule } from '../../services/rule.types';
import styles from './RuleDetailModal.module.css';

interface Props {
  rule: PriceRule;
  onClose: () => void;
}

export function RuleDetailModal({ rule, onClose }: Props) {
  const getCategoryBadge = () => {
    switch (rule.category) {
      case 'surcharge':
        return <Badge variant="warning">⚡ Phụ thu</Badge>;
      case 'discount':
        return <Badge variant="success">🏷️ Chiết khấu</Badge>;
      case 'foc':
        return <Badge variant="info">🎁 FOC Tour Leader</Badge>;
      case 'markup':
        return <Badge variant="primary">📈 Markup lợi nhuận</Badge>;
      case 'min_stay':
        return <Badge variant="danger">📅 Đêm tối thiểu</Badge>;
      default:
        return <Badge>{rule.category}</Badge>;
    }
  };

  return (
    <Modal title={`Chi tiết Quy tắc: ${rule.code}`} onClose={onClose} size="md">
      <div className={styles.detailBox}>
        <div className={styles.row}>
          <span className={styles.label}>Tên quy tắc:</span>
          <span className={styles.value}>{rule.name}</span>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Phân loại & Trạng thái:</span>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {getCategoryBadge()}
            <Badge variant={rule.status === 'active' ? 'success' : 'default'}>
              {rule.status === 'active' ? 'Đang kích hoạt' : 'Tạm dừng'}
            </Badge>
          </div>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Phạm vi áp dụng:</span>
          <span className={styles.value}>{rule.scopeDescription}</span>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Công thức định mức:</span>
          <span className={styles.value} style={{ color: 'var(--color-primary)' }}>
            {rule.value} {rule.unit} ({rule.formulaType})
          </span>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Người tạo / Cập nhật:</span>
          <span className={styles.value}>{rule.createdBy}</span>
        </div>

        <div className={styles.cardBlock}>
          <div className={styles.cardTitle}>Nguyên tắc áp dụng vào hệ thống báo giá:</div>
          <div className={styles.cardText}>{rule.description}</div>
        </div>

        {rule.exampleCalculation && (
          <div className={styles.exampleHighlight}>
            <strong>💡 Ví dụ tính toán tự động:</strong>
            <div>{rule.exampleCalculation}</div>
          </div>
        )}
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
