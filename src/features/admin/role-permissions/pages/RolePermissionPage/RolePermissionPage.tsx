import { useMemo, useState } from 'react';
import { Button } from '@/components';
import { RoleList } from '../../components/RoleList/RoleList';
import { PermissionMatrix } from '../../components/PermissionMatrix/PermissionMatrix';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { GROUP_LABELS, GROUP_ORDER } from '../../services/rolePermission.groups';
import { USE_MOCK } from '@/services/config';
import type { PermissionGroup } from '../../services/rolePermission.types';
import styles from './RolePermissionPage.module.css';

export function RolePermissionPage() {
  const {
    roles, permissions, selectedRole, selectRole, activeRole, draftPermissions,
    dirty, dirtyRoles, loading, saving, error, notice, refresh, togglePermission, discard, save,
  } = useRolePermissions();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<PermissionGroup | 'all'>('all');
  const [onlyGranted, setOnlyGranted] = useState(false);

  const visiblePermissions = useMemo(() => permissions.filter((permission) => {
    const query = search.trim().toLocaleLowerCase('vi');
    return (group === 'all' || permission.group === group)
      && (!onlyGranted || draftPermissions.includes(permission.id))
      && (!query || `${permission.name} ${permission.description} ${permission.id}`.toLocaleLowerCase('vi').includes(query));
  }), [permissions, draftPermissions, group, onlyGranted, search]);
  const assignedUsers = roles.reduce((total, role) => total + role.assignedUsers, 0);

  return <main className={styles.page}>
    <div className={styles.breadcrumb}>Quản trị hệ thống <span>/</span> Vai trò & Phân quyền</div>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ADMIN · KIỂM SOÁT TRUY CẬP</span><h1>Vai trò & Phân quyền</h1>
        <p>Xem bộ quyền của từng vai trò và thử cấu hình quyền theo từng nghiệp vụ.</p></div>
      <Button variant="secondary" onClick={() => { void refresh(); }} disabled={loading || saving}>↻ Làm mới</Button>
    </header>

    <section className={styles.stats} aria-label="Tổng quan phân quyền">
      <div><span>Vai trò hệ thống</span><strong>{roles.length}</strong><small>Vai trò cố định theo hệ thống</small></div>
      <div><span>Quyền nghiệp vụ</span><strong>{permissions.length}</strong><small>Chia theo {GROUP_ORDER.length} nhóm chức năng</small></div>
      <div><span>Tài khoản đã phân vai</span><strong>{assignedUsers}</strong><small>Theo danh sách người dùng hiện có</small></div>
    </section>

    {USE_MOCK && <div className={styles.notice} role="note"><span aria-hidden="true">ⓘ</span><p>Đây là bản mô phỏng giao diện phân quyền. Thay đổi đã lưu ở màn này chưa thay đổi quyền truy cập thực tế của tài khoản; hệ thống hiện kiểm soát quyền bằng cấu hình route.</p></div>}
    {error && <div className={styles.error} role="alert">{error}</div>}
    {notice && <div className={styles.success} role="status">{notice}</div>}

    {loading ? <div className={styles.loading}>Đang tải danh sách vai trò và quyền…</div> : <div className={styles.workspace}>
      <RoleList roles={roles} selectedRole={selectedRole} dirtyRoles={dirtyRoles} onSelect={selectRole} />
      {activeRole && <section className={styles.editor} aria-label={`Bộ quyền ${activeRole.name}`}>
        <div className={styles.roleHeader}>
          <div><div className={styles.roleTitle}><h2>{activeRole.name}</h2>{activeRole.isSystem && <span className={styles.locked}>🔒 Vai trò cố định</span>}</div>
            <p>{activeRole.description}</p><span className={styles.meta}>{activeRole.assignedUsers} tài khoản · {draftPermissions.length}/{permissions.length} quyền được chọn</span></div>
          {dirty && <span className={styles.unsaved}>● Chưa lưu</span>}
        </div>
        <div className={styles.toolbar}>
          <label className={styles.search}><span>Tìm quyền</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tên quyền hoặc mã quyền…" /></label>
          <label><span>Nhóm chức năng</span><select value={group} onChange={(event) => setGroup(event.target.value as PermissionGroup | 'all')}><option value="all">Tất cả nhóm</option>{GROUP_ORDER.map((item) => <option key={item} value={item}>{GROUP_LABELS[item]}</option>)}</select></label>
          <label className={styles.onlyGranted}><input type="checkbox" checked={onlyGranted} onChange={(event) => setOnlyGranted(event.target.checked)} /> Chỉ quyền đã cấp</label>
        </div>
        {activeRole.isSystem && <div className={styles.readOnlyNote}>Vai trò Admin giữ toàn bộ quyền để tránh khóa quyền quản trị hệ thống.</div>}
        <PermissionMatrix permissions={visiblePermissions} selected={draftPermissions} readOnly={activeRole.isSystem || saving} onToggle={togglePermission} />
        <div className={styles.footer}><span>{dirtyRoles.length > 0 ? `${dirtyRoles.length} vai trò có thay đổi chưa lưu` : 'Không có thay đổi chưa lưu'}</span>
          <div><Button variant="secondary" onClick={discard} disabled={!dirty || saving}>Hoàn tác</Button><Button onClick={() => { void save(); }} disabled={!dirty || saving || activeRole.isSystem}>{saving ? 'Đang lưu…' : 'Lưu bộ quyền'}</Button></div>
        </div>
      </section>}
    </div>}
  </main>;
}
