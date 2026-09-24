import type { AuditLogEntry } from '../../services/audit.types';
import type { Role } from '@/types/common';
import { Button } from '@/components';
import styles from './AuditLogTable.module.css';

export interface AuditLogTableProps {
  items: AuditLogEntry[];
  loading?: boolean;
  onViewDetail: (log: AuditLogEntry) => void;
}

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  department_head: 'Trưởng bộ phận',
  manager: 'Manager',
  staff: 'Staff',
  seller: 'Seller',
};

function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function hasDetails(log: AuditLogEntry): boolean {
  return Boolean(log.details.reason) || Boolean(log.details.changes?.length);
}

export function AuditLogTable({ items, loading, onViewDetail }: AuditLogTableProps) {
  if (loading) {
    return (
      <div className={styles.tableCard}>
        <p className={styles.emptyText}>Đang tải nhật ký hoạt động...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.tableCard}>
        <p className={styles.emptyText}>Không có hoạt động nào khớp bộ lọc.</p>
      </div>
    );
  }

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: '140px' }}>Thời gian</th>
              <th style={{ width: '190px' }}>Người thực hiện</th>
              <th style={{ width: '170px' }}>Hành động</th>
              <th style={{ width: '260px' }}>Đối tượng</th>
              <th>Mô tả</th>
              <th style={{ width: '80px' }} />
            </tr>
          </thead>
          <tbody>
            {items.map((log) => (
              <tr key={log.id} className={styles.tableRow}>
                <td className={styles.timeText}>{formatDateTime(log.timestamp)}</td>
                <td>
                  <div className={styles.actorName}>{log.actor.name}</div>
                  <div className={styles.subText}>
                    {ROLE_LABELS[log.actor.role] ?? log.actor.role}
                  </div>
                </td>
                <td>
                  <div className={styles.actionText}>{log.actionLabel}</div>
                  <div className={styles.subText}>{log.moduleLabel}</div>
                </td>
                <td>{log.target}</td>
                <td className={styles.summaryText}>{log.summary}</td>
                <td>
                  {hasDetails(log) && (
                    <Button variant="ghost" size="sm" onClick={() => onViewDetail(log)}>
                      Chi tiết
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
