import { useState } from 'react';
import { Modal, Button, Field } from '@/components';
import type { PriceApprovalDetail, ApprovePriceInput } from '../../services/approval.types';
import styles from './ApprovePriceModal.module.css';

interface Props {
  detail: PriceApprovalDetail;
  onClose: () => void;
  onConfirm: (input: Omit<ApprovePriceInput, 'sheetId'>) => Promise<void>;
  loading?: boolean;
}

export function ApprovePriceModal({
  detail,
  onClose,
  onConfirm,
  loading = false,
}: Props) {
  const [effectiveFrom, setEffectiveFrom] = useState('2026-10-01');
  const [effectiveTo, setEffectiveTo] = useState('2026-12-31');
  const [note, setNote] = useState(
    'Đã đối soát đối chiếu hợp đồng gốc đầy đủ. Phê duyệt đưa vào dữ liệu nguồn báo giá tour.'
  );

  const handleSubmit = async () => {
    await onConfirm({
      effectiveFrom,
      effectiveTo,
      note,
    });
  };

  return (
    <Modal title="Xác nhận Phê duyệt Bảng giá" onClose={onClose} size="md">
      <div className={styles.form}>
        <div className={styles.alertSuccess}>
          <span>✓</span>
          <span>
            Bảng giá sau khi phê duyệt sẽ tự động kích hoạt cho nhân viên Sale tra cứu và lên báo giá cho khách hàng.
          </span>
        </div>

        <div className={styles.summaryBox}>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Mã bảng giá:</span>
            <span className={styles.summaryValue}>{detail.sheetCode}</span>
          </div>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Khách sạn:</span>
            <span className={styles.summaryValue}>{detail.hotelName} ({detail.star}★)</span>
          </div>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Mùa áp dụng:</span>
            <span className={styles.summaryValue}>{detail.seasonName}</span>
          </div>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Người nộp:</span>
            <span className={styles.summaryValue}>{detail.submittedBy.name} ({detail.submittedBy.role})</span>
          </div>
        </div>

        <div className={styles.dateGrid}>
          <Field
            label="Ngày bắt đầu hiệu lực"
            required
            type="date"
            value={effectiveFrom}
            onChange={setEffectiveFrom}
          />
          <Field
            label="Ngày kết thúc hiệu lực"
            required
            type="date"
            value={effectiveTo}
            onChange={setEffectiveTo}
          />
        </div>

        <div className={styles.fieldWrapper}>
          <label
            style={{
              display: 'block',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--color-ink)',
              marginBottom: 'var(--space-1)',
            }}
          >
            Ý kiến thẩm định & Ghi chú của Manager
          </label>
          <textarea
            className={styles.textarea}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập ghi chú hoặc căn cứ phê duyệt..."
          />
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Huỷ bỏ
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Đang xử lý...' : '✓ Xác nhận Phê duyệt'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
