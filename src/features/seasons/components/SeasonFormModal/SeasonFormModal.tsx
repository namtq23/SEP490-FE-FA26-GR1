import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import type { Season, SeasonType, CreateSeasonInput, UpdateSeasonInput } from '../../services/season.types';
import { Modal, Button } from '@/components';
import styles from './SeasonFormModal.module.css';

interface SeasonFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  season: Season | null;
  loading?: boolean;
  onClose: () => void;
  onSave: (input: CreateSeasonInput | UpdateSeasonInput) => Promise<void>;
}

export function SeasonFormModal({
  isOpen,
  mode,
  season,
  loading = false,
  onClose,
  onSave,
}: SeasonFormModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<SeasonType>('peak');
  const [year, setYear] = useState<number>(2026);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [priority, setPriority] = useState<number>(5);
  const [defaultSurchargePercent, setDefaultSurchargePercent] = useState<number>(10);
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && season) {
        setCode(season.code);
        setName(season.name);
        setType(season.type);
        setYear(season.year);
        setFromDate(season.fromDate);
        setToDate(season.toDate);
        setPriority(season.priority);
        setDefaultSurchargePercent(season.defaultSurchargePercent);
        setDescription(season.description || '');
        setIsActive(season.status === 'active');
      } else {
        // Create defaults
        const currentYear = new Date().getFullYear();
        setCode('');
        setName('');
        setType('peak');
        setYear(currentYear);
        setFromDate(`${currentYear}-05-01`);
        setToDate(`${currentYear}-08-31`);
        setPriority(6);
        setDefaultSurchargePercent(20);
        setDescription('');
        setIsActive(true);
      }
      setErrors({});
    }
  }, [isOpen, mode, season]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!code.trim()) {
      errs.code = 'Mã mùa không được để trống.';
    } else if (code.trim().length < 3) {
      errs.code = 'Mã mùa tối thiểu 3 ký tự (ví dụ: PEAK-2026).';
    }

    if (!name.trim()) {
      errs.name = 'Tên mùa không được để trống.';
    }

    if (!fromDate) {
      errs.fromDate = 'Vui lòng chọn ngày bắt đầu.';
    }

    if (!toDate) {
      errs.toDate = 'Vui lòng chọn ngày kết thúc.';
    }

    if (fromDate && toDate && new Date(fromDate) > new Date(toDate)) {
      errs.toDate = 'Ngày kết thúc phải diễn ra sau hoặc bằng ngày bắt đầu.';
    }

    if (priority < 1 || priority > 10) {
      errs.priority = 'Độ ưu tiên từ 1 (thấp nhất) đến 10 (cao nhất).';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    await onSave({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      year: Number(year),
      fromDate,
      toDate,
      priority: Number(priority),
      defaultSurchargePercent: Number(defaultSurchargePercent),
      description: description.trim(),
      isActive,
    });
  };

  return (
    <Modal
      title={mode === 'create' ? 'Tạo Mùa Du Lịch & Định Giá Mới' : `Cập nhật Mùa: ${season?.name ?? ''}`}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.row}>
          {/* Mã mùa */}
          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Mã mùa chuẩn hóa <span>*</span>
            </label>
            <input
              type="text"
              className={`${styles.input} ${errors.code ? styles.inputError : ''}`}
              placeholder="Ví dụ: PEAK-2027, TET-2027..."
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
            {errors.code ? (
              <span className={styles.errorText}>{errors.code}</span>
            ) : (
              <span className={styles.helperText}>Mã duy nhất, viết hoa, không dấu.</span>
            )}
          </div>

          {/* Năm áp dụng */}
          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Năm chiến dịch <span>*</span>
            </label>
            <select
              className={styles.select}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              <option value={2027}>Năm 2027</option>
              <option value={2026}>Năm 2026</option>
              <option value={2025}>Năm 2025</option>
              <option value={2028}>Năm 2028</option>
            </select>
            <span className={styles.helperText}>Năm tài chính / mùa kinh doanh.</span>
          </div>
        </div>

        {/* Tên mùa */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            Tên mùa du lịch đầy đủ <span>*</span>
          </label>
          <input
            type="text"
            className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
            placeholder="Ví dụ: Mùa Hè Cao Điểm Biển Miền Trung 2027"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <span className={styles.errorText}>{errors.name}</span>}
        </div>

        <div className={styles.row}>
          {/* Phân loại mùa */}
          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Phân loại tính chất mùa <span>*</span>
            </label>
            <select
              className={styles.select}
              value={type}
              onChange={(e) => setType(e.target.value as SeasonType)}
            >
              <option value="peak">🔥 Mùa Cao điểm (Peak Season)</option>
              <option value="off-peak">❄️ Mùa Thấp điểm (Off-peak / Low Season)</option>
              <option value="shoulder">🍂 Mùa Trung điểm / Vai mùa (Shoulder Season)</option>
              <option value="holiday">🎉 Mùa Lễ Hội &amp; Tết (Holiday / Festive Season)</option>
            </select>
          </div>

          {/* Độ ưu tiên */}
          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Độ ưu tiên áp dụng (1 – 10) <span>*</span>
            </label>
            <input
              type="number"
              min={1}
              max={10}
              className={`${styles.input} ${errors.priority ? styles.inputError : ''}`}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
            />
            {errors.priority ? (
              <span className={styles.errorText}>{errors.priority}</span>
            ) : (
              <span className={styles.helperText}>Ưu tiên cao hơn sẽ ghi đè khi ngày trùng lặp (Tết thường 9-10).</span>
            )}
          </div>
        </div>

        {/* Thời gian hiệu lực: Từ ngày - Đến ngày */}
        <div className={styles.row}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Từ ngày (Ngày bắt đầu) <span>*</span>
            </label>
            <input
              type="date"
              className={`${styles.input} ${errors.fromDate ? styles.inputError : ''}`}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            {errors.fromDate && <span className={styles.errorText}>{errors.fromDate}</span>}
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>
              Đến ngày (Ngày kết thúc) <span>*</span>
            </label>
            <input
              type="date"
              className={`${styles.input} ${errors.toDate ? styles.inputError : ''}`}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
            {errors.toDate && <span className={styles.errorText}>{errors.toDate}</span>}
          </div>
        </div>

        {/* Khuyến nghị biên độ phụ thu % */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            Biên độ phụ thu khuyến nghị (%)
          </label>
          <input
            type="number"
            className={styles.input}
            placeholder="Ví dụ: 25 (tương đương +25%) hoặc -10 (-10%)"
            value={defaultSurchargePercent}
            onChange={(e) => setDefaultSurchargePercent(Number(e.target.value))}
          />
          <span className={styles.helperText}>
            Gợi ý mức tăng/giảm giá tiêu chuẩn cho phòng khách sạn trong mùa này.
          </span>
        </div>

        {/* Mô tả / Ghi chú */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>Đặc điểm &amp; Chính sách mùa</label>
          <textarea
            className={styles.textarea}
            placeholder="Ghi chú về phân khúc khách trọng điểm, yêu cầu min stay hoặc chính sách đặt cọc đặc thù..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Kích hoạt */}
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span className={styles.checkboxLabel}>
            Kích hoạt mùa này ngay (cho phép hiển thị khi nhân viên nhập bảng giá &amp; tính tour)
          </span>
        </label>

        <Modal.Footer>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Hủy bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Đang lưu...' : mode === 'create' ? 'Tạo Mùa Du Lịch' : 'Lưu Thay Đổi'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
