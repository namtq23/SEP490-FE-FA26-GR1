import { Modal, ModalFooter } from '@/components/Modal';
import { Button } from '@/components/Button';
import type { ImportPreview } from '../../hooks/usePriceExcel';
import type { ImportIssue } from '../../utils/priceSheetExcel';
import styles from './ExcelImportModal.module.css';

interface ExcelImportModalProps {
  preview: ImportPreview | null;
  onClose: () => void;
  onConfirm: () => void;
}

const formatMoney = (n?: number) => (n === undefined ? '—' : new Intl.NumberFormat('vi-VN').format(n));

function PriceDiff({ before, after }: { before?: number; after?: number }) {
  if (before === after) return <span className={styles.same}>{formatMoney(after)}</span>;
  return (
    <span className={styles.diff}>
      <s className={styles.old}>{formatMoney(before)}</s> → <strong>{formatMoney(after)}</strong>
    </span>
  );
}

function IssueList({ issues, tone }: { issues: ImportIssue[]; tone: 'error' | 'warning' }) {
  if (issues.length === 0) return null;
  return (
    <ul className={tone === 'error' ? styles.errorBox : styles.warningBox}>
      {issues.map((issue, i) => (
        <li key={i}>
          {issue.row !== undefined && <strong>Dòng {issue.row}: </strong>}
          {issue.message}
        </li>
      ))}
    </ul>
  );
}

export function ExcelImportModal({ preview, onClose, onConfirm }: ExcelImportModalProps) {
  if (!preview) return null;
  const { fileName, result } = preview;
  const { changes, unchangedCount, errors, warnings } = result;
  const canApply = errors.length === 0 && changes.length > 0;

  return (
    <Modal title="Xem trước dữ liệu nhập từ Excel" onClose={onClose} size="xl">
      <p className={styles.fileName}>📄 {fileName}</p>

      <div className={styles.summary}>
        <span className={styles.chipChange}>{changes.length} ô thay đổi</span>
        <span className={styles.chipSame}>{unchangedCount} ô giữ nguyên</span>
        {errors.length > 0 && <span className={styles.chipError}>{errors.length} lỗi</span>}
        {warnings.length > 0 && <span className={styles.chipWarning}>{warnings.length} lưu ý</span>}
      </div>

      <IssueList issues={errors} tone="error" />
      <IssueList issues={warnings} tone="warning" />

      {changes.length > 0 && (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Hạng phòng</th>
                <th>Phân khúc</th>
                <th>Giá chung</th>
                <th>Giá offer</th>
                <th>Phụ thu</th>
                <th>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {changes.map(({ roomName, segmentName, before, after }) => (
                <tr key={`${after.roomTypeId}|${after.segmentId}`}>
                  <td>{roomName}</td>
                  <td>{segmentName}</td>
                  <td><PriceDiff before={before?.commonPrice} after={after.commonPrice} /></td>
                  <td><PriceDiff before={before?.offerPrice} after={after.offerPrice} /></td>
                  <td><PriceDiff before={before?.surcharge} after={after.surcharge} /></td>
                  <td className={styles.note}>{after.note ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {errors.length === 0 && changes.length === 0 && (
        <p className={styles.empty}>File không có thay đổi nào so với bảng giá hiện tại.</p>
      )}

      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Hủy bỏ
        </Button>
        <Button type="button" variant="primary" onClick={onConfirm} disabled={!canApply}>
          {errors.length > 0
            ? 'Sửa lỗi trong file rồi nhập lại'
            : changes.length === 0
              ? 'Không có gì để áp dụng'
              : `Áp dụng ${changes.length} thay đổi`}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
