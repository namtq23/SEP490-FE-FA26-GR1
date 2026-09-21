import { Modal, Button, Badge } from '@/components';
import type { ActionItemPriceSheet } from '../../services/dashboard.types';
import styles from './FeedbackDetailModal.module.css';

interface Props {
  item: ActionItemPriceSheet | null;
  onClose: () => void;
  onOpenEditor: (item: ActionItemPriceSheet) => void;
}

export function FeedbackDetailModal({ item, onClose, onOpenEditor }: Props) {
  if (!item) return null;

  return (
    <Modal
      title="Chi tiết Yêu cầu Chỉnh sửa Bảng giá"
      onClose={onClose}
      size="md"
    >
      <div className={styles.container}>
        <div className={styles.headerBox}>
          <div className={styles.hotelInfo}>
            <h3 className={styles.hotelName}>{item.hotelName}</h3>
            <div className={styles.metaRow}>
              <span className={styles.stars}>{'★'.repeat(item.hotelStar)}</span>
              <span className={styles.area}>📍 {item.area}</span>
              <span className={styles.season}>🗓 {item.seasonName}</span>
            </div>
          </div>
          <Badge variant="danger">Bị trả về</Badge>
        </div>

        <div className={styles.senderInfo}>
          <div className={styles.avatar}>QL</div>
          <div className={styles.senderText}>
            <span className={styles.senderName}>{item.returnedBy ?? 'Manager Lưu trú'}</span>
            <span className={styles.senderTime}>Trả về lúc: {item.returnedAt ?? item.updatedAt}</span>
          </div>
        </div>

        <div className={styles.feedbackSection}>
          <h4 className={styles.sectionTitle}>Nội dung nhận xét & Yêu cầu từ Manager:</h4>
          <div className={styles.feedbackCard}>
            <p className={styles.feedbackBody}>{item.returnedReason}</p>
          </div>
        </div>

        {item.sourcePdfName && (
          <div className={styles.pdfRefBox}>
            <span className={styles.pdfIcon}>📄</span>
            <div className={styles.pdfInfo}>
              <span className={styles.pdfTitle}>Tài liệu đối chiếu tham chiếu:</span>
              <span className={styles.pdfName}>{item.sourcePdfName}</span>
            </div>
          </div>
        )}

        <div className={styles.checklist}>
          <h5 className={styles.checklistTitle}>Các bước khắc phục khuyến nghị:</h5>
          <ul>
            <li>Kiểm tra lại trang hợp đồng tương ứng với ghi chú của Manager.</li>
            <li>Cập nhật lại giá ô ma trận (giá offer riêng hoặc phụ thu).</li>
            <li>Ghi chú ngắn gọn giải trình thay đổi và bấm "Gửi duyệt lại".</li>
          </ul>
        </div>

        <Modal.Footer>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onClose();
              onOpenEditor(item);
            }}
          >
            Mở Trình sửa bảng giá ngay →
          </Button>
        </Modal.Footer>
      </div>
    </Modal>
  );
}
