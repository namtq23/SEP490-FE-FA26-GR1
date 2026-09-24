import { useState, type ChangeEvent } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Badge } from '@/components';
import { useAuth } from '@/app/authContext';
import { UserMenu } from '@/features/auth';
import { USE_MOCK } from '@/services/config';
import type { Role } from '@/types/common';
import styles from './AppLayout.module.css';

interface NavItemDef {
  to: string;
  icon: string;
  label: string;
  roles: Role[];
  roleTag: 'STAFF' | 'MANAGER' | 'HEAD' | 'SELLER' | 'ADMIN' | 'CHUNG';
  end?: boolean;
}

interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

const NAV_SECTIONS: NavSectionDef[] = [
  {
    title: 'TỔNG QUAN',
    items: [
      {
        to: '/',
        icon: '📊',
        label: 'Bảng điều khiển Staff',
        roles: ['staff', 'manager'],
        roleTag: 'STAFF',
        end: true,
      },
      {
        to: '/overview',
        icon: '📈',
        label: 'Báo cáo Tổng thể Bộ phận',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/shared-rules',
        icon: '⚖️',
        label: 'Duyệt quy tắc dùng chung',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
    ],
  },
  {
    title: 'TRƯỞNG BỘ PHẬN (TỔNG QUẢN)',
    items: [
      {
        to: '/department/dashboard',
        icon: '📈',
        label: 'Dashboard Quản lý',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/reports',
        icon: '📑',
        label: 'Báo cáo & Phân tích',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/shared-rules',
        icon: '⚖️',
        label: 'Duyệt quy tắc dùng chung',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/price-repository',
        icon: '📚',
        label: 'Kho dữ liệu giá (Read-only)',
        roles: ['department_head', 'manager'],
        roleTag: 'HEAD',
      },
    ],
  },
  {
    title: 'TRƯỞNG BỘ PHẬN (DEPARTMENT HEAD)',
    items: [
      {
        to: '/department/dashboard',
        icon: '📈',
        label: 'Dashboard Quản lý',
        roles: ['department_head'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/reports',
        icon: '📑',
        label: 'Báo cáo & Phân tích',
        roles: ['department_head'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/shared-rules',
        icon: '⚖️',
        label: 'Duyệt quy tắc dùng chung',
        roles: ['department_head'],
        roleTag: 'HEAD',
      },
      {
        to: '/department/shared-rules',
        icon: '⚖️',
        label: 'Duyệt quy tắc dùng chung',
        roles: ['department_head', 'admin'],
        roleTag: 'HEAD',
      },
    ],
  },
  {
    title: 'PHÂN HỆ LƯU TRÚ (STAFF)',
    items: [
      {
        to: '/price-sheets',
        icon: '📝',
        label: 'Nhập Bảng giá Đa chiều',
        roles: ['staff', 'manager'],
        roleTag: 'STAFF',
      },
      {
        to: '/surveys/history',
        icon: '📝',
        label: 'Lịch sử khảo sát KS',
        roles: ['staff', 'manager', 'admin'],
        roleTag: 'STAFF',
      },
      {
        to: '/hotels',
        icon: '🏨',
        label: 'Danh sách Khách sạn',
        roles: ['staff', 'manager', 'department_head', 'seller'],
        roleTag: 'CHUNG',
      },
    ],
  },
  {
    title: 'QUẢN LÝ & KIỂM DUYỆT (MANAGER)',
    items: [
      {
        to: '/manager/dashboard',
        icon: '📊',
        label: 'Bảng điều khiển Manager',
        roles: ['manager', 'department_head'],
        roleTag: 'MANAGER',
      },
      {
        to: '/partners',
        icon: '🤝',
        label: 'Quản lý Đối tác Dịch vụ',
        roles: ['manager', 'department_head', 'staff'],
        roleTag: 'MANAGER',
      },
      {
        to: '/approval',
        icon: '✅',
        label: 'Duyệt bảng giá phòng',
        roles: ['manager', 'department_head'],
        roleTag: 'MANAGER',
      },
      {
        to: '/rules',
        icon: '⚖️',
        label: 'Quy tắc & Ngoại lệ giá',
        roles: ['manager', 'department_head'],
        roleTag: 'MANAGER',
      },
    ],
  },
  {
    title: 'BÁO GIÁ & KINH DOANH (SELLER)',
    items: [
      {
        to: '/seller/dashboard',
        icon: '📊',
        label: 'Bảng điều khiển Seller',
        roles: ['seller', 'manager'],
        roleTag: 'SELLER',
      },
      {
        to: '/seller/price-lookup',
        icon: '🔎',
        label: 'Tra cứu giá phòng',
        roles: ['seller', 'manager'],
        roleTag: 'SELLER',
      },
      {
        to: '/quotes',
        icon: '💼',
        label: 'Tạo báo giá Tour',
        roles: ['seller', 'manager'],
        roleTag: 'SELLER',
      },
    ],
  },
  {
    title: 'DANH MỤC NỀN & QUẢN TRỊ',
    items: [
      {
        to: '/admin/segments',
        icon: '🌍',
        label: 'Phân khúc Quốc tịch',
        roles: ['admin', 'manager', 'department_head'],
        roleTag: 'ADMIN',
      },
      {
        to: '/admin/audit-logs',
        icon: '📜',
        label: 'Nhật ký kiểm toán',
        roles: ['admin', 'department_head', 'manager'],
        roleTag: 'ADMIN',
      },
      {
        to: '/catalog/seasons',
        icon: '🗓',
        label: 'Quản lý Mùa du lịch',
        roles: ['admin', 'manager', 'department_head', 'staff'],
        roleTag: 'ADMIN',
      },
      {
        to: '/admin/star-ratings',
        icon: '⭐',
        label: 'Quản lý Hạng sao',
        roles: ['admin'],
        roleTag: 'ADMIN',
      },
      {
        to: '/admin/roles',
        icon: '🔐',
        label: 'Vai trò & Phân quyền',
        roles: ['admin'],
        roleTag: 'ADMIN',
      },
      {
        to: '/admin/users',
        icon: '👥',
        label: 'Người dùng',
        roles: ['admin'],
        roleTag: 'ADMIN',
      },
    ],
  },
];

const AVATAR_MAP: Record<Role, { text: string; cssClass: string; badgeVariant: 'info' | 'primary' | 'warning' | 'default' | 'success'; title: string }> = {
  staff: { text: 'NA', cssClass: styles.avatarStaff, badgeVariant: 'info', title: 'Staff Lưu trú' },
  manager: { text: 'TB', cssClass: styles.avatarManager, badgeVariant: 'primary', title: 'Manager Lưu trú' },
  department_head: { text: 'HL', cssClass: styles.avatarHead, badgeVariant: 'warning', title: 'Trưởng bộ phận' },
  seller: { text: 'MT', cssClass: styles.avatarSeller, badgeVariant: 'success', title: 'Seller Thị trường' },
  admin: { text: 'AD', cssClass: styles.avatarAdmin, badgeVariant: 'default', title: 'Quản trị viên' },
};

export function AppLayout() {
  const { user, switchRole } = useAuth();
  const [showAllMenus, setShowAllMenus] = useState(false);

  const handleRoleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const selectedRole = e.target.value as Role;
    void switchRole(selectedRole);
  };

  const avatarInfo = AVATAR_MAP[user.role] ?? AVATAR_MAP.staff;

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        {/* Brand logo */}
        <div className={styles.brand}>
          <div className={styles.logoIcon}>✈</div>
          <div>
            <h1 className={styles.brandName}>BBK Travel</h1>
            <span className={styles.brandSubtitle}>Hệ thống Báo giá Tour</span>
          </div>
        </div>

        {/* Thông tin tài khoản người dùng đăng nhập */}
        <div className={styles.userCard}>
          <div className={`${styles.avatar} ${avatarInfo.cssClass}`}>
            {avatarInfo.text}
          </div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user.name}</span>
            <div className={styles.roleTag}>
              <Badge variant={avatarInfo.badgeVariant}>
                {avatarInfo.title}
              </Badge>
            </div>
            <span className={styles.userDept}>{user.department}</span>
          </div>
        </div>

        {/* Hộp chuyển đổi vai trò (Role Switcher) phục vụ test & demo */}
        <div className={styles.roleSwitcherBox}>
          <div className={styles.roleSwitcherLabel}>Đóng vai để kiểm thử:</div>
          <select
            className={styles.roleSelect}
            value={user.role}
            onChange={handleRoleChange}
            title="Chọn vai trò người dùng để trải nghiệm luồng nghiệp vụ tương ứng"
          >
            <option value="staff">Staff: Nguyễn Văn A (Nhập giá phòng)</option>
            <option value="manager">Manager: Trần Thị Bích (Duyệt giá & Rules)</option>
            <option value="department_head">Tổng quản: Lê Hoàng Long (Báo cáo)</option>
            <option value="seller">Seller: Phạm Minh Tuấn (Báo giá Tour)</option>
            <option value="admin">Admin: Quản trị viên (Hệ thống)</option>
          </select>

          <label className={styles.navModeToggle}>
            <span>Hiện tất cả menu</span>
            <input
              type="checkbox"
              className={styles.toggleCheckbox}
              checked={showAllMenus}
              onChange={(e) => setShowAllMenus(e.target.checked)}
            />
          </label>
        </div>

        {/* Danh sách menu điều hướng theo phân quyền */}
        <nav className={styles.nav}>
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter(
              (item) => showAllMenus || item.roles.includes(user.role)
            );

            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title}>
                <div className={styles.navSection}>{section.title}</div>
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
                    }
                  >
                    <div className={styles.navItemContent}>
                      <span className={styles.navIcon}>{item.icon}</span>
                      <span className={styles.navLabel}>{item.label}</span>
                    </div>
                    {showAllMenus && item.roleTag !== 'CHUNG' && (
                      <span
                        className={`${styles.rolePill} ${
                          item.roleTag === 'STAFF'
                            ? styles.pillStaff
                            : item.roleTag === 'MANAGER'
                            ? styles.pillManager
                            : item.roleTag === 'HEAD'
                            ? styles.pillHead
                            : item.roleTag === 'SELLER'
                            ? styles.pillSeller
                            : styles.pillAdmin
                        }`}
                      >
                        {item.roleTag}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        {/* Footer chế độ mock */}
        <div className={styles.sidebarFooter}>
          <div className={styles.statusIndicator}>
            <span className={styles.statusDot} />
            <span>Chế độ: <strong>{USE_MOCK ? 'Mock Data (UI-First)' : 'API Backend'}</strong></span>
          </div>
        </div>
      </aside>

      {/* Main content wrapper */}
      <div className={styles.mainWrapper}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.breadcrumb}>BBK Travel / Hệ thống định giá tour</span>
            <span className={styles.activeRoleNotice}>
              Đang thao tác với quyền: <strong>{avatarInfo.title}</strong> ({user.name})
            </span>
          </div>
          <div className={styles.headerRight}>
            <span className={styles.tag}>Đồ án SEP490 — FA26</span>
            <UserMenu />
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
