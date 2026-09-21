import { NavLink, Outlet } from 'react-router-dom';
import { Badge } from '@/components';
import { USE_MOCK } from '@/services/config';
import styles from './AppLayout.module.css';

export function AppLayout() {
  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.logoIcon}>✈</div>
          <div>
            <h1 className={styles.brandName}>ERP Travel</h1>
            <span className={styles.brandSubtitle}>Hệ thống Báo giá Tour</span>
          </div>
        </div>

        <div className={styles.userCard}>
          <div className={styles.avatar}>TB</div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>Trần Thị Bích</span>
            <div className={styles.roleTag}>
              <Badge variant="primary">Manager Lưu trú</Badge>
            </div>
          </div>
        </div>

        <nav className={styles.nav}>
          <div className={styles.navSection}>TỔNG QUAN</div>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>📊</span>
            <span>Bảng điều khiển Nhân viên</span>
          </NavLink>

          <div className={styles.navSection}>TRƯỞNG BỘ PHẬN</div>
          <NavLink
            to="/department/dashboard"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>📈</span>
            <span>Dashboard Quản lý</span>
          </NavLink>
          <NavLink
            to="/department/reports"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>📑</span>
            <span>Báo cáo & Phân tích</span>
          </NavLink>
          <NavLink
            to="/department/shared-rules"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>⚖️</span>
            <span>Duyệt quy tắc dùng chung</span>
          </NavLink>

          <div className={styles.navSection}>MODULE LƯU TRÚ</div>
          <NavLink
            to="/hotels"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>🏨</span>
            <span>Danh sách Khách sạn</span>
          </NavLink>
          <NavLink
            to="/price-sheets"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>📝</span>
            <span>Bảng giá đa chiều</span>
          </NavLink>

          <div className={styles.navSection}>DANH MỤC NỀN</div>
          <NavLink
            to="/catalog/seasons"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>🗓</span>
            <span>Mùa / Phân khúc / Sao</span>
          </NavLink>

          <div className={styles.navSection}>QUẢN LÝ BÁO GIÁ</div>
          <NavLink
            to="/approval"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>✅</span>
            <span>Duyệt bảng giá</span>
          </NavLink>
          <NavLink
            to="/rules"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>⚖️</span>
            <span>Quy tắc & Ngoại lệ giá</span>
          </NavLink>
          <NavLink
            to="/quotes"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <span className={styles.navIcon}>💼</span>
            <span>Tạo báo giá Tour</span>
          </NavLink>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.statusIndicator}>
            <span className={styles.statusDot} />
            <span>Chế độ: <strong>{USE_MOCK ? 'Mock Data (UI-First)' : 'API Backend'}</strong></span>
          </div>
        </div>
      </aside>

      <div className={styles.mainWrapper}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.breadcrumb}>ERP Travel / Hệ thống định giá tour</span>
          </div>
          <div className={styles.headerRight}>
            <span className={styles.tag}>Đồ án SEP490 — FA26</span>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
