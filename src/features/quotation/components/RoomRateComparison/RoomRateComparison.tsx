import { useMemo, useState } from 'react';
import { Button } from '@/components';
import { usePriceLookup } from '@/features/seller-price-lookup/hooks/usePriceLookup';
import { isRateValid } from '@/features/seller-price-lookup/services/rateValidity';
import type { PriceLookupRate } from '@/features/seller-price-lookup/services/priceLookup.types';
import styles from './RoomRateComparison.module.css';

interface Props {
  stayDate: string;
  disabled?: boolean;
  onAddRates: (rates: PriceLookupRate[]) => void;
}

const money = (amount: number) => `${amount.toLocaleString('vi-VN')} ₫`;

export function RoomRateComparison({ stayDate, disabled, onAddRates }: Props) {
  const { rates, loading, error, reload } = usePriceLookup();
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('all');
  const [star, setStar] = useState('all');
  const [onlyValid, setOnlyValid] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);

  const areas = useMemo(() => [...new Set(rates.map((rate) => rate.area))].sort(), [rates]);
  const visible = useMemo(() => rates.filter((rate) => {
    const haystack = `${rate.hotelName} ${rate.roomType} ${rate.area} ${rate.segment} ${rate.sheetCode}`.toLocaleLowerCase('vi');
    const needle = search.trim().toLocaleLowerCase('vi');
    return haystack.includes(needle)
      && (area === 'all' || rate.area === area)
      && (star === 'all' || rate.star === Number(star))
      && (!onlyValid || isRateValid(rate, stayDate));
  }).sort((a, b) => a.netVnd - b.netVnd), [rates, search, area, star, onlyValid, stayDate]);

  const comparisons = selected
    .map((rateId) => rates.find((rate) => rate.id === rateId))
    .filter((rate): rate is PriceLookupRate => Boolean(rate));

  const toggle = (rateId: string) => {
    setSelected((current) => current.includes(rateId)
      ? current.filter((item) => item !== rateId)
      : current.length < 3 ? [...current, rateId] : current);
  };

  const addToQuotation = () => {
    if (comparisons.length === 0) return;
    onAddRates(comparisons);
    setSelected([]);
  };

  return (
    <div className={styles.panel}>
      <section className={styles.intro}>
        <div>
          <span className={styles.eyebrow}>CÔNG CỤ NỘI BỘ</span>
          <h2>So sánh giá phòng</h2>
          <p>Tìm khách sạn và hạng phòng, chọn tối đa 3 kết quả rồi đưa thẳng vào báo giá hiện tại.</p>
        </div>
        <div className={styles.context}>
          <span>Ngày đối chiếu</span>
          <strong>{stayDate ? new Date(`${stayDate}T00:00:00`).toLocaleDateString('vi-VN') : 'Hôm nay'}</strong>
        </div>
      </section>

      <section className={styles.filters} aria-label="Bộ lọc giá phòng">
        <label className={styles.search}>Khách sạn hoặc hạng phòng
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên khách sạn, Deluxe, Suite…" />
        </label>
        <label>Khu vực
          <select value={area} onChange={(event) => setArea(event.target.value)}>
            <option value="all">Tất cả khu vực</option>
            {areas.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Hạng sao
          <select value={star} onChange={(event) => setStar(event.target.value)}>
            <option value="all">Tất cả</option>
            <option value="3">3 sao</option>
            <option value="4">4 sao</option>
            <option value="5">5 sao</option>
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={onlyValid} onChange={(event) => setOnlyValid(event.target.checked)} />
          Chỉ giá còn hiệu lực
        </label>
        <Button type="button" variant="secondary" onClick={() => void reload()} disabled={loading}>↻ Làm mới</Button>
      </section>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <div className={styles.resultHeader}>
        <div><strong>{loading ? 'Đang tải…' : `${visible.length} kết quả`}</strong><span>Đã chọn {selected.length}/3 để so sánh</span></div>
        {selected.length > 0 && <button type="button" onClick={() => setSelected([])}>Bỏ chọn tất cả</button>}
      </div>

      <div className={styles.resultGrid} aria-live="polite">
        {!loading && visible.length === 0 && <div className={styles.empty}>Không tìm thấy giá phù hợp. Hãy thử đổi từ khóa hoặc bộ lọc.</div>}
        {visible.map((rate) => {
          const checked = selected.includes(rate.id);
          const valid = isRateValid(rate, stayDate);
          return (
            <article key={rate.id} className={`${styles.rateCard} ${checked ? styles.rateCardSelected : ''}`}>
              <label className={styles.selectRate}>
                <input type="checkbox" checked={checked} onChange={() => toggle(rate.id)} disabled={!checked && selected.length >= 3} />
                <span>{checked ? 'Đã chọn' : 'Chọn so sánh'}</span>
              </label>
              <div className={styles.rateTitle}>
                <div><h3>{rate.hotelName}</h3><p>{rate.star}★ · {rate.area}</p></div>
                <span className={valid ? styles.valid : styles.invalid}>{valid ? 'Còn hiệu lực' : 'Cần xác nhận'}</span>
              </div>
              <div className={styles.room}>{rate.roomType}<span>{rate.capacity} khách/phòng · {rate.segment}</span></div>
              <strong className={styles.price}>{money(rate.netVnd)}</strong>
              <div className={styles.meta}><span>{rate.validFrom} → {rate.validTo}</span><span>{rate.source === 'offer' ? 'Giá offer' : 'Giá hợp đồng'}</span></div>
            </article>
          );
        })}
      </div>

      {comparisons.length > 0 && (
        <section className={styles.compareTray}>
          <div className={styles.compareHeading}>
            <div><span>Đang so sánh</span><strong>{comparisons.length} phương án phòng</strong></div>
            <Button type="button" onClick={addToQuotation} disabled={disabled}>+ Thêm vào báo giá</Button>
          </div>
          <div className={styles.compareGrid}>
            {comparisons.map((rate) => (
              <article key={rate.id}>
                <div><strong>{rate.hotelName}</strong><span>{rate.roomType} · {rate.star}★</span></div>
                <b>{money(rate.netVnd)}</b>
                <button type="button" aria-label={`Bỏ ${rate.hotelName} khỏi so sánh`} onClick={() => toggle(rate.id)}>×</button>
              </article>
            ))}
          </div>
          {disabled && <p className={styles.readonlyNote}>Báo giá đã xác nhận nên không thể thêm phương án mới.</p>}
        </section>
      )}
    </div>
  );
}
