import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import type { HotelOption, SeasonOption, QuickCreateInput } from '../../services/dashboard.types';
import styles from './QuickCreateModal.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hotelOptions: HotelOption[];
  seasonOptions: SeasonOption[];
  onSubmit: (input: QuickCreateInput) => Promise<void>;
}

export function QuickCreateModal({
  isOpen,
  onClose,
  hotelOptions,
  seasonOptions,
  onSubmit,
}: Props) {
  const [hotelId, setHotelId] = useState(hotelOptions[0]?.id ?? '');
  const [seasonId, setSeasonId] = useState(seasonOptions[0]?.id ?? '');
  const [fileName, setFileName] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelId || !seasonId) {
      setError('Vui lòng chọn đầy đủ Khách sạn và Mùa du lịch áp dụng.');
      return;
    }

    setSaving(true);
    setError(undefined);
    try {
      await onSubmit({ hotelId, seasonId, note });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo bảng giá');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Khởi tạo Bảng giá Đa chiều Mới" onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.introBox}>
          <span className={styles.introIcon}>📋</span>
          <p className={styles.introText}>
            Chọn khách sạn đối tác và mùa du lịch để tạo khung ma trận bảng giá phòng. Sau khi tạo, bạn có thể điền các mức giá offer, phụ thu hoặc sao chép từ mùa cũ.
          </p>
        </div>

        {error && <div className={styles.errorAlert}>{error}</div>}

        <Field label="Khách sạn đối tác" required>
          <select
            className={styles.select}
            value={hotelId}
            onChange={(e) => setHotelId(e.target.value)}
          >
            {hotelOptions.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({'★'.repeat(h.star)} - {h.area})
              </option>
            ))}
          </select>
        </Field>

        <Field label="Mùa du lịch áp dụng" required>
          <select
            className={styles.select}
            value={seasonId}
            onChange={(e) => setSeasonId(e.target.value)}
          >
            {seasonOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.type === 'peak' ? 'Cao điểm' : 'Thấp điểm'})
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Tài liệu hợp đồng đính kèm (PDF)"
          hint="Định dạng hỗ trợ: .pdf, tối đa 25MB để Manager đối chiếu song song"
        >
          <div className={styles.filePicker}>
            <input
              type="file"
              id="contract-pdf"
              accept=".pdf"
              className={styles.hiddenFile}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setFileName(file.name);
              }}
            />
            <label htmlFor="contract-pdf" className={styles.fileLabel}>
              📂 {fileName ? fileName : 'Chọn file hợp đồng PDF từ máy...'}
            </label>
            {fileName && (
              <button
                type="button"
                className={styles.clearFileBtn}
                onClick={() => setFileName('')}
              >
                Gỡ bỏ
              </button>
            )}
          </div>
        </Field>

        <Field
          label="Ghi chú ban đầu (tuỳ chọn)"
          placeholder="Ví dụ: Hợp đồng mới ký ngày 20/09, bổ sung thêm phụ thu cuối tuần..."
          value={note}
          onChange={setNote}
        />

        <Modal.Footer>
          <Button variant="ghost" type="button" onClick={onClose} disabled={saving}>
            Huỷ bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? 'Đang khởi tạo...' : 'Tạo bảng giá & Nhập liệu →'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
