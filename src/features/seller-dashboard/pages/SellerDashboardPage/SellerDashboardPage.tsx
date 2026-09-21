import { useNavigate } from 'react-router-dom';
import { Button } from '@/components';
import { USE_MOCK } from '@/services/config';
import { SellerQuoteList } from '../../components/SellerQuoteList/SellerQuoteList';
import { useSellerDashboard } from '../../hooks/useSellerDashboard';
import styles from './SellerDashboardPage.module.css';

export function SellerDashboardPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useSellerDashboard();
  const cards = [
    { label: 'Tổng báo giá', value: data?.total ?? 0, hint: 'Tất cả chương trình đã tạo', icon: '📋' },
    { label: 'Bản nháp', value: data?.draft ?? 0, hint: 'Cần hoàn thành trước khi gửi', icon: '📝' },
    { label: 'Đã ghi nhận gửi', value: data?.sent ?? 0, hint: 'Chờ đối tác phản hồi', icon: '📨' },
    { label: 'Đã xác nhận', value: data?.confirmed ?? 0, hint: 'Phương án được đối tác chốt', icon: '✅' },
  ];
  return <main className={styles.page}>
    <header className={styles.header}><div><p className={styles.eyebrow}>SELLER / DASHBOARD</p><h1>Bảng điều khiển Seller</h1><p>Theo dõi báo giá, các mức giá cần xác nhận và đoàn sắp khởi hành.</p></div><div className={styles.actions}><Button variant="secondary" onClick={() => void reload()} disabled={loading}>↻ Làm mới</Button><Button onClick={() => navigate('/quotes/new')}>+ Tạo báo giá</Button></div></header>
    {USE_MOCK && <div className={styles.notice}>Số liệu minh họa lấy từ các báo giá trong chế độ mock. Trạng thái “đã gửi” chỉ là ghi nhận trong hệ thống, chưa gửi email cho đối tác.</div>}
    {error && <div className={styles.error} role="alert">{error}</div>}
    {loading ? <div className={styles.loading}>Đang tải bảng điều khiển…</div> : data && <>
      <section className={styles.stats} aria-label="Tổng quan báo giá">{cards.map((card) => <div key={card.label} className={styles.stat}><span className={styles.icon}>{card.icon}</span><span>{card.label}</span><strong>{card.value}</strong><small>{card.hint}</small></div>)}</section>
      <div className={styles.columns}><div className={styles.main}>
        <SellerQuoteList title="Báo giá cần kiểm tra" description="Giá ước tính, chờ phản hồi hoặc ngoài thời hạn đã nhập." items={data.needReview} mode="review" />
        <SellerQuoteList title="Báo giá cập nhật gần đây" description="Tiếp tục chỉnh sửa và theo dõi phản hồi." items={data.recent} mode="recent" />
      </div><aside className={styles.side}>
        <section className={styles.progress}><h2>Tiến độ báo giá</h2><p>Phân bổ theo trạng thái hiện tại</p>{[
          { label: 'Bản nháp', count: data.draft, css: styles.draft },
          { label: 'Đã ghi nhận gửi', count: data.sent, css: styles.sent },
          { label: 'Đã xác nhận', count: data.confirmed, css: styles.confirmed },
        ].map((row) => <div key={row.label} className={styles.progressRow}><div><span>{row.label}</span><strong>{row.count}</strong></div><div className={styles.track}><i className={row.css} style={{ width: `${data.total ? row.count / data.total * 100 : 0}%` }} /></div></div>)}</section>
        <SellerQuoteList title="Đoàn sắp khởi hành" description="Theo ngày đi đã nhập trong báo giá." items={data.upcoming} mode="upcoming" />
      </aside></div>
    </>}
  </main>;
}
