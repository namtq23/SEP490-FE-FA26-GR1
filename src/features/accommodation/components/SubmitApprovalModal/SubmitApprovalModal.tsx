import { useState, useEffect } from 'react';
import type { PriceSheet, Hotel, MarketSegment } from '../../services/price.types';
import { Modal, ModalFooter } from '@/components/Modal';
import { Button } from '@/components/Button';
import styles from './SubmitApprovalModal.module.css';

interface SubmitApprovalModalProps {
  isOpen: boolean;
  sheet?: PriceSheet;
  hotel?: Hotel;
  segments: MarketSegment[];
  onClose: () => void;
  onSubmit: (note?: string) => Promise<unknown>;
}

export function SubmitApprovalModal({
  isOpen,
  sheet,
  hotel,
  segments,
  onClose,
  onSubmit,
}: SubmitApprovalModalProps) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (isOpen && sheet) {
      setNote(
        sheet.status === 'returned'
          ? 'Đã rà soát và bổ sung phụ thu cuối tuần cũng như điều chỉnh giá theo yêu cầu của Quản lý.'
          : ''
      );
      setError(undefined);
    }
  }, [isOpen, sheet]);

  if (!isOpen || !sheet || !hotel) return null;

  // Tính toán validation checklist
  const totalRequiredCells = hotel.roomTypes.length * segments.length;
  const filledCellsCount = sheet.cells.filter((c) => c.commonPrice > 0).length;
  const isComplete = filledCellsCount >= totalRequiredCells;
  const hasPdf = Boolean(sheet.sourcePdfName);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(undefined);
    try {
      await onSubmit(note.trim() ? note.trim() : undefined);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi gửi duyệt');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Gửi phê duyệt bảng giá phòng"
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <p className={styles.desc}>
          Bảng giá sẽ được chuyển đến hàng đợi kiểm duyệt của <strong>Quản lý Lưu trú (Accommodation Manager)</strong>.
          Sau khi được phê duyệt, dữ liệu giá sẽ chính thức có hiệu lực áp dụng trong hệ thống báo giá tour.
        </p>

        {/* Danh sách kiểm tra điều kiện (Checklist) */}
        <div className={styles.checklist}>
          <div style={{ fontWeight: 700, fontSize: 'var(--text-xs)', textTransform: 'uppercase', color: 'var(--color-ink-soft)' }}>
            Tiêu chuẩn kiểm tra trước khi gửi:
          </div>

          <div className={styles.checkItem}>
            <span className={isComplete ? styles.checkSuccess : styles.checkDanger}>
              {isComplete ? '✓' : '⚠️'}
            </span>
            <span>
              Số ô giá đã nhập:{' '}
              <strong>
                {filledCellsCount} / {totalRequiredCells} ô
              </strong>{' '}
              {isComplete ? '(Đầy đủ ma trận)' : '(Còn ô giá chưa nhập)'}
            </span>
          </div>

          <div className={styles.checkItem}>
            <span className={hasPdf ? styles.checkSuccess : styles.checkWarning}>
              {hasPdf ? '✓' : 'ℹ️'}
            </span>
            <span>
              Hợp đồng gốc PDF đính kèm:{' '}
              <strong>{hasPdf ? sheet.sourcePdfName : 'Chưa đính kèm (Khuyến nghị bổ sung)'}</strong>
            </span>
          </div>

          {sheet.status === 'returned' && (
            <div className={styles.checkItem}>
              <span className={styles.checkWarning}>⚠️</span>
              <span>
                <strong>Lần gửi lại:</strong> Khắc phục lý do từ chối từ đợt kiểm tra trước.
              </span>
            </div>
          )}
        </div>

        {/* Ghi chú giải trình gửi cho Manager */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: 'var(--space-4)' }}>
          <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
            Ghi chú / Thông điệp gửi Quản lý phê duyệt:
          </label>
          <textarea
            className={styles.noteTextarea}
            placeholder="Ví dụ: Đã kiểm tra đối chiếu hợp đồng, cập nhật phụ thu cuối tuần..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && (
          <div style={{ color: 'var(--color-danger)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-3)' }}>
            {error}
          </div>
        )}

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Hủy bỏ
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Đang gửi duyệt...' : 'Xác nhận gửi phê duyệt'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
