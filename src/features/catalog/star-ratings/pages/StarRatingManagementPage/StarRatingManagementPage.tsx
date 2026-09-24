import { useMemo, useState } from 'react';
import { Button } from '@/components';
import { useStarRatings } from '../../hooks/useStarRatings';
import { StarRatingTable } from '../../components/StarRatingTable/StarRatingTable';
import { StarRatingEditModal } from '../../components/StarRatingEditModal/StarRatingEditModal';
import { StarRatingUsageModal } from '../../components/StarRatingUsageModal/StarRatingUsageModal';
import type { StarRatingCategory } from '../../services/starRating.types';
import styles from './StarRatingManagementPage.module.css';

export function StarRatingManagementPage() {
  const { categories, loading, saving, error, refresh, clearError, update, setStatus, getLinkedHotels } = useStarRatings();
  const [search, setSearch] = useState('');
  const [star, setStar] = useState('all');
  const [status, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<StarRatingCategory | null>(null);
  const [usage, setUsage] = useState<StarRatingCategory | null>(null);

  const filtered = useMemo(() => categories.filter((item) => {
    const text = search.trim().toLocaleLowerCase('vi');
    return (!text || `${item.name} ${item.code} ${item.description}`.toLocaleLowerCase('vi').includes(text))
      && (star === 'all' || item.star === Number(star))
      && (status === 'all' || item.isActive === (status === 'active'));
  }), [categories, search, star, status]);

  const linkedCount = categories.reduce((sum, item) => sum + item.linkedHotelsCount, 0);
  const activeCount = categories.filter((item) => item.isActive).length;
  const unavailableCount = categories.length - activeCount;
  const reset = () => { setSearch(''); setStar('all'); setStatusFilter('all'); };
  const toggle = (category: StarRatingCategory) => { void setStatus(category.code, !category.isActive); };

  return <main className={styles.page}>
    <div className={styles.breadcrumb}>Danh mục nền <span>/</span> Quản lý hạng sao</div>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ADMIN · DANH MỤC KHÁCH SẠN</span><h1>Quản lý hạng sao</h1>
        <p>Quản lý tên hiển thị và trạng thái của các nhóm hạng sao đang dùng cho khách sạn.</p></div>
      <Button variant="secondary" onClick={() => { void refresh(); }}>↻ Làm mới</Button>
    </header>

    <section className={styles.summary} aria-label="Tổng quan hạng sao">
      <div className={styles.summaryCard}><span>Nhóm hạng sao</span><strong>{categories.length}</strong><small>3 sao · 4 sao · các nhóm 5 sao</small></div>
      <div className={styles.summaryCard}><span>Đang áp dụng</span><strong>{activeCount}</strong><small>{unavailableCount} nhóm tạm ngưng</small></div>
      <div className={styles.summaryCard}><span>Khách sạn liên kết</span><strong>{linkedCount}</strong><small>Gồm cả khách sạn ngừng hoạt động</small></div>
    </section>

    <div className={styles.notice}><span aria-hidden="true">ⓘ</span><p>Mã hạng sao và phân loại 5 sao là cố định theo dữ liệu khách sạn. Muốn tắt một nhóm, trước tiên cần chuyển các khách sạn đang liên kết sang nhóm khác.</p></div>
    {error && <div className={styles.error} role="alert"><span>{error}</span><button type="button" onClick={clearError} aria-label="Đóng thông báo">✕</button></div>}

    <section className={styles.panel} aria-label="Danh sách hạng sao">
      <div className={styles.panelHeader}><div><h2>Danh sách hạng sao</h2><span>{filtered.length} / {categories.length} nhóm</span></div></div>
      <div className={styles.filters}>
        <label className={styles.search}><span>Tìm kiếm</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tên, mã hoặc mô tả…" /></label>
        <label><span>Số sao</span><select value={star} onChange={(event) => setStar(event.target.value)}><option value="all">Tất cả</option><option value="3">3 sao</option><option value="4">4 sao</option><option value="5">5 sao</option></select></label>
        <label><span>Trạng thái</span><select value={status} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Tất cả</option><option value="active">Đang áp dụng</option><option value="inactive">Tạm ngưng</option></select></label>
        <Button variant="ghost" onClick={reset}>Xóa lọc</Button>
      </div>
      {loading ? <div className={styles.loading}>Đang tải danh sách hạng sao…</div> : <StarRatingTable categories={filtered} saving={saving} onEdit={(category) => { clearError(); setEditing(category); }} onViewHotels={setUsage} onToggle={toggle} />}
    </section>
    <StarRatingEditModal category={editing} saving={saving} error={error} onClose={() => setEditing(null)} onSave={update} />
    <StarRatingUsageModal category={usage} onClose={() => setUsage(null)} loadHotels={getLinkedHotels} />
  </main>;
}
