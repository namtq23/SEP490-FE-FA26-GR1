import { Badge, Button } from '@/components';
import type { SharedPriceRule, DepartmentSource } from '../../services/sharedRule.types';
import styles from './SharedRuleTable.module.css';

interface SharedRuleTableProps {
  rules: SharedPriceRule[];
  onViewDetail: (rule: SharedPriceRule) => void;
  onApprove: (rule: SharedPriceRule) => void;
  onReject: (rule: SharedPriceRule) => void;
}

export function SharedRuleTable({
  rules,
  onViewDetail,
  onApprove,
  onReject,
}: SharedRuleTableProps) {
  const getDeptBadge = (dept: DepartmentSource, label: string) => {
    switch (dept) {
      case 'company_wide':
        return <Badge variant="primary">{label}</Badge>;
      case 'accommodation':
        return <Badge variant="info">{label}</Badge>;
      case 'transport':
        return <Badge variant="warning">{label}</Badge>;
      default:
        return <Badge variant="default">{label}</Badge>;
    }
  };

  const getStatusBadge = (status: SharedPriceRule['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="warning">Chờ Tổng quản duyệt</Badge>;
      case 'approved':
        return <Badge variant="success">Đã áp dụng toàn quốc</Badge>;
      case 'rejected':
        return <Badge variant="danger">Đã từ chối</Badge>;
      case 'draft':
        return <Badge variant="default">Bản nháp</Badge>;
    }
  };

  if (rules.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          Không có quy tắc dùng chung nào phù hợp với bộ lọc hiện tại.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Quy tắc & Phạm vi</th>
            <th>Phòng ban đề xuất</th>
            <th>Người gửi</th>
            <th>Mức điều chỉnh / Công thức</th>
            <th>Hiệu lực áp dụng</th>
            <th>Trạng thái</th>
            <th style={{ textAlign: 'right' }}>Thao tác của Tổng quản</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr key={rule.id}>
              <td>
                <span className={styles.ruleCode}>{rule.code}</span>
                <div className={styles.ruleTitle}>
                  <span>{rule.title}</span>
                  {rule.urgentLevel === 'urgent' && rule.status === 'pending' && (
                    <span className={styles.urgentTag}>Khẩn cấp</span>
                  )}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)', marginTop: 2 }}>
                  {rule.scopeDescription}
                </div>
              </td>
              <td>{getDeptBadge(rule.departmentSource, rule.departmentLabel)}</td>
              <td>
                <div className={styles.submitterCell}>
                  <div className={styles.avatar}>{rule.submittedBy.avatarText}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                      {rule.submittedBy.name}
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                      {rule.submittedAt}
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <div className={styles.formulaVal}>
                  {rule.formulaType === 'percentage' && `+${rule.value}%`}
                  {rule.formulaType === 'fixed_amount' && `+${rule.value.toLocaleString('vi-VN')} đ`}
                  {rule.formulaType === 'condition' && `${rule.value} suất miễn phí`}
                  {rule.formulaType === 'tiered' && `${rule.value}%`}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)' }}>
                  {rule.unit}
                </div>
              </td>
              <td>
                <div style={{ fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}>
                  {rule.effectiveFrom} → {rule.effectiveTo}
                </div>
              </td>
              <td>{getStatusBadge(rule.status)}</td>
              <td style={{ textAlign: 'right' }}>
                <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetail(rule)}
                  >
                    👁 Chi tiết & Tác động
                  </Button>

                  {rule.status === 'pending' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onApprove(rule)}
                      >
                        ✓ Duyệt
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onReject(rule)}
                      >
                        ✕ Từ chối
                      </Button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
