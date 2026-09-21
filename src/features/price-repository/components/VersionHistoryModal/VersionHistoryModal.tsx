import type { PriceVersionHistoryItem } from '../../services/priceRepository.types';
import { Modal, Button, Badge } from '@/components';
import styles from './VersionHistoryModal.module.css';

interface VersionHistoryModalProps {
  hotelName: string | null;
  history: PriceVersionHistoryItem[];
  loading?: boolean;
  onClose: () => void;
}

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function VersionHistoryModal({
  hotelName,
  history,
  loading,
  onClose,
}: VersionHistoryModalProps) {
  if (!hotelName) return null;

  return (
    <Modal
      title={`Lịch sử biểu giá & Hợp đồng qua các năm: ${hotelName}`}
      onClose={onClose}
      size="lg"
    >
      {loading ? (
        <div className={styles.emptyState}>
          <p>⏳ Đang tải dữ liệu lịch sử các phiên bản giá...</p>
        </div>
      ) : history.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Chưa có dữ liệu lịch sử các năm trước cho khách sạn này.</p>
        </div>
      ) : (
        <div className={styles.timelineList}>
          {history.map((item, index) => (
            <div key={item.versionId} className={styles.timelineItem}>
              <div className={styles.timelineDot} />
              <div className={styles.timelineHeader}>
                <div className={styles.versionTitle}>
                  <span>{item.versionLabel}</span>
                  <Badge variant={index === 0 ? 'success' : 'default'}>
                    Năm {item.seasonYear}
                  </Badge>
                </div>
                <span className={styles.validPeriod}>
                  Thời hạn: {item.validPeriod}
                </span>
              </div>

              <div className={styles.detailsGrid}>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Mùa du lịch áp dụng</span>
                  <span className={styles.detailValue}>{item.seasonName}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Giá phòng trung bình</span>
                  <span className={styles.detailValue}>
                    {formatCurrency(item.avgRoomPrice)}
                    {item.priceChangePercentVsPrevYear !== undefined && (
                      <span className={styles.priceIncrease}>
                        (+{item.priceChangePercentVsPrevYear}%)
                      </span>
                    )}
                  </span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Phê duyệt bởi</span>
                  <span className={styles.detailValue}>{item.approvedBy}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Ngày duyệt</span>
                  <span className={styles.detailValue}>{item.approvedAt}</span>
                </div>
              </div>

              {item.note && (
                <div className={styles.noteBox}>
                  <strong>Ghi chú biến động:</strong> {item.note}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
