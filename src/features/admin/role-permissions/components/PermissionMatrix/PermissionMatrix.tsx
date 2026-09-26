import { useRef, type KeyboardEvent } from 'react';
import { GROUP_LABELS, GROUP_ORDER } from '../../services/rolePermission.groups';
import type { PermissionDefinition, PermissionGroup } from '../../services/rolePermission.types';
import styles from './PermissionMatrix.module.css';

interface Props {
  /** Toàn bộ quyền — dùng để đếm "đã cấp/tổng" trên tab */
  allPermissions: PermissionDefinition[];
  /** Quyền sau khi áp bộ lọc tìm kiếm */
  permissions: PermissionDefinition[];
  selected: string[];
  readOnly: boolean;
  onToggle: (id: string) => void;
  activeGroup: PermissionGroup;
  onGroupChange: (group: PermissionGroup) => void;
  /** Quyền của vai trò đã bị thu hồi riêng cho người dùng đang xem */
  revoked?: string[];
}

export function PermissionMatrix({ allPermissions, permissions, selected, readOnly, onToggle, activeGroup, onGroupChange, revoked = [] }: Props) {
  const tabRefs = useRef<Partial<Record<PermissionGroup, HTMLButtonElement | null>>>({});
  const enabledGroups = GROUP_ORDER.filter((group) => permissions.some((item) => item.group === group));

  if (enabledGroups.length === 0) return <div className={styles.empty}>Không có quyền nào phù hợp bộ lọc.</div>;

  // Tab đang chọn không còn kết quả (do lọc) → chuyển sang nhóm đầu tiên còn kết quả
  const current = enabledGroups.includes(activeGroup) ? activeGroup : enabledGroups[0];
  const items = permissions.filter((item) => item.group === current);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = enabledGroups.indexOf(current);
    const next = enabledGroups[(index + step + enabledGroups.length) % enabledGroups.length];
    onGroupChange(next);
    tabRefs.current[next]?.focus();
  };

  return <div className={styles.wrapper}>
    <div role="tablist" aria-label="Nhóm chức năng" className={styles.tabs}>
      {GROUP_ORDER.map((group) => {
        const groupItems = allPermissions.filter((item) => item.group === group);
        const granted = groupItems.filter((item) => selected.includes(item.id)).length;
        const enabled = enabledGroups.includes(group);
        const active = group === current;
        return <button key={group} ref={(el) => { tabRefs.current[group] = el; }} type="button" role="tab"
          id={`permission-tab-${group}`} aria-selected={active} aria-controls="permission-panel" tabIndex={active ? 0 : -1}
          disabled={!enabled} className={`${styles.tab} ${active ? styles.tabActive : ''}`}
          onClick={() => onGroupChange(group)} onKeyDown={handleKeyDown}>
          {GROUP_LABELS[group]}
          <span className={`${styles.count} ${granted > 0 ? styles.countOn : ''}`}>{granted}/{groupItems.length}</span>
        </button>;
      })}
    </div>

    <div id="permission-panel" role="tabpanel" aria-labelledby={`permission-tab-${current}`} className={styles.rows}>
      {items.map((permission) => <label key={permission.id} className={`${styles.row} ${readOnly ? styles.readOnly : ''}`}>
        <input type="checkbox" checked={selected.includes(permission.id)} disabled={readOnly} onChange={() => onToggle(permission.id)} />
        <span className={styles.rowCopy}><strong>{permission.name}{permission.sensitive && <em>Nhạy cảm</em>}{revoked.includes(permission.id) && <em className={styles.revoked}>Đã thu hồi</em>}</strong><small>{permission.description}</small></span>
        <code>{permission.id}</code>
      </label>)}
    </div>
  </div>;
}
