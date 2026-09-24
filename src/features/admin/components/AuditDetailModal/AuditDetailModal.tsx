import type { AuditLogEntry, FieldChange } from '../../services/audit.types';
import { Modal, Button } from '@/components';
import styles from './AuditDetailModal.module.css';

export interface AuditDetailModalProps {
  log: AuditLogEntry | null;
  onClose: () => void;
}

function formatValue(value: FieldChange['oldValue']): string {
  return value === null || value === '' ? '—' : String(value);
}

export function AuditDetailModal({ log, onClose }: AuditDetailModalProps) {
  if (!log) return null;

  const changes = log.details.changes ?? [];

  return (
    <Modal title={`${log.actionLabel} · ${log.target}`} onClose={onClose} size="md">
      <div className={styles.container}>
        <p className={styles.meta}>
          {new Date(log.timestamp).toLocaleString('vi-VN')} · {log.actor.name}
        </p>

        {log.details.reason && (
          <div>
            <h4 className={styles.sectionTitle}>Lý do</h4>
            <div className={styles.reasonBox}>{log.details.reason}</div>
          </div>
        )}

        {changes.length > 0 && (
          <div>
            <h4 className={styles.sectionTitle}>Thay đổi</h4>
            <table className={styles.diffTable}>
              <thead>
                <tr>
                  <th>Trường</th>
                  <th>Trước</th>
                  <th>Sau</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((change) => (
                  <tr key={change.field}>
                    <td>{change.label}</td>
                    <td className={styles.oldValue}>{formatValue(change.oldValue)}</td>
                    <td className={styles.newValue}>{formatValue(change.newValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.footerRow}>
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
