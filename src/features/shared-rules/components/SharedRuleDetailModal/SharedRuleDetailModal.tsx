import { Modal, ModalFooter, Button } from '@/components';
import type { SharedPriceRule } from '../../services/sharedRule.types';
import styles from './SharedRuleDetailModal.module.css';

interface SharedRuleDetailModalProps {
  isOpen: boolean;
  rule: SharedPriceRule | null;
  onClose: () => void;
  onApprove: (rule: SharedPriceRule) => void;
  onReject: (rule: SharedPriceRule) => void;
}

export function SharedRuleDetailModal({
  isOpen,
  rule,
  onClose,
  onApprove,
  onReject,
}: SharedRuleDetailModalProps) {
  if (!isOpen || !rule) return null;

  const formatVnd = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  };

  return (
    <Modal
      title={`Chi tiết Đề xuất Quy tắc: ${rule.code}`}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.detailGrid}>
        {/* Header thông tin */}
        <div className={styles.metaRow}>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Tên quy tắc:</span>
            <span className={styles.metaVal}>{rule.title}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Phòng ban đề xuất:</span>
            <span className={styles.metaVal}>{rule.departmentLabel}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Người gửi đề xuất:</span>
            <span className={styles.metaVal}>
              {rule.submittedBy.name} ({rule.submittedBy.role})
            </span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Thời gian gửi:</span>
            <span className={styles.metaVal}>{rule.submittedAt}</span>
          </div>
        </div>

        {/* Lịch sử duyệt nếu có */}
        {rule.status === 'approved' && rule.reviewedBy && (
          <div className={`${styles.reviewAlert} ${styles.reviewSuccess}`}>
            <strong>✓ Đã được phê duyệt bởi {rule.reviewedBy.name} ({rule.reviewedAt})</strong>
            <span>Chỉ đạo: {rule.reviewNote}</span>
          </div>
        )}

        {rule.status === 'rejected' && rule.reviewedBy && (
          <div className={`${styles.reviewAlert} ${styles.reviewDanger}`}>
            <strong>✕ Đã bị từ chối bởi {rule.reviewedBy.name} ({rule.reviewedAt})</strong>
            <span>Lý do từ chối: {rule.reviewNote}</span>
          </div>
        )}

        {/* Công thức & Phạm vi */}
        <div className={styles.sectionBox}>
          <div className={styles.sectionTitle}>
            <span>📐</span> Công thức tính & Phạm vi điều chỉnh
          </div>
          <div className={styles.sectionContent}>
            <strong>Mô tả:</strong> {rule.formulaDescription}
          </div>
          <div className={styles.sectionContent}>
            <strong>Phạm vi áp dụng:</strong> {rule.scopeDescription}
          </div>
          <div className={styles.sectionContent}>
            <strong>Thời hạn đề xuất:</strong> {rule.effectiveFrom} đến {rule.effectiveTo}
          </div>
        </div>

        {/* Đánh giá tác động */}
        <div className={styles.sectionBox}>
          <div className={styles.sectionTitle}>
            <span>📊</span> Đánh giá tác động đến giá thành & Lợi nhuận
          </div>
          <div className={styles.sectionContent}>{rule.impactSummary}</div>
        </div>

        {/* Mô phỏng tính toán */}
        <div className={styles.sectionBox}>
          <div className={styles.sectionTitle}>
            <span>🧮</span> Ví dụ Mô phỏng Tính giá thực tế
          </div>
          <div className={styles.sectionContent}>
            <em>Tình huống giả định: {rule.exampleCalculation.baseScenario}</em>
          </div>

          <div className={styles.calcSimBox}>
            <div className={styles.calcRow}>
              <span>Giá dịch vụ / tour trước khi áp dụng:</span>
              <span className={styles.calcVal}>
                {formatVnd(rule.exampleCalculation.beforePrice)}
              </span>
            </div>
            <div className={styles.calcRow}>
              <span>Biến động điều chỉnh theo quy tắc:</span>
              <span
                className={styles.calcVal}
                style={{
                  color:
                    rule.exampleCalculation.adjustmentAmount >= 0
                      ? 'var(--color-danger)'
                      : 'var(--color-success)',
                }}
              >
                {rule.exampleCalculation.adjustmentAmount >= 0 ? '+' : ''}
                {formatVnd(rule.exampleCalculation.adjustmentAmount)}
              </span>
            </div>
            <div className={`${styles.calcRow} ${styles.calcTotal}`}>
              <span>Giá dịch vụ / tour sau khi áp dụng:</span>
              <span className={styles.calcVal}>
                {formatVnd(rule.exampleCalculation.afterPrice)}
              </span>
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)', marginTop: 4 }}>
              * Giải trình: {rule.exampleCalculation.explanation}
            </div>
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>

        {rule.status === 'pending' && (
          <>
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onReject(rule);
              }}
            >
              ✕ Từ chối đề xuất
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onApprove(rule);
              }}
            >
              ✓ Phê duyệt quy tắc
            </Button>
          </>
        )}
      </ModalFooter>
    </Modal>
  );
}
