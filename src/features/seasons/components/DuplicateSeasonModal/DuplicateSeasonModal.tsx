import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import type { Season, DuplicateSeasonInput } from '../../services/season.types';
import { Modal, Button } from '@/components';
import styles from './DuplicateSeasonModal.module.css';

interface DuplicateSeasonModalProps {
  isOpen: boolean;
  season: Season | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (input: DuplicateSeasonInput) => Promise<void>;
}

export function DuplicateSeasonModal({
  isOpen,
  season,
  loading = false,
  onClose,
  onConfirm,
}: DuplicateSeasonModalProps) {
  const [targetCode, setTargetCode] = useState('');
  const [targetName, setTargetName] = useState('');
  const [targetYear, setTargetYear] = useState(2027);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [priority, setPriority] = useState(5);
  const [defaultSurchargePercent, setDefaultSurchargePercent] = useState(20);
  const [copyRules, setCopyRules] = useState(true);

  useEffect(() => {
    if (isOpen && season) {
      const nextYear = season.year + 1;
      setTargetYear(nextYear);

      // Thay thế năm cũ bằng năm mới trong mã và tên
      const yearRegex = new RegExp(String(season.year), 'g');
      const newCode = season.code.replace(yearRegex, String(nextYear));
      const newName = season.name.replace(yearRegex, String(nextYear));

      setTargetCode(newCode !== season.code ? newCode : `${season.code}-${nextYear}`);
      setTargetName(newName !== season.name ? newName : `${season.name} ${nextYear}`);

      // Tự động cộng 1 năm cho ngày bắt đầu và kết thúc
      const shiftYear = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const y = Number(parts[0]) + 1;
          return `${y}-${parts[1]}-${parts[2]}`;
        }
        return dateStr;
      };

      setFromDate(shiftYear(season.fromDate));
      setToDate(shiftYear(season.toDate));
      setPriority(season.priority);
      setDefaultSurchargePercent(season.defaultSurchargePercent);
      setCopyRules(true);
    }
  }, [isOpen, season]);

  if (!isOpen || !season) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onConfirm({
      sourceSeasonId: season.id,
      targetCode: targetCode.trim().toUpperCase(),
      targetName: targetName.trim(),
      targetYear: Number(targetYear),
      fromDate,
      toDate,
      priority: Number(priority),
      defaultSurchargePercent: Number(defaultSurchargePercent),
      copyRules,
    });
  };

  return (
    <Modal
      title={`Nhân bản Chiến dịch Mùa: ${season.name}`}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.banner}>
          💡 Tính năng <strong>Nhân bản mùa</strong> sẽ tự động sao chép các thông số khung, tịnh tiến khoảng thời gian sang năm mới và giúp các bộ phận tiến hành thu thập bảng giá khách sạn cho mùa tiếp theo.
        </div>

        <div className={styles.row}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Mã mùa mới</label>
            <input
              type="text"
              className={styles.input}
              value={targetCode}
              onChange={(e) => setTargetCode(e.target.value.toUpperCase())}
              required
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Năm chiến dịch mới</label>
            <input
              type="number"
              className={styles.input}
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value))}
              required
            />
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label}>Tên mùa mới</label>
          <input
            type="text"
            className={styles.input}
            value={targetName}
            onChange={(e) => setTargetName(e.target.value)}
            required
          />
        </div>

        <div className={styles.row}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Ngày bắt đầu mới</label>
            <input
              type="date"
              className={styles.input}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              required
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Ngày kết thúc mới</label>
            <input
              type="date"
              className={styles.input}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Độ ưu tiên</label>
            <input
              type="number"
              min={1}
              max={10}
              className={styles.input}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Phụ thu khuyến nghị (%)</label>
            <input
              type="number"
              className={styles.input}
              value={defaultSurchargePercent}
              onChange={(e) => setDefaultSurchargePercent(Number(e.target.value))}
            />
          </div>
        </div>

        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={copyRules}
            onChange={(e) => setCopyRules(e.target.checked)}
          />
          <span style={{ fontSize: 13, color: 'var(--color-ink)' }}>
            Kế thừa các quy tắc định giá ({season.linkedRulesCount} quy tắc) từ mùa gốc
          </span>
        </label>

        <Modal.Footer>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Đang tạo...' : 'Xác nhận Nhân bản Mùa'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
