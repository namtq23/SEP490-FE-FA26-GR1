import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components';
import { PermissionMatrix } from '../PermissionMatrix/PermissionMatrix';
import { GROUP_ORDER } from '../../services/rolePermission.groups';
import type { PermissionDefinition, PermissionGroup } from '../../services/rolePermission.types';
import styles from './PermissionEditor.module.css';

interface Props {
  title: string;
  description?: ReactNode;
  meta: string;
  lockedLabel?: string;
  note?: string;
  permissions: PermissionDefinition[];
  selected: string[];
  revoked?: string[];
  readOnly: boolean;
  dirty: boolean;
  saving: boolean;
  footerText: string;
  extraAction?: ReactNode;
  onToggle: (id: string) => void;
  onDiscard: () => void;
  onSave: () => void;
}

export function PermissionEditor({
  title, description, meta, lockedLabel, note, permissions, selected, revoked, readOnly,
  dirty, saving, footerText, extraAction, onToggle, onDiscard, onSave,
}: Props) {
  const [search, setSearch] = useState('');
  const [onlyGranted, setOnlyGranted] = useState(false);
  const [activeGroup, setActiveGroup] = useState<PermissionGroup>(GROUP_ORDER[0]);

  const query = search.trim().toLocaleLowerCase('vi');
  const visiblePermissions = useMemo(() => permissions.filter((permission) =>
    (!onlyGranted || selected.includes(permission.id))
    && (!query || `${permission.name} ${permission.description} ${permission.id}`.toLocaleLowerCase('vi').includes(query)),
  ), [permissions, selected, onlyGranted, query]);

  return <section className={styles.editor} aria-label={`Bộ quyền ${title}`}>
    <div className={styles.header}>
      <div>
        <div className={styles.titleRow}><h2>{title}</h2>{lockedLabel && <span className={styles.locked}>🔒 {lockedLabel}</span>}</div>
        {description && <p>{description}</p>}
        <span className={styles.meta}>{meta}</span>
      </div>
      {dirty && <span className={styles.unsaved}>● Chưa lưu</span>}
    </div>

    <div className={styles.toolbar}>
      <label className={styles.search}><span>Tìm quyền</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tên quyền hoặc mã quyền…" /></label>
      <label className={styles.onlyGranted}><input type="checkbox" checked={onlyGranted} onChange={(event) => setOnlyGranted(event.target.checked)} /> Chỉ quyền đã cấp</label>
    </div>

    {note && <div className={styles.note}>{note}</div>}
    <PermissionMatrix allPermissions={permissions} permissions={visiblePermissions} selected={selected} revoked={revoked}
      readOnly={readOnly || saving} onToggle={onToggle} activeGroup={activeGroup} onGroupChange={setActiveGroup} />

    <div className={styles.footer}><span>{footerText}</span>
      <div>{extraAction}<Button variant="secondary" onClick={onDiscard} disabled={!dirty || saving}>Hoàn tác</Button>
        <Button onClick={onSave} disabled={!dirty || saving || readOnly}>{saving ? 'Đang lưu…' : 'Lưu bộ quyền'}</Button></div>
    </div>
  </section>;
}
