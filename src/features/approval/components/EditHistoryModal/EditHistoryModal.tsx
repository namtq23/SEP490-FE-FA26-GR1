import { Modal, Button, Badge } from '@/components';
import type { ApprovalHistoryItem } from '../../services/approval.types';
import styles from './EditHistoryModal.module.css';

interface Props {
  history: ApprovalHistoryItem[];
  onClose: () => void;
}

export function EditHistoryModal({ history, onClose }: Props) {
  const getActionBadge = (action: ApprovalHistoryItem['action']) => {
    switch (action) {
      case 'submitted':
        return <Badge variant="info">Nộp phê duyệt</Badge>;
      case 'approved':
        return <Badge variant="success">Đã phê duyệt</Badge>;
      case 'returned':
        return <Badge variant="danger">Yêu cầu sửa lại</Badge>;
      case 'updated':
        return <Badge variant="warning">Cập nhật bổ sung</Badge>;
      default:
        return <Badge>Khác</Badge>;
    }
  };

  const getDotClass = (action: ApprovalHistoryItem['action']) => {
    switch (action) {
      case 'submitted':
        return styles.dotSubmitted;
      case 'approved':
        return styles.dotApproved;
      case 'returned':
        return styles.dotReturned;
      default:
        return '';
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('vi-VN')} lúc ${d.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return isoString;
    }
  };

  return (
    <Modal title="Lịch sử thẩm định & Phê duyệt" onClose={onClose} size="md">
      <div className={styles.timeline}>
        {history.map((item) => (
          <div key={item.id} className={styles.item}>
            <span className={`${styles.dot} ${getDotClass(item.action)}`} />

            <div className={styles.header}>
              <div>
                <span className={styles.actor}>{item.actorName}</span>
                <span className={styles.role}>({item.actorRole})</span>
              </div>
              <div>{getActionBadge(item.action)}</div>
            </div>

            <span className={styles.time}>{formatTime(item.timestamp)}</span>

            {item.comment && (
              <div className={styles.commentBox}>{item.comment}</div>
            )}

            {item.effectiveRange && (
              <div className={styles.effectiveRange}>
                📅 Thời hạn hiệu lực: {item.effectiveRange}
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
