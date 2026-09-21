import { useState } from 'react';
import { Modal, Button, Badge } from '@/components';
import type { ManagerPendingApprovalItem } from '../../services/manager-dashboard.types';
import styles from './ManagerQuickReturnModal.module.css';

interface ManagerQuickReturnModalProps {
  item: ManagerPendingApprovalItem | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (id: string, reason: string) => void;
}

const PRESET_REASONS = [
  'Đơn giá các hạng phòng chưa khớp với hợp đồng PDF đính kèm',
  'Thiếu chính sách phụ thu cuối tuần / lễ Tết theo thỏa thuận',
  'Tỷ lệ FOC chưa chính xác (yêu cầu 16+1 thay vì 20+1)',
  'Cần kiểm tra lại chiết khấu thị trường Inbound',
  'Thiếu điều kiện số đêm lưu trú tối thiểu (Min stay) mùa cao điểm',
];

export function ManagerQuickReturnModal({
  item,
  loading = false,
  onClose,
  onConfirm,
}: ManagerQuickReturnModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');

  if (!item) return null;

  const handleSelectPreset = (preset: string) => {
    if (selectedPreset === preset) {
      setSelectedPreset('');
      setCustomReason('');
    } else {
      setSelectedPreset(preset);
      setCustomReason(preset);
    }
  };

  const handleConfirm = () => {
    const finalReason = customReason.trim() || selectedPreset || 'Cần điều chỉnh lại thông tin bảng giá cho khớp hợp đồng';
    onConfirm(String(item.id), finalReason);
  };

  return (
    <Modal title="Hoàn trả Bảng giá cho Nhân viên Lưu trú" onClose={onClose} size="md">
      <div className={styles.modalContent}>
        <div className={styles.itemSummary}>
          <div className={styles.hotelRow}>
            <span className={styles.hotelName}>{item.hotelName}</span>
            <span className={styles.sheetCode}>{item.sheetCode}</span>
          </div>
          <div className={styles.seasonInfo}>
            <span>{item.seasonName}</span>
            <span> • </span>
            <span>Gửi bởi: <strong>{item.submittedBy.name}</strong></span>
            {item.isUrgent && <Badge variant="danger">Gấp</Badge>}
          </div>
        </div>

        <div className={styles.presetSection}>
          <label className={styles.sectionLabel}>Chọn nhanh lý do hoàn trả phổ biến:</label>
          <div className={styles.presetChips}>
            {PRESET_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                className={`${styles.presetBtn} ${selectedPreset === reason ? styles.presetBtnActive : ''}`}
                onClick={() => handleSelectPreset(reason)}
              >
                {reason}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.presetSection}>
          <label className={styles.sectionLabel}>Chi tiết phản hồi / hướng dẫn chỉnh sửa:</label>
          <textarea
            className={styles.textarea}
            placeholder="Nhập ghi chú cụ thể để nhân viên biết cần sửa điểm nào (ví dụ: Trang 3 điều khoản 2.1 của hợp đồng quy định giá phòng Deluxe là 1.850.000 VND)..."
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
          />
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Hủy bỏ
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={loading || (!customReason.trim() && !selectedPreset)}
        >
          {loading ? 'Đang gửi...' : 'Xác nhận Trả về'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
