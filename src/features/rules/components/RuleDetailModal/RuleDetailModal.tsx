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
    <Modal title={`Chi tiết Quy tắc Định giá: ${rule.code}`} onClose={onClose} size="lg">
      <div className={styles.detailBox}>
        <div className={styles.row}>
          <span className={styles.label}>Tên quy tắc:</span>
          <span className={styles.value}>{rule.name}</span>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Phân loại &amp; Trạng thái:</span>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {getCategoryBadge()}
            <Badge variant={rule.status === 'active' ? 'success' : 'default'}>
              {rule.status === 'active' ? '● Đang kích hoạt' : '○ Tạm dừng'}
            </Badge>
          </div>
        </div>

        {/* Phạm vi áp dụng Đa chiều */}
        <div className={styles.row}>
          <span className={styles.label}>Hạng sao áp dụng:</span>
          <div className={styles.scopePillContainer}>
            {rule.applicableStarRatings?.map((star) => (
              <span key={star} className={styles.scopePill} style={{ color: 'var(--color-warning)', fontWeight: 600 }}>
                {star}★ Khách sạn
              </span>
            )) ?? <span>Tất cả</span>}
          </div>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Phân khúc quốc tịch:</span>
          <div className={styles.scopePillContainer}>
            {rule.applicableMarketSegments?.map((seg) => (
              <span key={seg} className={styles.scopePill}>
                {seg}
              </span>
            )) ?? <span>Tất cả</span>}
          </div>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Mùa du lịch áp dụng:</span>
          <div className={styles.scopePillContainer}>
            {rule.applicableSeasons?.map((sn) => (
              <span key={sn} className={styles.scopePill}>
                {sn}
              </span>
            )) ?? <span>Tất cả</span>}
          </div>
        </div>

        {rule.applicableDestinations && (
          <div className={styles.row}>
            <span className={styles.label}>Điểm đến trọng điểm:</span>
            <div className={styles.scopePillContainer}>
              {rule.applicableDestinations.map((d) => (
                <span key={d} className={styles.scopePill}>
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Khối Điều kiện chuẩn hóa */}
        <div className={styles.cardBlock}>
          <div className={styles.cardTitle}>
            <span>⚙️</span>
            <span>Điều kiện Kích hoạt Tự động (Condition Logic):</span>
          </div>
          <div className={styles.cardText}>
            {rule.condition ? rule.condition.description : rule.description}
          </div>
          {rule.condition && (
            <div className={styles.logicFormula}>
              Toán tử: [{rule.condition.type}] {rule.condition.operator} {rule.condition.value} ({rule.condition.unit})
            </div>
          )}
        </div>

        {/* Khối Mức điều chỉnh chuẩn hóa */}
        <div className={styles.cardBlock}>
          <div className={styles.cardTitle}>
            <span>💰</span>
            <span>Mức Điều chỉnh &amp; Cách tính (Adjustment Formula):</span>
          </div>
          <div className={styles.cardText}>
            {rule.adjustment ? rule.adjustment.description : `${rule.value} ${rule.unit}`}
          </div>
          {rule.adjustment && (
            <div className={styles.logicFormula}>
              Căn cứ tính giá: {rule.adjustment.calculationBasis} • Mức: {rule.adjustment.value} {rule.adjustment.unit}
            </div>
          )}
        </div>

        {/* Ví dụ tính toán */}
        {rule.exampleCalculation && (
          <div className={styles.exampleHighlight}>
            <strong>💡 Ví dụ tính toán tự động trong Báo giá Tour:</strong>
            <div>{rule.exampleCalculation}</div>
          </div>
        )}

        <div className={styles.row}>
          <span className={styles.label}>Người phê duyệt &amp; Cập nhật:</span>
          <span className={styles.value}>{rule.createdBy} • {new Date(rule.updatedAt).toLocaleDateString('vi-VN')}</span>
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
