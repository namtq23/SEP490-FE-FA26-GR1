import { GROUP_LABELS, GROUP_ORDER } from '../../services/rolePermission.groups';
import type { PermissionDefinition } from '../../services/rolePermission.types';
import styles from './PermissionMatrix.module.css';

interface Props {
  permissions: PermissionDefinition[];
  selected: string[];
  readOnly: boolean;
  onToggle: (id: string) => void;
}

export function PermissionMatrix({ permissions, selected, readOnly, onToggle }: Props) {
  if (permissions.length === 0) return <div className={styles.empty}>Không có quyền nào phù hợp bộ lọc.</div>;

  return <div className={styles.groups}>{GROUP_ORDER.map((group) => {
    const items = permissions.filter((item) => item.group === group);
    if (items.length === 0) return null;
    return <section key={group} className={styles.group} aria-label={GROUP_LABELS[group]}>
      <div className={styles.groupHeader}><h3>{GROUP_LABELS[group]}</h3><span>{items.filter((item) => selected.includes(item.id)).length}/{items.length} quyền</span></div>
      <div className={styles.rows}>{items.map((permission) => <label key={permission.id} className={`${styles.row} ${readOnly ? styles.readOnly : ''}`}>
        <input type="checkbox" checked={selected.includes(permission.id)} disabled={readOnly} onChange={() => onToggle(permission.id)} />
        <span className={styles.rowCopy}><strong>{permission.name}{permission.sensitive && <em>Nhạy cảm</em>}</strong><small>{permission.description}</small></span>
        <code>{permission.id}</code>
      </label>)}</div>
    </section>;
  })}</div>;
}
