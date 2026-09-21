import type { Role } from '@/types/common';
import type { RolePolicy } from '../../services/rolePermission.types';
import styles from './RoleList.module.css';

const ROLE_ICONS: Record<Role, string> = {
  admin: '🛡️', department_head: '📈', manager: '✅', staff: '🏨', seller: '💼',
};

interface Props {
  roles: RolePolicy[];
  selectedRole: Role;
  dirtyRoles: Role[];
  onSelect: (role: Role) => void;
}

export function RoleList({ roles, selectedRole, dirtyRoles, onSelect }: Props) {
  return <section className={styles.panel} aria-label="Danh sách vai trò">
    <div className={styles.heading}><h2>Vai trò hệ thống</h2><span>{roles.length} vai trò</span></div>
    <div className={styles.list}>{roles.map((role) => <button
      key={role.role}
      type="button"
      className={`${styles.role} ${selectedRole === role.role ? styles.selected : ''}`}
      onClick={() => onSelect(role.role)}
      aria-current={selectedRole === role.role ? 'true' : undefined}
    >
      <span className={styles.icon} aria-hidden="true">{ROLE_ICONS[role.role]}</span>
      <span className={styles.copy}><strong>{role.name}</strong><small>{role.assignedUsers} tài khoản · {role.permissions.length} quyền</small></span>
      {dirtyRoles.includes(role.role) && <span className={styles.dirty} title="Có thay đổi chưa lưu" aria-label="Có thay đổi chưa lưu" />}
    </button>)}</div>
  </section>;
}
