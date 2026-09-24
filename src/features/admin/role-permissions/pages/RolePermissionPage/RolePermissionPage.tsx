import { useState } from 'react';
import { Button } from '@/components';
import { RoleList } from '../../components/RoleList/RoleList';
import { UserList } from '../../components/UserList/UserList';
import { PermissionEditor } from '../../components/PermissionEditor/PermissionEditor';
import { ScopeSwitcher, type PermissionScope } from '../../components/ScopeSwitcher/ScopeSwitcher';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { useUserPermissions } from '../../hooks/useUserPermissions';
import { GROUP_ORDER } from '../../services/rolePermission.groups';
import { USE_MOCK } from '@/services/config';
import styles from './RolePermissionPage.module.css';

export function RolePermissionPage() {
  const roleState = useRolePermissions();
  const { roles, permissions } = roleState;
  const userState = useUserPermissions(roles, permissions);
  const [scope, setScope] = useState<PermissionScope>('role');

  const current = scope === 'role' ? roleState : userState;
  const loading = roleState.loading || (scope === 'user' && userState.loading);
  const assignedUsers = roles.reduce((total, role) => total + role.assignedUsers, 0);
  const refresh = () => { void roleState.refresh(); void userState.refresh(); };

  const { activeRole } = roleState;
  const { activeUser } = userState;
  const activeUserRole = activeUser ? roles.find((item) => item.role === activeUser.role) : undefined;

  return <main className={styles.page}>
    <div className={styles.breadcrumb}>Quản trị hệ thống <span>/</span> Vai trò & Phân quyền</div>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ADMIN · KIỂM SOÁT TRUY CẬP</span><h1>Vai trò & Phân quyền</h1>
        <p>Cấu hình bộ quyền cho cả vai trò, hoặc giới hạn bớt quyền cho từng người dùng.</p></div>
      <Button variant="secondary" onClick={refresh} disabled={loading || current.saving}>↻ Làm mới</Button>
    </header>

    <section className={styles.stats} aria-label="Tổng quan phân quyền">
      <div><span>Vai trò hệ thống</span><strong>{roles.length}</strong><small>Vai trò cố định theo hệ thống</small></div>
      <div><span>Quyền nghiệp vụ</span><strong>{permissions.length}</strong><small>Chia theo {GROUP_ORDER.length} nhóm chức năng</small></div>
      <div><span>Tài khoản đã phân vai</span><strong>{assignedUsers}</strong><small>{userState.restrictedUserIds.length} tài khoản đang bị giới hạn quyền</small></div>
    </section>

    {USE_MOCK && <div className={styles.notice} role="note"><span aria-hidden="true">ⓘ</span><p>Đây là bản mô phỏng giao diện phân quyền. Thay đổi đã lưu ở màn này chưa thay đổi quyền truy cập thực tế của tài khoản; hệ thống hiện kiểm soát quyền bằng cấu hình route.</p></div>}

    <ScopeSwitcher value={scope} onChange={setScope} />
    {current.error && <div className={styles.error} role="alert">{current.error}</div>}
    {current.notice && <div className={styles.success} role="status">{current.notice}</div>}

    {loading ? <div className={styles.loading}>Đang tải dữ liệu phân quyền…</div> : <div className={styles.workspace}>
      {scope === 'role' ? <>
        <RoleList roles={roles} selectedRole={roleState.selectedRole} dirtyRoles={roleState.dirtyRoles} onSelect={roleState.selectRole} />
        {activeRole && <PermissionEditor
          title={activeRole.name}
          description={activeRole.description}
          meta={`${activeRole.assignedUsers} tài khoản · ${roleState.draftPermissions.length}/${permissions.length} quyền được chọn`}
          lockedLabel={activeRole.isSystem ? 'Vai trò cố định' : undefined}
          note={activeRole.isSystem ? 'Vai trò Admin giữ toàn bộ quyền để tránh khóa quyền quản trị hệ thống.' : undefined}
          permissions={permissions}
          selected={roleState.draftPermissions}
          readOnly={activeRole.isSystem}
          dirty={roleState.dirty}
          saving={roleState.saving}
          footerText={roleState.dirtyRoles.length > 0 ? `${roleState.dirtyRoles.length} vai trò có thay đổi chưa lưu` : 'Không có thay đổi chưa lưu'}
          onToggle={roleState.togglePermission}
          onDiscard={roleState.discard}
          onSave={() => { void roleState.save(); }}
        />}
      </> : <>
        <UserList users={userState.users} roles={roles} selectedUserId={userState.selectedUserId}
          restrictedUserIds={userState.restrictedUserIds} dirtyUserIds={userState.dirtyUserIds} onSelect={userState.selectUser} />
        {activeUser && <PermissionEditor
          title={activeUser.name}
          description={<>Vai trò <strong>{activeUserRole?.name ?? activeUser.role}</strong> · {activeUser.email}. Chỉ có thể thu hồi bớt quyền của vai trò, không cấp thêm quyền ngoài vai trò.</>}
          meta={`${userState.effectivePermissions.length}/${userState.rolePermissions.length} quyền của vai trò đang được dùng · ${userState.revoked.length} quyền bị thu hồi`}
          lockedLabel={userState.locked ? 'Không thể giới hạn' : undefined}
          note={userState.locked ? 'Quản trị viên hệ thống luôn giữ toàn bộ quyền của vai trò Admin.' : undefined}
          permissions={permissions.filter((permission) => userState.rolePermissions.includes(permission.id))}
          selected={userState.effectivePermissions}
          revoked={userState.revoked}
          readOnly={userState.locked}
          dirty={userState.dirty}
          saving={userState.saving}
          footerText={userState.dirtyUserIds.length > 0 ? `${userState.dirtyUserIds.length} người dùng có thay đổi chưa lưu` : 'Không có thay đổi chưa lưu'}
          extraAction={<Button variant="ghost" onClick={userState.resetToRole} disabled={userState.locked || userState.saving || userState.revoked.length === 0}>Khôi phục theo vai trò</Button>}
          onToggle={userState.togglePermission}
          onDiscard={userState.discard}
          onSave={() => { void userState.save(); }}
        />}
      </>}
    </div>}
  </main>;
}
