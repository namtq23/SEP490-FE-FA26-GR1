import { useNavigate } from 'react-router-dom';
import { Badge, Button } from '@/components';
import { useQuotations } from '../../hooks/useQuotations';
import { quoteTotals, rateWarnings } from '../../services/pricing';
import type { QuoteStatus } from '../../services/quotation.types';
import styles from './QuotationListPage.module.css';

const STATUS: Record<QuoteStatus, { label: string; variant: 'default' | 'info' | 'success' }> = {
  draft: { label: 'Bản nháp', variant: 'default' },
  sent: { label: 'Đã ghi nhận gửi', variant: 'info' },
  confirmed: { label: 'Đối tác xác nhận', variant: 'success' },
};

export function QuotationListPage() {
  const navigate = useNavigate();
  const { data, loading, error, query, setSearch, setStatus, setPage, reload } = useQuotations();
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / (query.pageSize ?? 10)));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>SELLER / QUOTATION MANAGEMENT</p><h1>Quản lý báo giá tour</h1><p>Theo dõi bản nháp, phương án khách sạn và giá bán gửi đối tác.</p></div>
        <Button type="button" onClick={() => navigate('/quotes/new')}>+ Tạo báo giá</Button>
      </header>
      <div className={styles.notice}>Dữ liệu đang ở chế độ mock. Thao tác “đã gửi” chỉ ghi nhận trạng thái trong giao diện, không gửi email cho đối tác.</div>
      <section className={styles.filters} aria-label="Lọc báo giá">
        <label>Tìm kiếm<input value={query.search ?? ''} onChange={(event) => setSearch(event.target.value)} placeholder="Mã báo giá, tên đoàn hoặc đối tác" /></label>
        <label>Trạng thái<select value={query.status ?? 'all'} onChange={(event) => setStatus(event.target.value as QuoteStatus | 'all')}><option value="all">Tất cả</option><option value="draft">Bản nháp</option><option value="sent">Đã ghi nhận gửi</option><option value="confirmed">Đã xác nhận</option></select></label>
        <Button type="button" variant="secondary" onClick={reload} disabled={loading}>Làm mới</Button>
      </section>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Mã / Chương trình</th><th>Đối tác</th><th>Khởi hành</th><th>Đoàn</th><th>Giá bán</th><th>Giá nguồn</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={8} className={styles.empty}>Đang tải báo giá...</td></tr>}
            {!loading && data?.items.length === 0 && <tr><td colSpan={8} className={styles.empty}>Chưa có báo giá phù hợp. Hãy tạo báo giá mới.</td></tr>}
            {!loading && data?.items.map((quote) => {
              const warnings = rateWarnings(quote);
              return <tr key={quote.id}>
                <td><strong className={styles.code}>{quote.code}</strong><span className={styles.secondary}>{quote.tourName}</span></td>
                <td>{quote.partnerName}<span className={styles.secondary}>{quote.market}</span></td>
                <td>{quote.departureDate ? new Date(`${quote.departureDate}T00:00:00`).toLocaleDateString('vi-VN') : 'Chưa nhập'}</td>
                <td>{quote.pax} khách</td>
                <td><strong>${quote.sellingUsdPerPax.toLocaleString('vi-VN')}</strong><span className={styles.secondary}>/ khách · Tổng ${quoteTotals(quote).revenueUsd.toLocaleString('vi-VN')}</span></td>
                <td>{warnings.length ? <Badge variant="warning">Cần kiểm tra ({warnings.length})</Badge> : <Badge variant="success">Đã nhập hiệu lực</Badge>}</td>
                <td><Badge variant={STATUS[quote.status].variant}>{STATUS[quote.status].label}</Badge></td>
                <td><Button type="button" size="sm" variant="secondary" onClick={() => navigate(`/quotes/${quote.id}`)}>Xem</Button></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <div className={styles.footer}><span>{data?.total ?? 0} báo giá</span><div><Button type="button" size="sm" variant="ghost" disabled={(query.page ?? 1) <= 1} onClick={() => setPage((query.page ?? 1) - 1)}>Trước</Button><span>Trang {query.page ?? 1}/{pageCount}</span><Button type="button" size="sm" variant="ghost" disabled={(query.page ?? 1) >= pageCount} onClick={() => setPage((query.page ?? 1) + 1)}>Sau</Button></div></div>
    </div>
  );
}
