import { useState } from 'react';
import type { AuditLogEntry } from '../../services/audit.types';
import { Modal, Badge, Button, Spinner } from '@/components';
import styles from './AuditDetailModal.module.css';

export interface AuditDetailModalProps {
  isOpen: boolean;
  log: AuditLogEntry | null;
  loading?: boolean;
  onClose: () => void;
}

export function AuditDetailModal({ isOpen, log, loading, onClose }: AuditDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyJson = () => {
    if (!log) return;
    void navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      title={log ? `Chi tiết Nhật ký Kiểm toán: ${log.id}` : 'Chi tiết sự kiện'}
      onClose={onClose}
      size="lg"
    >
      {loading || !log ? (
        <div className={styles.loadingBox}>
          <Spinner text="Đang tải chi tiết sự kiện..." />
        </div>
      ) : (
        <div className={styles.container}>
          {/* Header Summary Bar */}
          <div className={styles.headerBar}>
            <div className={styles.headerLeft}>
              <span className={styles.logId}>{log.id}</span>
              <span className={styles.timestamp}>
                🕒 {new Date(log.timestamp).toLocaleString('vi-VN')}
              </span>
            </div>
            <div className={styles.headerRight}>
              <Badge variant={log.status === 'SUCCESS' ? 'success' : log.status === 'WARNING' ? 'warning' : 'danger'}>
                {log.status === 'SUCCESS' ? 'Thành công' : log.status === 'WARNING' ? 'Cảnh báo' : 'Thất bại'}
              </Badge>
              <Badge variant={log.severity === 'critical' ? 'danger' : log.severity === 'high' ? 'warning' : 'info'}>
                Mức độ: {log.severity.toUpperCase()}
              </Badge>
            </div>
          </div>

          {/* Actor & Target Grid */}
          <div className={styles.infoGrid}>
            {/* Box 1: Người thực hiện */}
            <div className={styles.infoBox}>
              <h4 className={styles.boxTitle}>👤 Người thực hiện (Actor)</h4>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Họ và tên:</span>
                <span className={styles.infoValue}><strong>{log.actor.name}</strong></span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Email:</span>
                <span className={styles.infoValue}>{log.actor.email}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Vai trò:</span>
                <span className={styles.infoValue}>
                  <Badge variant="default">{log.actor.role}</Badge>
                </span>
              </div>
              {log.actor.department && (
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Bộ phận:</span>
                  <span className={styles.infoValue}>{log.actor.department}</span>
                </div>
              )}
            </div>

            {/* Box 2: Môi trường & Thiết bị */}
            <div className={styles.infoBox}>
              <h4 className={styles.boxTitle}>🌐 Môi trường mạng & Thiết bị</h4>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Địa chỉ IP:</span>
                <span className={styles.infoValue}>
                  <code className={styles.codeText}>{log.ipAddress}</code>
                </span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Trình duyệt/HĐH:</span>
                <span className={styles.infoValue}>{log.device}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Phân hệ:</span>
                <span className={styles.infoValue}>
                  <strong>{log.moduleLabel}</strong> ({log.module})
                </span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Hành động:</span>
                <span className={styles.infoValue}>
                  <Badge variant="primary">{log.actionLabel}</Badge>
                </span>
              </div>
            </div>
          </div>

          {/* Target Resource Box */}
          <div className={styles.targetSection}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionIcon}>🎯</span>
              <span className={styles.sectionTitle}>Đối tượng chịu tác động</span>
            </div>
            <div className={styles.targetCard}>
              <div className={styles.targetNameRow}>
                <strong className={styles.targetName}>{log.target}</strong>
                {log.targetId && (
                  <span className={styles.targetIdBadge}>Mã: {log.targetId}</span>
                )}
                <span className={styles.targetTypeBadge}>Loại: {log.targetType}</span>
              </div>
              <p className={styles.summaryDesc}>{log.summary}</p>
            </div>
          </div>

          {/* Business Reason Note */}
          {log.details.reason && (
            <div className={styles.reasonSection}>
              <h4 className={styles.sectionTitle}>
                <span>📝</span> Lý do & Ghi chú nghiệp vụ
              </h4>
              <div className={styles.reasonBox}>
                {log.details.reason}
              </div>
            </div>
          )}

          {/* Visual Diff Section: Before vs After Changes */}
          {log.details.changes && log.details.changes.length > 0 ? (
            <div className={styles.diffSection}>
              <h4 className={styles.sectionTitle}>
                <span>⚖️</span> Đối soát Dữ liệu Thay đổi (Visual Diff Before / After)
              </h4>
              <div className={styles.diffTableWrapper}>
                <table className={styles.diffTable}>
                  <thead>
                    <tr>
                      <th style={{ width: '28%' }}>Trường dữ liệu</th>
                      <th style={{ width: '36%' }}>Giá trị trước (Old Value)</th>
                      <th style={{ width: '36%' }}>Giá trị sau (New Value)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {log.details.changes.map((change, idx) => (
                      <tr key={idx}>
                        <td>
                          <div className={styles.fieldInfo}>
                            <strong className={styles.fieldLabel}>{change.label}</strong>
                            <span className={styles.fieldKey}>{change.field}</span>
                          </div>
                        </td>
                        <td>
                          <div className={styles.oldValueBox}>
                            {change.oldValue !== null && change.oldValue !== undefined ? (
                              <span>{String(change.oldValue)}</span>
                            ) : (
                              <em className={styles.nullText}>— (Chưa có)</em>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className={styles.newValueBox}>
                            {change.newValue !== null && change.newValue !== undefined ? (
                              <span>{String(change.newValue)}</span>
                            ) : (
                              <em className={styles.nullText}>— (Đã xóa)</em>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className={styles.noDiffNote}>
              ℹ️ Sự kiện này không làm thay đổi trực tiếp cấu trúc trường dữ liệu bảng (ghi nhận nhật ký truy cập hoặc thao tác tra cứu).
            </div>
          )}

          {/* Technical Metadata (JSON Viewer) */}
          <div className={styles.metadataSection}>
            <div className={styles.metaHeader}>
              <span className={styles.metaTitle}>⚙️ Dữ liệu Kỹ thuật (Audit Metadata)</span>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={handleCopyJson}
              >
                {copied ? '✓ Đã sao chép JSON' : '📋 Sao chép JSON'}
              </button>
            </div>
            <pre className={styles.jsonBlock}>
              {JSON.stringify(
                {
                  id: log.id,
                  timestamp: log.timestamp,
                  actorId: log.actor.id,
                  ipAddress: log.ipAddress,
                  device: log.device,
                  module: log.module,
                  action: log.action,
                  targetId: log.targetId,
                  metadata: log.details.metadata ?? {},
                },
                null,
                2
              )}
            </pre>
          </div>

          {/* Footer Actions */}
          <div className={styles.footerRow}>
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
