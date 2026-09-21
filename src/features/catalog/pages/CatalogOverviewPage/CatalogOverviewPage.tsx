import { Link } from 'react-router-dom';
import { useAuth } from '@/app/authContext';
import styles from './CatalogOverviewPage.module.css';

export function CatalogOverviewPage() {
  const { user } = useAuth();
  const canViewSegments = ['admin', 'manager', 'department_head'].includes(user.role);
  const canViewStars = user.role === 'admin';

  return <main className={styles.page}>
    <div className={styles.breadcrumb}>Danh mục nền</div>
    <h1>Mùa, phân khúc và hạng sao</h1>
    <p className={styles.intro}>Chọn danh mục bạn muốn xem hoặc quản lý.</p>
    <div className={styles.grid}>
      <div className={styles.card}>
        <span className={styles.icon}>🗓</span>
        <h2>Mùa du lịch</h2>
        <p>Màn quản lý mùa chưa có trong phiên bản hiện tại.</p>
        <span className={styles.pending}>Chưa khả dụng</span>
      </div>
      {canViewSegments && <Link className={styles.card} to="/admin/segments">
        <span className={styles.icon}>🌍</span>
        <h2>Phân khúc quốc tịch</h2>
        <p>Xem và quản lý các nhóm thị trường theo quốc tịch.</p>
        <span className={styles.action}>Mở danh mục →</span>
      </Link>}
      {canViewStars && <Link className={styles.card} to="/admin/star-ratings">
        <span className={styles.icon}>⭐</span>
        <h2>Hạng sao khách sạn</h2>
        <p>Quản lý các nhóm 3 sao, 4 sao và phân loại 5 sao.</p>
        <span className={styles.action}>Mở danh mục →</span>
      </Link>}
    </div>
  </main>;
}
