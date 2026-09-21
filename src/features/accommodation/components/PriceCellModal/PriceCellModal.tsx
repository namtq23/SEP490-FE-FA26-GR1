import { useState, useEffect } from 'react';
import type { PriceCell, PriceRoomType, MarketSegment } from '../../services/price.types';
import { Modal, ModalFooter } from '@/components/Modal';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import styles from './PriceCellModal.module.css';

interface PriceCellModalProps {
  isOpen: boolean;
  cell?: PriceCell;
  roomType?: PriceRoomType;
  segment?: MarketSegment;
  onClose: () => void;
  onSave: (updatedCell: PriceCell) => void;
}

export function PriceCellModal({
  isOpen,
  cell,
  roomType,
  segment,
  onClose,
  onSave,
}: PriceCellModalProps) {
  const [commonPrice, setCommonPrice] = useState<string>('');
  const [offerPrice, setOfferPrice] = useState<string>('');
  const [surcharge, setSurcharge] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>();

  // Đồng bộ state khi mở modal với ô giá tương ứng
  useEffect(() => {
    if (isOpen) {
      setCommonPrice(cell?.commonPrice ? String(cell.commonPrice) : '');
      setOfferPrice(cell?.offerPrice ? String(cell.offerPrice) : '');
      setSurcharge(cell?.surcharge !== undefined ? String(cell.surcharge) : '0');
      setNote(cell?.note ?? '');
      setError(undefined);
    }
  }, [isOpen, cell]);

  if (!isOpen || !roomType || !segment) return null;

  const numCommon = Number(commonPrice) || 0;
  const numOffer = offerPrice ? Number(offerPrice) : undefined;
  const numSurcharge = surcharge ? Number(surcharge) : 0;

  // Tính mức chênh lệch
  const discountAmount = numOffer && numOffer < numCommon ? numCommon - numOffer : 0;
  const discountPercent = numOffer && numOffer < numCommon ? Math.round((discountAmount / numCommon) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commonPrice || isNaN(numCommon) || numCommon <= 0) {
      setError('Vui lòng nhập giá quy tắc chung hợp lệ (> 0 VNĐ)');
      return;
    }

    if (numOffer !== undefined && numOffer <= 0) {
      setError('Giá offer nếu có phải lớn hơn 0 VNĐ');
      return;
    }

    onSave({
      roomTypeId: roomType.id,
      segmentId: segment.id,
      commonPrice: numCommon,
      offerPrice: numOffer,
      surcharge: numSurcharge > 0 ? numSurcharge : undefined,
      note: note.trim() ? note.trim() : undefined,
    });
    onClose();
  };

  return (
    <Modal
      title="Chi tiết ô giá phòng"
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit}>
        {/* Thông tin ngữ cảnh */}
        <div className={styles.contextBox}>
          <div className={styles.contextRow}>
            <span className={styles.contextLabel}>Hạng phòng:</span>
            <span className={styles.contextValue}>
              {roomType.name} (Sức chứa: {roomType.capacity} khách - {roomType.bedType})
            </span>
          </div>
          <div className={styles.contextRow}>
            <span className={styles.contextLabel}>Phân khúc khách:</span>
            <span className={styles.contextValue}>
              {segment.code} - {segment.name}
            </span>
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.twoCols}>
            <Field
              label="Giá quy tắc chung (VNĐ)"
              required
              type="number"
              min="0"
              step="10000"
              value={commonPrice}
              onChange={(val) => setCommonPrice(val)}
              hint="Giá niêm yết theo quy tắc"
              error={error}
            />

            <Field
              label="Giá offer riêng theo HĐ (VNĐ)"
              type="number"
              min="0"
              step="10000"
              value={offerPrice}
              onChange={(val) => setOfferPrice(val)}
              hint="Giá ưu đãi đã thỏa thuận với đối tác"
            />
          </div>

          {/* Hiển thị tính toán chênh lệch */}
          {discountPercent > 0 && (
            <div className={styles.calcBox}>
              <span>🎉 Ưu đãi:</span>
              <span>
                Thấp hơn giá chung {new Intl.NumberFormat('vi-VN').format(discountAmount)} ₫ ({discountPercent}%)
              </span>
            </div>
          )}

          <Field
            label="Phụ thu cuối tuần / giường phụ (VNĐ)"
            type="number"
            min="0"
            step="10000"
            value={surcharge}
            onChange={(val) => setSurcharge(val)}
            hint="Điền 0 nếu không áp dụng phụ thu"
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
              Ghi chú điều kiện áp dụng
            </label>
            <textarea
              className={styles.textarea}
              placeholder="Ví dụ: Đã bao gồm ăn sáng buffet 2 khách; Áp dụng tối thiểu 2 đêm..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button type="submit" variant="primary">
            Lưu ô giá
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
