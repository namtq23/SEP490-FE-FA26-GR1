import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components';
import { USE_MOCK } from '@/services/config';
import { RateTable } from '../../components/RateTable/RateTable';
import { usePriceLookup } from '../../hooks/usePriceLookup';
import { isRateValid } from '../../services/rateValidity';
import styles from './PriceLookupPage.module.css';

export function PriceLookupPage() {
  const navigate = useNavigate();
  const { rates, loading, error, reload } = usePriceLookup();
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('all');
  const [star, setStar] = useState('all');
  const [segment, setSegment] = useState('all');
  const [stayDate, setStayDate] = useState('');
  const [onlyValid, setOnlyValid] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const areas = useMemo(() => [...new Set(rates.map((rate) => rate.area))].sort(), [rates]);
  const segments = useMemo(() => [...new Set(rates.map((rate) => rate.segment))].sort(), [rates]);
  const visible = useMemo(() => rates.filter((rate) => {
    const text = `${rate.hotelName} ${rate.roomType} ${rate.sheetCode}`.toLocaleLowerCase('vi');
    return text.includes(search.trim().toLocaleLowerCase('vi'))
      && (area === 'all' || rate.area === area)
      && (star === 'all' || rate.star === Number(star))
      && (segment === 'all' || rate.segment === segment)
      && (!onlyValid || isRateValid(rate, stayDate));
  }).sort((a, b) => a.netVnd - b.netVnd), [rates, search, area, star, segment, stayDate, onlyValid]);
  const comparisons = selected.map((id) => rates.find((rate) => rate.id === id)).filter((rate) => rate !== undefined);
  const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 3 ? [...current, id] : current);

  return <main className={styles.page}>
    <header className={styles.header}><div><p className={styles.eyebrow}>SELLER / PRICE LOOKUP</p><h1>Tra cứu giá phòng</h1><p>Đối chiếu giá NET đã duyệt theo mùa, phân khúc và thời gian lưu trú.</p></div><Button onClick={() => navigate('/quotes/new')}>+ Tạo báo giá</Button></header>
    {USE_MOCK && <div className={styles.notice}>Dữ liệu giá đang ở chế độ mô phỏng. Trước khi chốt báo giá, hãy xác nhận lại giá, tình trạng phòng và điều kiện hợp đồng với bộ phận Lưu trú.</div>}
    <section className={styles.filters} aria-label="Bộ lọc giá">
      <label className={styles.search}>Khách sạn hoặc hạng phòng<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm khách sạn, phòng, mã bảng giá…" /></label>
      <label>Khu vực<select value={area} onChange={(event) => setArea(event.target.value)}><option value="all">Tất cả</option>{areas.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Hạng sao<select value={star} onChange={(event) => setStar(event.target.value)}><option value="all">Tất cả</option><option value="3">3 sao</option><option value="4">4 sao</option><option value="5">5 sao</option></select></label>
      <label>Phân khúc<select value={segment} onChange={(event) => setSegment(event.target.value)}><option value="all">Tất cả</option>{segments.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Ngày lưu trú<input type="date" value={stayDate} onChange={(event) => setStayDate(event.target.value)} /></label>
      <label className={styles.check}><input type="checkbox" checked={onlyValid} onChange={(event) => setOnlyValid(event.target.checked)} /> Chỉ giá đúng thời hạn</label>
      <Button variant="secondary" onClick={() => void reload()} disabled={loading}>Làm mới</Button>
    </section>
    {error && <div className={styles.error} role="alert">{error}</div>}
    <div className={styles.summary}><strong>{loading ? 'Đang tải…' : `${visible.length} mức giá`}</strong><span>{stayDate ? `Đối chiếu ngày ${new Date(`${stayDate}T00:00:00`).toLocaleDateString('vi-VN')}` : 'Chọn ngày lưu trú để kiểm tra hiệu lực chính xác.'}</span></div>
    {!loading && <RateTable rates={visible} stayDate={stayDate} selected={selected} onToggle={toggle} />}
    {comparisons.length > 0 && <section className={styles.compare}><div className={styles.compareHead}><h2>So sánh nhanh ({comparisons.length}/3)</h2><button type="button" onClick={() => setSelected([])}>Xóa lựa chọn</button></div><div className={styles.compareGrid}>{comparisons.map((rate) => <article key={rate.id}><strong>{rate.hotelName}</strong><span>{rate.roomType} · {rate.segment}</span><b>{rate.netVnd.toLocaleString('vi-VN')} ₫</b><small>{rate.validFrom} → {rate.validTo}</small></article>)}</div></section>}
  </main>;
}
