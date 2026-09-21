import { useState } from 'react';
import { Modal, Button, Field } from '@/components';
import type {
  PriceException,
  CreatePriceExceptionInput,
  ExceptionType,
} from '../../services/rule.types';
import styles from './ExceptionFormModal.module.css';

interface Props {
  initialException?: PriceException;
  onClose: () => void;
  onSaved: (input: CreatePriceExceptionInput) => Promise<void>;
  loading?: boolean;
}

export function ExceptionFormModal({
  initialException,
  onClose,
  onSaved,
  loading = false,
}: Props) {
  const [name, setName] = useState(initialException?.name ?? '');
  const [partnerName, setPartnerName] = useState(initialException?.partnerName ?? '');
  const [seasonName, setSeasonName] = useState(initialException?.seasonName ?? 'Mùa Cao Điểm Hè 2026');
  const [type, setType] = useState<ExceptionType>(
    initialException?.type ?? 'special_discount'
  );
  const [conditions, setConditions] = useState(initialException?.conditions ?? '');
  const [adjustment, setAdjustment] = useState(initialException?.adjustment ?? '');
  const [validFrom, setValidFrom] = useState(initialException?.validFrom ?? '2026-06-01');
  const [validTo, setValidTo] = useState(initialException?.validTo ?? '2026-08-31');
  const [documentRef, setDocumentRef] = useState(initialException?.documentRef ?? '');
  const [note, setNote] = useState(initialException?.note ?? '');

  const handleSubmit = async () => {
    if (!name.trim() || !partnerName.trim() || !adjustment.trim()) {
      alert('Vui lòng điền đầy đủ tên ngoại lệ, tên đối tác và mức điều chỉnh giá');
      return;
    }

    await onSaved({
      name,
      partnerName,
      seasonName,
      type,
      conditions,
      adjustment,
      validFrom,
      validTo,
      documentRef: documentRef || 'Thỏa thuận đối tác bằng văn bản',
      note,
    });
  };

  return (
    <Modal
      title={initialException ? 'Chỉnh sửa Ngoại lệ Giá' : 'Thêm mới Ngoại lệ Đối tác'}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.form}>
        <Field
          label="Tên chương trình / Ngoại lệ"
          required
          placeholder="Ví dụ: Chiết khấu đặt sớm Early-Bird Furama Resort Danang..."
          value={name}
          onChange={setName}
        />

        <div className={styles.row2}>
          <Field
            label="Đối tác / Khách sạn áp dụng"
            required
            placeholder="Ví dụ: Furama Resort Danang, Novotel..."
            value={partnerName}
            onChange={setPartnerName}
          />

          <div className={styles.selectGroup}>
            <label className={styles.selectLabel}>Loại ngoại lệ / Biệt lệ</label>
            <select
              className={styles.select}
              value={type}
              onChange={(e) => setType(e.target.value as ExceptionType)}
            >
              <option value="special_discount">Chiết khấu đặc biệt (Special Discount)</option>
              <option value="special_surcharge">Phụ thu sự kiện biệt lệ (Event Surcharge)</option>
              <option value="exclusive_offer">Ưu đãi độc quyền / Allotment VIP</option>
              <option value="mandatory_min_stay">Bắt buộc số đêm lưu trú tối thiểu</option>
            </select>
          </div>
        </div>

        <div className={styles.row2}>
          <Field
            label="Mùa áp dụng"
            placeholder="Ví dụ: Mùa Cao Điểm Hè 2026"
            value={seasonName}
            onChange={setSeasonName}
          />
          <Field
            label="Căn cứ văn bản / Số phụ lục HĐ"
            required
            placeholder="Ví dụ: Phụ lục HĐ số 04/2026/PL-FURAMA"
            value={documentRef}
            onChange={setDocumentRef}
          />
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
            Mức điều chỉnh giá (Adjustment) <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <textarea
            className={styles.textarea}
            value={adjustment}
            onChange={(e) => setAdjustment(e.target.value)}
            placeholder="Ví dụ: Giảm trực tiếp 8% trên giá hợp đồng NET mọi hạng phòng..."
          />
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
            Điều kiện thỏa mãn để kích hoạt ngoại lệ
          </label>
          <textarea
            className={styles.textarea}
            value={conditions}
            onChange={(e) => setConditions(e.target.value)}
            placeholder="Ví dụ: Đặt cọc 50% trước tối thiểu 45 ngày; đoàn từ 30 khách..."
          />
        </div>

        <div className={styles.row2}>
          <Field
            label="Hiệu lực từ ngày"
            required
            type="date"
            value={validFrom}
            onChange={setValidFrom}
          />
          <Field
            label="Hiệu lực đến ngày"
            required
            type="date"
            value={validTo}
            onChange={setValidTo}
          />
        </div>

        <Field
          label="Ghi chú nội bộ cho Sale"
          placeholder="Lưu ý khi xuất báo giá..."
          value={note}
          onChange={setNote}
        />
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Huỷ
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Đang lưu...' : 'Lưu ngoại lệ'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
