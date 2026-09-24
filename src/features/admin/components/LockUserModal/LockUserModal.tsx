import { useState, useEffect, type FormEvent } from 'react';
import type { User } from '../../services/user.types';
import { Modal, Button } from '@/components';
import styles from './LockUserModal.module.css';

interface LockUserModalProps {
  isOpen: boolean;
  user?: User;
  onClose: () => void;
  onConfirm: (userId: string, reason?: string) => Promise<void>;
}

const COMMON_REASONS = [
  'Tạm ngưng công tác / Nghỉ phép dài hạn theo đơn cá nhân',
  'Chấm dứt hợp đồng lao động / Bàn giao xong công tác',
  'Nghi ngờ rò rỉ bảo mật / Đăng nhập sai mật khẩu nhiều lần',
  'Chuyển đổi vị trí công tác nội bộ tạm thời vô hiệu hóa quyền cũ',
  'Khác (nhập chi tiết bên dưới)',
];

export function LockUserModal({
  isOpen,
  user,
  onClose,
  onConfirm,
}: LockUserModalProps) {
  const [selectedReason, setSelectedReason] = useState(COMMON_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLocking = user?.status === 'active';

  useEffect(() => {
    setSelectedReason(COMMON_REASONS[0]);
    setCustomReason('');
    setError(null);
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);

      let finalReason = selectedReason;
      if (selectedReason === 'Khác (nhập chi tiết bên dưới)') {
        finalReason = customReason.trim() || 'Khóa tài khoản theo yêu cầu của Quản trị viên.';
      } else if (customReason.trim()) {
        finalReason = `${selectedReason} - ${customReason.trim()}`;
      }

      await onConfirm(user.id, isLocking ? finalReason : undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi xử lý trạng thái tài khoản.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={isLocking ? `🔒 Khóa tài khoản: ${user.name}` : `🔓 Mở khóa tài khoản: ${user.name}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.container}>
        {error && (
          <div style={{ color: 'var(--color-danger)', fontSize: 'var(--font-size-sm)', background: '#fff5f5', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)' }}>
            {error}
          </div>
        )}

        {isLocking ? (
          <div className={`${styles.warningBox} ${styles.warningLock}`}>
            <span className={styles.warningIcon}>⚠️</span>
            <div>
              <strong>Lưu ý quan trọng:</strong> Khi khóa, tài khoản <strong>{user.name}</strong> ({user.employeeCode}) sẽ bị chấm dứt phiên đăng nhập ngay lập tức và không thể truy cập các tính năng định giá hay quản trị trong hệ thống.
            </div>
          </div>
        ) : (
          <div className={`${styles.warningBox} ${styles.warningUnlock}`}>
            <span className={styles.warningIcon}>✅</span>
            <div>
              <strong>Xác nhận mở khóa:</strong> Tài khoản <strong>{user.name}</strong> ({user.employeeCode}) sẽ được khôi phục quyền truy cập bình thường với vai trò <strong>{user.role}</strong>.
            </div>
          </div>
        )}

        <div className={styles.userInfoBox}>
          <div><strong>Nhân viên:</strong> {user.name}</div>
          <div><strong>Mã NV:</strong> {user.employeeCode} | <strong>Email:</strong> {user.email}</div>
          <div><strong>Phòng ban:</strong> {user.department}</div>
        </div>

        {isLocking && (
          <div className={styles.formGroup}>
            <label className={styles.label}>Lý do khóa tài khoản *</label>
            <select
              className={styles.select}
              value={selectedReason}
              onChange={(e) => setSelectedReason(e.target.value)}
            >
              {COMMON_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <textarea
              className={styles.textarea}
              placeholder="Ghi chú chi tiết thêm về lý do khóa (nếu có)..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
            />
          </div>
        )}

        <div className={styles.actions}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button
            variant={isLocking ? 'danger' : 'primary'}
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Đang xử lý...' : isLocking ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
