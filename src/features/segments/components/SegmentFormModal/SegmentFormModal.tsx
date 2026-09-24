import { useState, useEffect, type FormEvent } from 'react';
import type {
  NationalitySegment,
  MarketRegion,
  CreateSegmentInput,
  UpdateSegmentInput,
} from '../../services/segment.types';
import { Modal, Button } from '@/components';
import styles from './SegmentFormModal.module.css';

interface SegmentFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  segment?: NationalitySegment;
  onClose: () => void;
  onSave: (input: CreateSegmentInput | UpdateSegmentInput) => Promise<void>;
}

const PRESET_COLORS = [
  '#3182ce', // Blue
  '#805ad5', // Purple
  '#dd6b20', // Orange
  '#38a169', // Green
  '#319795', // Teal
  '#d69e2e', // Yellow Gold
  '#e53e3e', // Red
  '#4a5568', // Slate
];

export function SegmentFormModal({
  isOpen,
  mode,
  segment,
  onClose,
  onSave,
}: SegmentFormModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [internationalName, setInternationalName] = useState('');
  const [region, setRegion] = useState<MarketRegion>('inbound_shorthaul');
  const [badgeColor, setBadgeColor] = useState('#3182ce');
  const [suggestedMarkupMin, setSuggestedMarkupMin] = useState(10);
  const [suggestedMarkupMax, setSuggestedMarkupMax] = useState(20);
  const [bookingWindowDaysAvg, setBookingWindowDaysAvg] = useState(30);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (segment && mode === 'edit') {
      setCode(segment.code);
      setName(segment.name);
      setInternationalName(segment.internationalName);
      setRegion(segment.region);
      setBadgeColor(segment.badgeColor || '#3182ce');
      setSuggestedMarkupMin(segment.suggestedMarkupMin);
      setSuggestedMarkupMax(segment.suggestedMarkupMax);
      setBookingWindowDaysAvg(segment.bookingWindowDaysAvg);
      setDescription(segment.description);
    } else {
      setCode('');
      setName('');
      setInternationalName('');
      setRegion('inbound_shorthaul');
      setBadgeColor('#3182ce');
      setSuggestedMarkupMin(10);
      setSuggestedMarkupMax(20);
      setBookingWindowDaysAvg(30);
      setDescription('');
    }
    setError(null);
  }, [segment, mode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Vui lòng nhập mã định danh phân khúc.');
      return;
    }
    if (!name.trim()) {
      setError('Vui lòng nhập tên phân khúc thị trường.');
      return;
    }
    if (suggestedMarkupMin > suggestedMarkupMax) {
      setError('Markup tối thiểu không được lớn hơn markup tối đa.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      if (mode === 'edit' && segment) {
        await onSave({
          id: segment.id,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          internationalName: internationalName.trim(),
          region,
          badgeColor,
          suggestedMarkupMin: Number(suggestedMarkupMin),
          suggestedMarkupMax: Number(suggestedMarkupMax),
          bookingWindowDaysAvg: Number(bookingWindowDaysAvg),
          description: description.trim(),
        });
      } else {
        await onSave({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          internationalName: internationalName.trim(),
          region,
          badgeColor,
          suggestedMarkupMin: Number(suggestedMarkupMin),
          suggestedMarkupMax: Number(suggestedMarkupMax),
          bookingWindowDaysAvg: Number(bookingWindowDaysAvg),
          description: description.trim(),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đã có lỗi xảy ra';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={mode === 'create' ? 'Tạo mới Phân khúc thị trường' : `Chỉnh sửa Phân khúc: ${segment?.name}`}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorText}>{error}</div>}

        <div className={styles.row}>
          <div className={styles.col}>
            <label className={styles.label}>
              Mã phân khúc (Code) <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              placeholder="VD: EU_US, EAST_ASIA, DOMESTIC..."
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              disabled={mode === 'edit' || submitting}
              required
            />
            <span className={styles.helperText}>
              Mã viết hoa không dấu, dùng trong ma trận giá đa chiều
            </span>
          </div>

          <div className={styles.col}>
            <label className={styles.label}>
              Vùng thị trường <span className={styles.required}>*</span>
            </label>
            <select
              className={styles.select}
              value={region}
              onChange={(e) => setRegion(e.target.value as MarketRegion)}
              disabled={submitting}
            >
              <option value="inbound_longhaul">Inbound chặng dài (Âu, Mỹ, Úc)</option>
              <option value="inbound_shorthaul">Inbound chặng ngắn (Đông Bắc Á, ĐNA)</option>
              <option value="domestic">Thị trường nội địa (Việt Nam)</option>
              <option value="emerging">Thị trường mới nổi (Trung Đông, VIP)</option>
            </select>
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.col}>
            <label className={styles.label}>
              Tên phân khúc (Tiếng Việt) <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              className={styles.input}
              placeholder="VD: Âu — Mỹ (Châu Âu & Bắc Mỹ)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className={styles.col}>
            <label className={styles.label}>Tên quốc tế (English)</label>
            <input
              type="text"
              className={styles.input}
              placeholder="VD: Western Markets (Europe & North America)"
              value={internationalName}
              onChange={(e) => setInternationalName(e.target.value)}
              disabled={submitting}
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.col}>
            <label className={styles.label}>Màu sắc nhận diện (Badge Color)</label>
            <div className={styles.colorPickerRow}>
              {PRESET_COLORS.map((color) => (
                <div
                  key={color}
                  className={`${styles.colorChip} ${
                    badgeColor === color ? styles.colorChipActive : ''
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setBadgeColor(color)}
                />
              ))}
              <input
                type="color"
                value={badgeColor}
                onChange={(e) => setBadgeColor(e.target.value)}
                title="Chọn mã màu tùy ý"
                style={{ width: 28, height: 28, border: 'none', cursor: 'pointer', background: 'none' }}
              />
            </div>
          </div>

          <div className={styles.col}>
            <label className={styles.label}>Số ngày đặt trước TB (Lead time)</label>
            <input
              type="number"
              min="0"
              max="365"
              className={styles.input}
              value={bookingWindowDaysAvg}
              onChange={(e) => setBookingWindowDaysAvg(Number(e.target.value))}
              disabled={submitting}
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.col}>
            <label className={styles.label}>Biên độ Markup gợi ý tối thiểu (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              className={styles.input}
              value={suggestedMarkupMin}
              onChange={(e) => setSuggestedMarkupMin(Number(e.target.value))}
              disabled={submitting}
            />
          </div>

          <div className={styles.col}>
            <label className={styles.label}>Biên độ Markup gợi ý tối đa (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              className={styles.input}
              value={suggestedMarkupMax}
              onChange={(e) => setSuggestedMarkupMax(Number(e.target.value))}
              disabled={submitting}
            />
          </div>
        </div>

        <div className={styles.col}>
          <label className={styles.label}>Mô tả chính sách thị trường & hành vi khách</label>
          <textarea
            className={styles.textarea}
            placeholder="Ghi chú đặc thù tiêu dùng, nhu cầu ẩm thực, xu hướng mùa vụ..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
          />
        </div>

        <Modal.Footer>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Đang lưu...' : mode === 'create' ? 'Tạo phân khúc' : 'Lưu thay đổi'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
