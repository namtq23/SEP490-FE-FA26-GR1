import type { AuditLogEntry, AuditSeverity, AuditStatus, AuditAction } from '../../services/audit.types';
import { Badge, Button } from '@/components';
import type { BadgeVariant } from '@/components';
import styles from './AuditLogTable.module.css';

export interface AuditLogTableProps {
  items: AuditLogEntry[];
  loading?: boolean;
  onViewDetail: (log: AuditLogEntry) => void;
}

const SEVERITY_CONFIG: Record<AuditSeverity, { label: string; variant: BadgeVariant }> = {
  low: { label: 'Thấp', variant: 'default' },
  medium: { label: 'Trung bình', variant: 'info' },
  high: { label: 'Cao', variant: 'warning' },
  critical: { label: 'Nghiêm trọng', variant: 'danger' },
};

const STATUS_CONFIG: Record<AuditStatus, { label: string; variant: BadgeVariant }> = {
  SUCCESS: { label: 'Thành công', variant: 'success' },
  FAILED: { label: 'Thất bại', variant: 'danger' },
  WARNING: { label: 'Cảnh báo', variant: 'warning' },
};

const ACTION_COLOR_MAP: Record<AuditAction, string> = {
  LOGIN: '#2b6cb0',
  LOGOUT: '#4a5568',
  PASSWORD_RESET: '#d69e2e',
  CREATE: '#2f855a',
  UPDATE: '#3182ce',
  DELETE: '#e53e3e',
  SUBMIT_APPROVAL: '#805ad5',
  APPROVE: '#276749',
  REJECT: '#c53030',
  EXPORT: '#319795',
  IMPORT: '#dd6b20',
  CONFIG_CHANGE: '#b7791f',
};

function formatDateTime(isoString: string): { dateStr: string; timeStr: string } {
  try {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    const secs = String(d.getSeconds()).padStart(2, '0');
    return {
      dateStr: `${day}/${month}/${year}`,
      timeStr: `${hours}:${mins}:${secs}`,
    };
  } catch {
    return { dateStr: isoString, timeStr: '' };
  }
}

export function AuditLogTable({ items, loading, onViewDetail }: AuditLogTableProps) {
  if (loading) {
    return (
      <div className={styles.tableCard}>
        <div className={styles.emptyState}>
          <div className={styles.spinnerIcon}>⏳</div>
          <p className={styles.emptyText}>Đang tải danh sách nhật ký kiểm toán...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.tableCard}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📂</div>
          <p className={styles.emptyTitle}>Không tìm thấy sự kiện nào</p>
          <p className={styles.emptyText}>Thử thay đổi bộ lọc tìm kiếm hoặc từ khóa tra cứu.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: '130px' }}>Thời gian</th>
              <th style={{ width: '210px' }}>Người thực hiện</th>
              <th style={{ width: '190px' }}>Hành động & Phân hệ</th>
              <th>Đối tượng tác động & Tóm tắt</th>
              <th style={{ width: '140px' }}>Mức độ & Kết quả</th>
              <th style={{ width: '160px' }}>Địa chỉ IP / Thiết bị</th>
              <th style={{ width: '90px', textAlign: 'center' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {items.map((log) => {
              const { dateStr, timeStr } = formatDateTime(log.timestamp);
              const severityCfg = SEVERITY_CONFIG[log.severity] ?? SEVERITY_CONFIG.low;
              const statusCfg = STATUS_CONFIG[log.status] ?? STATUS_CONFIG.SUCCESS;
              const actionColor = ACTION_COLOR_MAP[log.action] ?? '#4a5568';

              return (
                <tr key={log.id} className={styles.tableRow}>
                  {/* Thời gian */}
                  <td>
                    <div className={styles.timeCell}>
                      <span className={styles.dateText}>{dateStr}</span>
                      <span className={styles.timeText}>{timeStr}</span>
                      <span className={styles.logIdBadge}>{log.id}</span>
                    </div>
                  </td>

                  {/* Người thực hiện */}
                  <td>
                    <div className={styles.actorCell}>
                      <div className={styles.avatarCircle}>{log.actor.avatarText}</div>
                      <div className={styles.actorInfo}>
                        <span className={styles.actorName}>{log.actor.name}</span>
                        <span className={styles.actorEmail}>{log.actor.email}</span>
                        <div className={styles.actorRoleTag}>
                          <Badge variant="default" className={styles.roleBadge}>
                            {log.actor.role}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Hành động & Phân hệ */}
                  <td>
                    <div className={styles.actionCell}>
                      <span
                        className={styles.actionTag}
                        style={{ borderColor: actionColor, color: actionColor }}
                      >
                        {log.actionLabel}
                      </span>
                      <span className={styles.moduleName}>📁 {log.moduleLabel}</span>
                    </div>
                  </td>

                  {/* Đối tượng tác động & Tóm tắt */}
                  <td>
                    <div className={styles.targetCell}>
                      <div className={styles.targetRow}>
                        <strong className={styles.targetTitle}>{log.target}</strong>
                        {log.targetId && (
                          <span className={styles.targetCodeBadge}>{log.targetId}</span>
                        )}
                      </div>
                      <p className={styles.summaryText}>{log.summary}</p>
                    </div>
                  </td>

                  {/* Mức độ & Kết quả */}
                  <td>
                    <div className={styles.statusCell}>
                      <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                      <div className={styles.severityRow}>
                        <span className={styles.severityDot} data-severity={log.severity} />
                        <span className={styles.severityLabel}>{severityCfg.label}</span>
                      </div>
                    </div>
                  </td>

                  {/* Địa chỉ IP / Thiết bị */}
                  <td>
                    <div className={styles.networkCell}>
                      <span className={styles.ipAddress}>🌐 {log.ipAddress}</span>
                      <span className={styles.deviceText} title={log.device}>
                        💻 {log.device}
                      </span>
                    </div>
                  </td>

                  {/* Thao tác */}
                  <td style={{ textAlign: 'center' }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetail(log)}
                      title="Xem chi tiết và đối chiếu thay đổi"
                      className={styles.viewBtn}
                    >
                      👁️ Chi tiết
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
