import { useState } from 'react';
import { Modal, ModalFooter, Button, Field } from '@/components';
import type { SharedPriceRule, RejectSharedRuleInput } from '../../services/sharedRule.types';
import styles from './RejectRuleModal.module.css';

interface RejectRuleModalProps {
  isOpen: boolean;
  rule: SharedPriceRule | null;
  onClose: () => void;
  onConfirm: (input: Omit<RejectSharedRuleInput, 'ruleId'>) => Promise<void>;
  loading?: boolean;
}

export function RejectRuleModal({
  isOpen,
  rule,
  onClose,
  onConfirm,
  loading = false,
}: RejectRuleModalProps) {
  const [reasonCategory, setReasonCategory] = useState<RejectSharedRuleInput['reasonCategory']>(
    'unreasonable_margin'
  );
  const [reasonDetail, setReasonDetail] = useState('');

  if (!isOpen || !rule) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      reasonCategory,
      reasonDetail:
        reasonDetail.trim() ||
        'Đề xuất chưa phù hợp với định hướng kinh doanh hiện tại của công ty.',
    });
  };

  return (
    <Modal
      title={`Từ chối Đề xuất Quy tắc Dùng chung: ${rule.code}`}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.warningBox}>
          <strong>Từ chối đề xuất quy tắc giá dùng chung</strong>
          <span>
            Quy tắc: <strong>{rule.title}</strong>
          </span>
          <span style={{ fontSize: 'var(--text-xs)', marginTop: 2 }}>
            Lý do từ chối và phản hồi sẽ được gửi trực tiếp về cho {rule.submittedBy.name} (
            {rule.departmentLabel}) để điều chỉnh lại.
          </span>
        </div>

        <Field label="Nhóm lý do từ chối" required>
          <select
            className={styles.select}
            value={reasonCategory}
            onChange={(e) =>
              setReasonCategory(e.target.value as RejectSharedRuleInput['reasonCategory'])
            }
          >
            <option value="unreasonable_margin">
              Mức phụ thu / chiết khấu làm giảm biên lợi nhuận tour quá mức
            </option>
            <option value="lack_of_contract">
              Thiếu hợp đồng hoặc cam kết bảo lưu giá từ phía đối tác cung ứng
            </option>
            <option value="hurts_competitiveness">
              Giá bán sau điều chỉnh quá cao, gây bất lợi khi chào giá cạnh tranh
            </option>
            <option value="other">Lý do khác (chi tiết bên dưới)</option>
          </select>
        </Field>

        <Field label="Giải trình chi tiết & Yêu cầu phòng ban sửa đổi" required>
          <textarea
            className={styles.textarea}
            rows={4}
            value={reasonDetail}
            onChange={(e) => setReasonDetail(e.target.value)}
            placeholder="Nêu rõ căn cứ từ chối và gợi ý phương án điều chỉnh lại tỷ lệ/công thức..."
            required
          />
        </Field>

        <ModalFooter>
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Huỷ bỏ
          </Button>
          <Button variant="danger" type="submit" disabled={loading}>
            {loading ? 'Đang gửi phản hồi...' : '✕ Xác nhận Từ chối đề xuất'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
