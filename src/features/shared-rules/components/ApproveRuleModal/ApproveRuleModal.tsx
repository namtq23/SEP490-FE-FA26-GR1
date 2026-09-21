import { useState } from 'react';
import { Modal, ModalFooter, Button, Field } from '@/components';
import type { SharedPriceRule, ApproveSharedRuleInput } from '../../services/sharedRule.types';
import styles from './ApproveRuleModal.module.css';

interface ApproveRuleModalProps {
  isOpen: boolean;
  rule: SharedPriceRule | null;
  onClose: () => void;
  onConfirm: (input: Omit<ApproveSharedRuleInput, 'ruleId'>) => Promise<void>;
  loading?: boolean;
}

export function ApproveRuleModal({
  isOpen,
  rule,
  onClose,
  onConfirm,
  loading = false,
}: ApproveRuleModalProps) {
  const [effectiveFrom, setEffectiveFrom] = useState(rule?.effectiveFrom ?? '');
  const [effectiveTo, setEffectiveTo] = useState(rule?.effectiveTo ?? '');
  const [note, setNote] = useState(
    'Đồng ý phê duyệt áp dụng toàn hệ thống. Yêu cầu các bộ phận liên quan cấu hình đúng tỷ lệ.'
  );

  if (!isOpen || !rule) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      effectiveFrom: effectiveFrom || rule.effectiveFrom,
      effectiveTo: effectiveTo || rule.effectiveTo,
      note,
    });
  };

  return (
    <Modal
      title={`Xác nhận Phê duyệt Quy tắc Dùng chung: ${rule.code}`}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.notice}>
          <strong>Phê duyệt quy tắc cấp Tổng quản (Department Head)</strong>
          <span>
            Quy tắc: <strong>{rule.title}</strong>
          </span>
          <span style={{ fontSize: 'var(--text-xs)', marginTop: 2 }}>
            Sau khi duyệt, quy tắc này sẽ lập tức có hiệu lực và áp dụng tự động cho toàn bộ báo giá tour.
          </span>
        </div>

        <div className={styles.dateRow}>
          <Field label="Ngày bắt đầu hiệu lực" required>
            <input
              type="date"
              className={styles.textarea}
              style={{ padding: 'var(--space-2)' }}
              value={effectiveFrom || rule.effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
              required
            />
          </Field>

          <Field label="Ngày kết thúc hiệu lực" required>
            <input
              type="date"
              className={styles.textarea}
              style={{ padding: 'var(--space-2)' }}
              value={effectiveTo || rule.effectiveTo}
              onChange={(e) => setEffectiveTo(e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label="Ý kiến chỉ đạo & Ghi chú của Tổng quản">
          <textarea
            className={styles.textarea}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập hướng dẫn áp dụng hoặc lưu ý đặc biệt cho các bộ phận..."
          />
        </Field>

        <ModalFooter>
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Huỷ bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Đang duyệt...' : '✓ Xác nhận Phê duyệt'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
