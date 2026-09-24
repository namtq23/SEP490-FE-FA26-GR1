import { Link } from 'react-router-dom';
import type { SellerQuoteSummary } from '../../services/sellerDashboard.types';
import styles from './SellerQuoteList.module.css';

const statusName = { draft: 'Bản nháp', sent: 'Đã ghi nhận gửi', confirmed: 'Đã xác nhận' };
interface Props { title: string; description: string; items: SellerQuoteSummary[]; mode: 'review' | 'recent' | 'upcoming'; }

export function SellerQuoteList({ title, description, items, mode }: Props) {
  return <section className={styles.card}>
    <div className={styles.heading}><div><h2>{title}</h2><p>{description}</p></div><Link to="/quotes">Xem tất cả →</Link></div>
    {items.length === 0 ? <p className={styles.empty}>{mode === 'review' ? 'Chưa có báo giá cần kiểm tra giá.' : mode === 'upcoming' ? 'Chưa có đoàn sắp khởi hành.' : 'Chưa có báo giá nào.'}</p> : <div className={styles.list}>{items.map((item) =>
      <Link key={item.id} to={`/quotes/${item.id}`} className={styles.row}>
        <div><strong>{item.code} · {item.tourName}</strong><span>{item.partnerName} · {item.pax} khách</span>{mode === 'review' && <small>{item.warnings[0]}</small>}</div>
        <div className={styles.meta}><b>{mode === 'upcoming' ? new Date(`${item.departureDate}T00:00:00`).toLocaleDateString('vi-VN') : statusName[item.status]}</b><span>{mode === 'recent' ? `$${item.valueUsd.toLocaleString('vi-VN')} tổng giá bán` : mode === 'review' ? `${item.warnings.length} lưu ý` : 'Ngày khởi hành'}</span></div>
      </Link>
    )}</div>}
  </section>;
}
