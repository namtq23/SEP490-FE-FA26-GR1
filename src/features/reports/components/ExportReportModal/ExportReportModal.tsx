import { useState } from 'react';
import { Modal, ModalFooter, Button, Field } from '@/components';
import type { ExportReportOptions, TimeRange } from '../../services/report.types';
import styles from './ExportReportModal.module.css';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (options: ExportReportOptions) => Promise<{ downloadUrl: string; fileName: string }>;
  defaultType?: ExportReportOptions['reportType'];
  startDate?: string;
  endDate?: string;
}

export function ExportReportModal({
  isOpen,
  onClose,
  onExport,
  defaultType = 'price_variance',
  startDate,
  endDate,
}: ExportReportModalProps) {
  const [reportType, setReportType] = useState<ExportReportOptions['reportType']>(defaultType);
  const [format, setFormat] = useState<'xlsx' | 'pdf' | 'csv'>('xlsx');
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const [includeNotes, setIncludeNotes] = useState(true);
  const [loading, setLoading] = useState(false);
  const [downloadResult, setDownloadResult] = useState<{ downloadUrl: string; fileName: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await onExport({
        reportType,
        format,
        timeRange,
        includeNotes,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setDownloadResult(res);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setDownloadResult(null);
    onClose();
  };

  return (
    <Modal title="Xuất báo cáo & Dữ liệu phân tích" onClose={handleClose} size="md">
      {downloadResult ? (
        <div className={styles.form}>
          <div className={styles.successNotice}>
            <span>✓ Báo cáo đã được tạo thành công!</span>
            <span>Tên file: <strong>{downloadResult.fileName}</strong></span>
            <a
              href={downloadResult.downloadUrl}
              className={styles.downloadLink}
              onClick={(e) => {
                e.preventDefault();
                alert(`Đang mô phỏng tải xuống file: ${downloadResult.fileName}`);
              }}
            >
              Nhấn vào đây để tải file về máy
            </a>
          </div>
          <ModalFooter>
            <Button variant="primary" onClick={handleClose}>
              Đóng
            </Button>
          </ModalFooter>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form}>
          <Field label="Loại báo cáo xuất dữ liệu">
            <select
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-xs)',
                border: '1px solid var(--color-line)',
                background: 'var(--color-surface)',
              }}
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ExportReportOptions['reportType'])}
            >
              <option value="price_variance">Báo cáo So sánh & Biến động Giá theo Phân khúc</option>
              <option value="exceptions">Báo cáo Kiểm toán Ngoại lệ Giá & Rủi ro</option>
              <option value="staff_performance">Báo cáo Hiệu suất & Năng suất Nhân viên</option>
              <option value="season_coverage">Báo cáo Tiến độ Thu thập Bảng giá theo Mùa</option>
            </select>
          </Field>

          <div>
            <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
              Định dạng tệp tin
            </label>
            <div className={styles.radioGroup}>
              <button
                type="button"
                className={`${styles.radioCard} ${format === 'xlsx' ? styles.radioCardActive : ''}`}
                onClick={() => setFormat('xlsx')}
              >
                <span className={styles.formatIcon}>📊</span>
                <span className={styles.formatName}>Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                className={`${styles.radioCard} ${format === 'pdf' ? styles.radioCardActive : ''}`}
                onClick={() => setFormat('pdf')}
              >
                <span className={styles.formatIcon}>📄</span>
                <span className={styles.formatName}>PDF Bản in</span>
              </button>
              <button
                type="button"
                className={`${styles.radioCard} ${format === 'csv' ? styles.radioCardActive : ''}`}
                onClick={() => setFormat('csv')}
              >
                <span className={styles.formatIcon}>📑</span>
                <span className={styles.formatName}>CSV thô</span>
              </button>
            </div>
          </div>

          <Field label="Phạm vi thời gian">
            {(startDate || endDate) && (
              <div
                style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--color-primary)',
                  marginBottom: 'var(--space-2)',
                  background: 'var(--color-primary-weak)',
                  padding: 'var(--space-1) var(--space-2)',
                  borderRadius: 'var(--radius-xs)',
                }}
              >
                📅 Đang áp dụng lọc ngày: <strong>{startDate || '...'}</strong> →{' '}
                <strong>{endDate || '...'}</strong>
              </div>
            )}
            <select
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-xs)',
                border: '1px solid var(--color-line)',
                background: 'var(--color-surface)',
              }}
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRange)}
            >
              <option value="week">Tuần này</option>
              <option value="month">Tháng hiện tại</option>
              <option value="quarter">Quý này</option>
              <option value="year">Cả năm 2026</option>
            </select>
          </Field>

          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
            />
            Bao gồm ghi chú chi tiết & lịch sử phê duyệt của Trưởng bộ phận
          </label>

          <ModalFooter>
            <Button variant="ghost" type="button" onClick={handleClose} disabled={loading}>
              Huỷ
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Đang trích xuất dữ liệu...' : 'Xác nhận xuất file'}
            </Button>
          </ModalFooter>
        </form>
      )}
    </Modal>
  );
}
