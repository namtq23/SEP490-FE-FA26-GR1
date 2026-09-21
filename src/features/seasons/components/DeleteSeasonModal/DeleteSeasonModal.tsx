import type { Season } from '../../services/season.types';
import type { Id } from '@/types/common';
import { Modal, Button } from '@/components';
import styles from './DeleteSeasonModal.module.css';

interface DeleteSeasonModalProps {
  isOpen: boolean;
  season: Season | null;
  loading?: boolean;
  onClose: () => void;
  onConfirmDelete: (id: Id) => Promise<void>;
  onDeactivate: (id: Id) => Promise<void>;
}

export function DeleteSeasonModal({
  isOpen,
  season,
  loading = false,
  onClose,
  onConfirmDelete,
  onDeactivate,
}: DeleteSeasonModalProps) {
  if (!isOpen || !season) return null;

  const isBlocked = season.hotelCoverageCount > 0;

  return (
    <Modal
      title={isBlocked ? 'Không Thể Xóa Mùa Đang Sử Dụng' : `Xác Nhận Xóa Mùa: ${season.name}`}
      onClose={onClose}
      size="md"
    >
      <div className={styles.container}>
        <div className={styles.seasonInfo}>
          <div>
            <strong>Mã mùa:</strong> {season.code} • <strong>Năm:</strong> {season.year}
          </div>
          <div>
            <strong>Tên mùa:</strong> {season.name}
          </div>
          <div>
            <strong>Độ phủ giá:</strong> {season.hotelCoverageCount}/{season.totalHotelsCount} Khách sạn
          </div>
        </div>

        {isBlocked ? (
          <div className={styles.warningBox}>
            <div className={styles.warningTitle}>
              <span>⚠️</span> Ràng Buộc Dữ Liệu Lịch Sử
            </div>
            <p className={styles.warningText}>
              Mùa du lịch <strong>"{season.name}"</strong> hiện đang có{' '}
              <strong>{season.hotelCoverageCount} khách sạn</strong> đã nộp bảng giá và có thể đang
              được sử dụng để tính giá các Tour du lịch.
            </p>
            <p className={styles.warningText}>
              Để đảm bảo tính toàn vẹn của dữ liệu hợp đồng &amp; báo giá, hệ thống không cho phép xóa
              vĩnh viễn mùa này. Bạn nên chuyển trạng thái mùa sang <strong>"Tạm ngưng / Khóa"</strong> để
              ngăn không cho chọn mùa này trong các giao dịch mới.
            </p>
          </div>
        ) : (
          <div className={styles.dangerBox}>
            <div className={styles.dangerTitle}>
              <span>🗑️</span> Cảnh Báo Xóa Dữ Liệu
            </div>
            <p className={styles.dangerText}>
              Mùa du lịch <strong>"{season.name}"</strong> chưa có khách sạn nào nộp bảng giá.
            </p>
            <p className={styles.dangerText}>
              Bạn có chắc chắn muốn xóa vĩnh viễn mùa này không? Dữ liệu sau khi xóa sẽ không thể phục hồi.
            </p>
          </div>
        )}
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Đóng
        </Button>
        {isBlocked ? (
          <Button
            variant="secondary"
            disabled={loading}
            onClick={async () => {
              await onDeactivate(season.id);
              onClose();
            }}
          >
            Chuyển sang Tạm ngưng
          </Button>
        ) : (
          <Button
            variant="danger"
            disabled={loading}
            onClick={async () => {
              await onConfirmDelete(season.id);
            }}
          >
            {loading ? 'Đang xóa...' : 'Xác nhận Xóa vĩnh viễn'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
