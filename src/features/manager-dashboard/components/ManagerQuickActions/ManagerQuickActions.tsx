import { useNavigate } from 'react-router-dom';
import styles from './ManagerQuickActions.module.css';

interface QuickActionItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  iconClass: string;
  path: string;
}

const ACTIONS: QuickActionItem[] = [
  {
    id: 'approval',
    title: 'Duyệt bảng giá phòng',
    description: 'Đối chiếu song song ma trận giá và hợp đồng PDF gốc',
    icon: '✅',
    iconClass: styles.iconApprove,
    path: '/approval',
  },
  {
    id: 'rules',
    title: 'Quy tắc & Ngoại lệ giá',
    description: 'Cấu hình markup, phụ thu mùa & phê duyệt ngoại lệ',
    icon: '⚖️',
    iconClass: styles.iconRules,
    path: '/rules',
  },
  {
    id: 'partners',
    title: 'Quản lý Đối tác Dịch vụ',
    description: 'Quản lý nhà hàng, xe, vé cảnh điểm & đơn giá Net',
    icon: '🤝',
    iconClass: styles.iconPartners,
    path: '/partners',
  },
  {
    id: 'hotels',
    title: 'Danh mục Khách sạn',
    description: 'Kiểm tra thông tin 50+ khách sạn & hạng phòng liên kết',
    icon: '🏨',
    iconClass: styles.iconHotels,
    path: '/hotels',
  },
];

export function ManagerQuickActions() {
  const navigate = useNavigate();

  return (
    <div className={styles.grid}>
      {ACTIONS.map((action) => (
        <div
          key={action.id}
          className={styles.actionCard}
          onClick={() => navigate(action.path)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate(action.path);
            }
          }}
          role="button"
          tabIndex={0}
        >
          <div className={`${styles.iconWrap} ${action.iconClass}`}>{action.icon}</div>
          <div className={styles.content}>
            <span className={styles.actionTitle}>{action.title}</span>
            <span className={styles.actionDesc}>{action.description}</span>
          </div>
          <span className={styles.actionArrow} aria-hidden="true">→</span>
        </div>
      ))}
    </div>
  );
}
