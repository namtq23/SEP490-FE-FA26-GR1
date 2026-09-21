import { useState } from 'react';
import { Modal, Button } from '@/components';
import type { PriceApprovalDetail, ReturnPriceInput } from '../../services/approval.types';
import styles from './ReturnPriceModal.module.css';

interface Props {
  detail: PriceApprovalDetail;
  onClose: () => void;
  onConfirm: (input: Omit<ReturnPriceInput, 'sheetId'>) => Promise<void>;
  loading?: boolean;
}

type CategoryType = 'price_mismatch' | 'missing_surcharge' | 'wrong_segment' | 'other';

export function ReturnPriceModal({
  detail,
  onClose,
  onConfirm,
  loading = false,
}: Props) {
  const [category, setCategory] = useState<CategoryType>('price_mismatch');
  const [reason, setReason] = useState(
    'Có sự sai lệch giá ở hạng phòng Villa 2BR so với trang 1 của hợp đồng gốc. Đề nghị kiểm tra lại và cập nhật đúng giá ưu đãi.'
  );

  const handleSubmit = async () => {
    if (!reason.trim()) {
      alert('Vui lòng nhập lý do và chỉ dẫn điều chỉnh cho Staff');
      return;
    }
    await onConfirm({
      category,
      reason,
    });
  };

  return (
    <Modal title="Trả về yêu cầu Chỉnh sửa Bảng giá" onClose={onClose} size="md">
      <div className={styles.form}>
        <div className={styles.alertDanger}>
          <span>⚠️</span>
          <span>
            Hồ sơ bảng giá sẽ được chuyển về trạng thái &quot;Yêu cầu sửa lại&quot; và gửi thông báo trực tiếp đến nhân viên lập bảng ({detail.submittedBy.name}).
          </span>
        </div>

        <div className={styles.categoryGroup}>
          <label className={styles.categoryLabel}>Vấn đề chính phát hiện:</label>

          <label
            className={`${styles.radioItem} ${
              category === 'price_mismatch' ? styles.radioSelected : ''
            }`}
          >
            <input
              type="radio"
              name="return_cat"
              checked={category === 'price_mismatch'}
              onChange={() => setCategory('price_mismatch')}
            />
            <span>Sai lệch số tiền so với phụ lục / hợp đồng gốc</span>
          </label>

          <label
            className={`${styles.radioItem} ${
              category === 'missing_surcharge' ? styles.radioSelected : ''
            }`}
          >
            <input
              type="radio"
              name="return_cat"
              checked={category === 'missing_surcharge'}
              onChange={() => setCategory('missing_surcharge')}
            />
            <span>Thiếu hoặc sai mức phụ thu ngày lễ / cuối tuần</span>
          </label>

          <label
            className={`${styles.radioItem} ${
              category === 'wrong_segment' ? styles.radioSelected : ''
            }`}
          >
            <input
              type="radio"
              name="return_cat"
              checked={category === 'wrong_segment'}
              onChange={() => setCategory('wrong_segment')}
            />
            <span>Nhầm lẫn phân khúc thị trường (quốc tịch áp dụng)</span>
          </label>

          <label
            className={`${styles.radioItem} ${
              category === 'other' ? styles.radioSelected : ''
            }`}
          >
            <input
              type="radio"
              name="return_cat"
              checked={category === 'other'}
              onChange={() => setCategory('other')}
            />
            <span>Lý do khác</span>
          </label>
        </div>

        <div>
          <label
            style={{
              display: 'block',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--color-ink)',
              marginBottom: 'var(--space-1)',
            }}
          >
            Chi tiết chỉ dẫn chỉnh sửa cho Staff <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <textarea
            className={styles.textarea}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nêu rõ ô giá nào, hạng phòng nào sai và số liệu chính xác theo hợp đồng gốc..."
          />
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Huỷ bỏ
        </Button>
        <Button variant="danger" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Đang gửi...' : '↩ Xác nhận Trả về'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
