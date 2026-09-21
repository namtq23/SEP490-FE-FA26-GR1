import { useState, useEffect } from 'react';
import type { Id } from '@/types/common';
import type { Season } from '../../services/price.types';
import { Modal, ModalFooter } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import styles from './CopySeasonModal.module.css';

interface CopySeasonModalProps {
  isOpen: boolean;
  seasons: Season[];
  currentSeasonId: Id;
  onClose: () => void;
  onConfirm: (sourceSeasonId: Id, adjustPercent: number) => Promise<unknown>;
}

export function CopySeasonModal({
  isOpen,
  seasons,
  currentSeasonId,
  onClose,
  onConfirm,
}: CopySeasonModalProps) {
  // Loại trừ mùa hiện tại khỏi danh sách nguồn sao chép
  const availableSourceSeasons = seasons.filter((s) => s.id !== currentSeasonId);
  const [sourceSeasonId, setSourceSeasonId] = useState<Id>(
    availableSourceSeasons[0]?.id ?? ''
  );
  const [adjustPercent, setAdjustPercent] = useState<string>('5');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  // Đồng bộ sourceSeasonId khi danh sách mùa thay đổi hoặc modal mở
  useEffect(() => {
    if (isOpen && availableSourceSeasons.length > 0) {
      if (!sourceSeasonId || !availableSourceSeasons.some((s) => s.id === sourceSeasonId)) {
        setSourceSeasonId(availableSourceSeasons[0].id);
      }
    }
  }, [isOpen, availableSourceSeasons, sourceSeasonId]);

  if (!isOpen) return null;

  const numAdjust = Number(adjustPercent) || 0;
  const selectedSource = seasons.find((s) => s.id === sourceSeasonId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceSeasonId) {
      setError('Vui lòng chọn mùa nguồn để sao chép giá');
      return;
    }
    setSubmitting(true);
    setError(undefined);
    try {
      await onConfirm(sourceSeasonId, numAdjust);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi sao chép');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Sao chép bảng giá từ mùa trước"
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <p className={styles.desc}>
          Tính năng giúp tiết kiệm thời gian nhập liệu bằng cách lấy toàn bộ ma trận giá của mùa cũ
          và tự động nhân hệ số điều chỉnh theo thỏa thuận hợp đồng mới.
        </p>

        <div className={styles.formGrid}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
              1. Chọn mùa du lịch nguồn để lấy giá *
            </label>
            <select
              style={{
                height: '40px',
                padding: '0 var(--space-3)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-line-strong)',
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--color-surface)',
              }}
              value={sourceSeasonId}
              onChange={(e) => setSourceSeasonId(e.target.value)}
            >
              {availableSourceSeasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.year}) - {s.fromDate} đến {s.toDate}
                </option>
              ))}
            </select>
          </div>

          <Field
            label="2. Tỷ lệ điều chỉnh giá (%)"
            type="number"
            step="0.5"
            value={adjustPercent}
            onChange={(val) => setAdjustPercent(val)}
            hint="Nhập số dương (ví dụ: 5 để tăng 5%) hoặc số âm (ví dụ: -5 để giảm 5%), hoặc 0 để giữ nguyên."
            error={error}
          />

          <div className={styles.previewBox}>
            <strong>Xem trước quy tắc:</strong>
            <p style={{ margin: '4px 0 0 0', fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)' }}>
              Mỗi ô giá sẽ được sao chép từ <strong>{selectedSource?.name ?? 'Mùa nguồn'}</strong> và{' '}
              {numAdjust >= 0 ? `tăng thêm ${numAdjust}%` : `giảm bớt ${Math.abs(numAdjust)}%`}, kết
              quả được làm tròn đến hàng chục nghìn đồng (10.000 VNĐ).
            </p>
          </div>

          <div className={styles.warningBox}>
            ⚠️ <strong>Lưu ý quan trọng:</strong> Thao tác sao chép sẽ ghi đè lên các giá đang có
            trong bảng giá mùa này. Sau khi sao chép bạn vẫn có thể chỉnh sửa chi tiết từng ô trước
            khi lưu.
          </div>
        </div>

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Hủy bỏ
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Đang xử lý...' : 'Áp dụng sao chép'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
