import { useMemo, useState } from 'react';
import type { Id, Role } from '@/types/common';
import type { User } from '@/features/admin/services/user.service';
import type { RolePolicy } from '../../services/rolePermission.types';
import styles from './UserList.module.css';

interface Props {
  users: User[];
  roles: RolePolicy[];
  selectedUserId: Id | null;
  restrictedUserIds: Id[];
  dirtyUserIds: Id[];
  onSelect: (id: Id) => void;
}

export function UserList({ users, roles, selectedUserId, restrictedUserIds, dirtyUserIds, onSelect }: Props) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<Role | 'all'>('all');
  const roleName = (value: Role) => roles.find((item) => item.role === value)?.name ?? value;

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return users.filter((user) => (role === 'all' || user.role === role)
      && (!query || `${user.name} ${user.email}`.toLocaleLowerCase('vi').includes(query)));
  }, [users, role, search]);

  return <section className={styles.panel} aria-label="Danh sách người dùng">
    <div className={styles.heading}><h2>Người dùng</h2><span>{visibleUsers.length}/{users.length}</span></div>
    <div className={styles.filters}>
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên hoặc email…" aria-label="Tìm người dùng" />
      <select value={role} onChange={(event) => setRole(event.target.value as Role | 'all')} aria-label="Lọc theo vai trò">
        <option value="all">Tất cả vai trò</option>
        {roles.map((item) => <option key={item.role} value={item.role}>{item.name}</option>)}
      </select>
    </div>
    <div className={styles.list}>
      {visibleUsers.length === 0 && <p className={styles.empty}>Không tìm thấy người dùng.</p>}
      {visibleUsers.map((user) => <button
        key={user.id}
        type="button"
        className={`${styles.user} ${selectedUserId === user.id ? styles.selected : ''}`}
        onClick={() => onSelect(user.id)}
        aria-current={selectedUserId === user.id ? 'true' : undefined}
      >
        <span className={styles.copy}><strong>{user.name}</strong><small>{roleName(user.role)} · {user.email}</small></span>
        {restrictedUserIds.includes(user.id) && <span className={styles.restricted}>Giới hạn</span>}
        {dirtyUserIds.includes(user.id) && <span className={styles.dirty} title="Có thay đổi chưa lưu" aria-label="Có thay đổi chưa lưu" />}
      </button>)}
    </div>
  </section>;
}
