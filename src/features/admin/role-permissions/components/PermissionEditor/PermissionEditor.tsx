import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components';
import { PermissionMatrix } from '../PermissionMatrix/PermissionMatrix';
import { GROUP_LABELS, GROUP_ORDER } from '../../services/rolePermission.groups';
import type { PermissionDefinition, PermissionGroup } from '../../services/rolePermission.types';
import styles from './PermissionEditor.module.css';

// Mặc định chỉ mở nhóm đầu tiên để đỡ phải cuộn
const DEFAULT_OPEN = new Set<PermissionGroup>([GROUP_ORDER[0]]);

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
  const [group, setGroup] = useState<PermissionGroup | 'all'>('all');
  const [onlyGranted, setOnlyGranted] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<PermissionGroup>>(DEFAULT_OPEN);

  const query = search.trim().toLocaleLowerCase('vi');
  const visiblePermissions = useMemo(() => permissions.filter((permission) =>
    (group === 'all' || permission.group === group)
    && (!onlyGranted || selected.includes(permission.id))
    && (!query || `${permission.name} ${permission.description} ${permission.id}`.toLocaleLowerCase('vi').includes(query)),
  ), [permissions, selected, group, onlyGranted, query]);

  // Đang tìm kiếm hoặc lọc nhóm → mở hết để kết quả không bị che (nhóm rỗng vốn không hiển thị)
  useEffect(() => {
    if (query || group !== 'all') setOpenGroups(new Set(GROUP_ORDER));
  }, [query, group]);

  const visibleGroups = GROUP_ORDER.filter((item) => visiblePermissions.some((permission) => permission.group === item));
  const allOpen = visibleGroups.every((item) => openGroups.has(item));

  const toggleGroup = (target: PermissionGroup) => {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(target)) next.delete(target); else next.add(target);
      return next;
    });
  };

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
      <label><span>Nhóm chức năng</span><select value={group} onChange={(event) => setGroup(event.target.value as PermissionGroup | 'all')}><option value="all">Tất cả nhóm</option>{GROUP_ORDER.map((item) => <option key={item} value={item}>{GROUP_LABELS[item]}</option>)}</select></label>
      <label className={styles.onlyGranted}><input type="checkbox" checked={onlyGranted} onChange={(event) => setOnlyGranted(event.target.checked)} /> Chỉ quyền đã cấp</label>
      <Button variant="secondary" size="sm" onClick={() => setOpenGroups(allOpen ? new Set() : new Set(GROUP_ORDER))}>
        {allOpen ? '▴ Thu gọn tất cả' : '▾ Mở rộng tất cả'}
      </Button>
    </div>

    {note && <div className={styles.note}>{note}</div>}
    <PermissionMatrix permissions={visiblePermissions} selected={selected} revoked={revoked} readOnly={readOnly || saving}
      onToggle={onToggle} openGroups={openGroups} onToggleGroup={toggleGroup} />

    <div className={styles.footer}><span>{footerText}</span>
      <div>{extraAction}<Button variant="secondary" onClick={onDiscard} disabled={!dirty || saving}>Hoàn tác</Button>
        <Button onClick={onSave} disabled={!dirty || saving || readOnly}>{saving ? 'Đang lưu…' : 'Lưu bộ quyền'}</Button></div>
    </div>
  </section>;
}
