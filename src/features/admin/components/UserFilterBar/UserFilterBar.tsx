import React from 'react';
import type { UserQuery, UserStatus } from '../../services/user.types';
import type { Role } from '@/types/common';
import { Button } from '@/components';
import styles from './UserFilterBar.module.css';

interface UserFilterBarProps {
  query: UserQuery;
  onQueryChange: (updates: Partial<UserQuery>) => void;
  onReset: () => void;
  onAddUser: () => void;
}

const DEPARTMENTS = [
  'Phòng Quản lý Lưu trú & Khách sạn',
  'Phòng Kinh doanh & Thị trường Inbound',
  'Phòng Kinh doanh & Thị trường Nội địa',
  'Ban Giám đốc & Tổng quản',
  'Phòng Công nghệ & Quản trị Hệ thống',
];

export const UserFilterBar: React.FC<UserFilterBarProps> = ({
  query,
  onQueryChange,
  onReset,
  onAddUser,
}) => {
  const isFiltered =
    Boolean(query.search) ||
    query.role !== 'all' ||
    query.status !== 'all' ||
    query.department !== 'all';

  return (
    <div className={styles.filterBar}>
      <div className={styles.topRow}>
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo tên, email, số điện thoại, mã nhân viên..."
            value={query.search || ''}
            onChange={(e) => onQueryChange({ search: e.target.value })}
          />
        </div>

        <div className={styles.actions}>
          <Button variant="primary" onClick={onAddUser}>
            + Thêm người dùng
          </Button>
        </div>
      </div>

      <div className={styles.filterRow}>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Vai trò:</span>
          <select
            className={styles.filterSelect}
            value={query.role || 'all'}
            onChange={(e) => onQueryChange({ role: e.target.value as Role | 'all' })}
          >
            <option value="all">Tất cả vai trò</option>
            <option value="staff">Staff Lưu trú</option>
            <option value="manager">Manager Lưu trú</option>
            <option value="department_head">Trưởng bộ phận (Tổng quản)</option>
            <option value="seller">Seller Thị trường</option>
            <option value="admin">Quản trị viên (Admin)</option>
          </select>
        </div>

        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Trạng thái:</span>
          <select
            className={styles.filterSelect}
            value={query.status || 'all'}
            onChange={(e) => onQueryChange({ status: e.target.value as UserStatus | 'all' })}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>

        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Phòng ban:</span>
          <select
            className={styles.filterSelect}
            value={query.department || 'all'}
            onChange={(e) => onQueryChange({ department: e.target.value })}
          >
            <option value="all">Tất cả phòng ban</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        {isFiltered && (
          <button type="button" className={styles.resetBtn} onClick={onReset}>
            Đặt lại bộ lọc
          </button>
        )}
      </div>
    </div>
  );
};
