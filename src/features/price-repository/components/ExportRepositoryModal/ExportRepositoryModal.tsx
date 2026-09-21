import { useState } from 'react';
import { Modal, Button } from '@/components';
import type { PriceRepositoryQuery } from '../../services/priceRepository.types';
import { priceRepositoryService } from '../../services/priceRepository.service';
import styles from './ExportRepositoryModal.module.css';

interface ExportRepositoryModalProps {
  isOpen: boolean;
  query: PriceRepositoryQuery;
  totalFiltered: number;
  onClose: () => void;
}

export function ExportRepositoryModal({
  isOpen,
  query,
  totalFiltered,
  onClose,
}: ExportRepositoryModalProps) {
  const [format, setFormat] = useState<'xlsx' | 'pdf'>('xlsx');
  const [scope, setScope] = useState<'filtered' | 'all'>('filtered');
  const [includeHistory, setIncludeHistory] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    try {
      setExporting(true);
      setExportSuccess(null);
      const exportQuery = scope === 'filtered' ? query : {};
      const res = await priceRepositoryService.exportRepository(exportQuery);
      setExportSuccess(`Đã tạo tệp báo cáo thành công: ${res.fileName}`);
    } catch (err) {
      console.error('Export error:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleClose = () => {
    setExportSuccess(null);
    onClose();
  };

  return (
    <Modal
      title="Xuất kho dữ liệu bảng giá lưu trữ"
      onClose={handleClose}
      size="md"
    >
      {exportSuccess && (
        <div className={styles.successBox}>
          <span>✓</span>
          <span>{exportSuccess}</span>
        </div>
      )}

      <div className={styles.formGroup}>
        <label className={styles.label}>Định dạng xuất tệp:</label>
        <div className={styles.radioGroup}>
          <label className={styles.radioOption}>
            <input
              type="radio"
              name="format"
              value="xlsx"
              checked={format === 'xlsx'}
              onChange={() => setFormat('xlsx')}
            />
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>Microsoft Excel (.xlsx)</span>
              <span className={styles.optionDesc}>
                Bao gồm các sheet: Tổng hợp biểu giá, Ma trận giá đa chiều, Danh mục khách sạn
              </span>
            </div>
          </label>

          <label className={styles.radioOption}>
            <input
              type="radio"
              name="format"
              value="pdf"
              checked={format === 'pdf'}
              onChange={() => setFormat('pdf')}
            />
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>Bản in Adobe PDF (.pdf)</span>
              <span className={styles.optionDesc}>
                Đóng dấu lưu trữ nội bộ, phù hợp trình duyệt lãnh đạo và ban giám đốc
              </span>
            </div>
          </label>
        </div>
      </div>

      <div className={styles.formGroup}>
        <label className={styles.label}>Phạm vi dữ liệu kết xuất:</label>
        <div className={styles.radioGroup}>
          <label className={styles.radioOption}>
            <input
              type="radio"
              name="scope"
              value="filtered"
              checked={scope === 'filtered'}
              onChange={() => setScope('filtered')}
            />
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>
                Theo bộ lọc hiện tại ({totalFiltered} bảng giá)
              </span>
              <span className={styles.optionDesc}>
                Chỉ xuất các bản ghi đang hiển thị trên màn hình tra cứu
              </span>
            </div>
          </label>

          <label className={styles.radioOption}>
            <input
              type="radio"
              name="scope"
              value="all"
              checked={scope === 'all'}
              onChange={() => setScope('all')}
            />
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>Toàn bộ kho dữ liệu tập trung</span>
              <span className={styles.optionDesc}>
                Xuất tất cả bảng giá có hiệu lực từ 2024 đến nay
              </span>
            </div>
          </label>
        </div>
      </div>

      <div className={styles.formGroup}>
        <label className={styles.checkboxOption}>
          <input
            type="checkbox"
            checked={includeHistory}
            onChange={(e) => setIncludeHistory(e.target.checked)}
          />
          <span>Kèm lịch sử biến động giá qua các năm của từng khách sạn</span>
        </label>
      </div>

      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose} disabled={exporting}>
          {exportSuccess ? 'Đóng' : 'Huỷ bỏ'}
        </Button>
        <Button
          variant="primary"
          icon={exporting ? '⏳' : '📥'}
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? 'Đang trích xuất dữ liệu...' : 'Bắt đầu kết xuất'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
