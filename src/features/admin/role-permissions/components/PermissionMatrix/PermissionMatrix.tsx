import { GROUP_LABELS, GROUP_ORDER } from '../../services/rolePermission.groups';
import type { PermissionDefinition, PermissionGroup } from '../../services/rolePermission.types';
import styles from './PermissionMatrix.module.css';

interface Props {
  permissions: PermissionDefinition[];
  selected: string[];
  readOnly: boolean;
  onToggle: (id: string) => void;
  openGroups: Set<PermissionGroup>;
  onToggleGroup: (group: PermissionGroup) => void;
  /** Quyền của vai trò đã bị thu hồi riêng cho người dùng đang xem */
  revoked?: string[];
}

export function PermissionMatrix({ permissions, selected, readOnly, onToggle, openGroups, onToggleGroup, revoked = [] }: Props) {
  if (permissions.length === 0) return <div className={styles.empty}>Không có quyền nào phù hợp bộ lọc.</div>;

  return <div className={styles.groups}>{GROUP_ORDER.map((group) => {
    const items = permissions.filter((item) => item.group === group);
    if (items.length === 0) return null;
    const open = openGroups.has(group);
    const bodyId = `permission-group-${group}`;
    return <section key={group} className={styles.group} aria-label={GROUP_LABELS[group]}>
      <button type="button" className={styles.groupHeader} aria-expanded={open} aria-controls={bodyId} onClick={() => onToggleGroup(group)}>
        <span className={styles.chevron} aria-hidden="true">{open ? '▾' : '▸'}</span>
        <h3>{GROUP_LABELS[group]}</h3>
        <span className={styles.count}>{items.filter((item) => selected.includes(item.id)).length}/{items.length} quyền</span>
      </button>
      {open && <div id={bodyId} className={styles.rows}>{items.map((permission) => <label key={permission.id} className={`${styles.row} ${readOnly ? styles.readOnly : ''}`}>
        <input type="checkbox" checked={selected.includes(permission.id)} disabled={readOnly} onChange={() => onToggle(permission.id)} />
        <span className={styles.rowCopy}><strong>{permission.name}{permission.sensitive && <em>Nhạy cảm</em>}{revoked.includes(permission.id) && <em className={styles.revoked}>Đã thu hồi</em>}</strong><small>{permission.description}</small></span>
        <code>{permission.id}</code>
      </label>)}</div>}
    </section>;
  })}</div>;
}
