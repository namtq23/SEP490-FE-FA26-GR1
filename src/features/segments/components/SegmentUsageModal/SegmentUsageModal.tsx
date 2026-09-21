import type { NationalitySegment, LinkedServiceItem } from '../../services/segment.types';
import { Modal, Button, Badge } from '@/components';
import styles from './SegmentUsageModal.module.css';

interface SegmentUsageModalProps {
  isOpen: boolean;
  segment?: NationalitySegment;
  services: LinkedServiceItem[];
  loading?: boolean;
  onClose: () => void;
}

export function SegmentUsageModal({
  isOpen,
  segment,
  services,
  loading,
  onClose,
}: SegmentUsageModalProps) {
  if (!isOpen || !segment) return null;

  return (
    <Modal
      title={`Liên kết sử dụng: ${segment.name}`}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.usageHeader}>
        Phân khúc <strong>{segment.name}</strong> ({segment.code}) đang được tham chiếu trong các biểu giá dịch vụ sau:
      </div>

      {loading ? (
        <div className={styles.emptyState}>
          <p>⏳ Đang kiểm tra các dịch vụ liên kết...</p>
        </div>
      ) : services.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Chưa có bảng giá phòng hoặc tour nào liên kết trực tiếp với phân khúc này.</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Loại dịch vụ</th>
                <th>Tên đơn vị & Địa phương</th>
                <th>Số hợp đồng</th>
                <th>Mùa áp dụng</th>
                <th>Thời hạn hiệu lực</th>
              </tr>
            </thead>
            <tbody>
              {services.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Badge variant={item.serviceType === 'hotel' ? 'primary' : 'info'}>
                      {item.serviceType === 'hotel' ? 'Khách sạn' : 'Dịch vụ'}
                    </Badge>
                  </td>
                  <td>
                    <div className={styles.serviceName}>{item.name}</div>
                    <div style={{ fontSize: '11.5px', color: '#718096' }}>{item.location}</div>
                  </td>
                  <td>
                    <span className={styles.contractCode}>{item.contractNumber}</span>
                  </td>
                  <td>{item.appliedSeason}</td>
                  <td style={{ fontSize: '12px', color: '#4a5568' }}>{item.validPeriod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={styles.warningBox}>
        <span>⚠️</span>
        <span>
          <strong>Lưu ý:</strong> Việc tạm ngưng phân khúc này sẽ ảnh hưởng đến việc hiển thị cột phân khúc trong Ma trận giá của các bảng giá nói trên.
        </span>
      </div>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
