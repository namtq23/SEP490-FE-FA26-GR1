import type { PriceLookupRate } from '../../services/priceLookup.types';
import { isRateValid } from '../../services/rateValidity';
import styles from './RateTable.module.css';

const money = (amount: number) => amount.toLocaleString('vi-VN') + ' ₫';

interface Props {
  rates: PriceLookupRate[];
  stayDate: string;
  selected: string[];
  onToggle: (id: string) => void;
}

export function RateTable({ rates, stayDate, selected, onToggle }: Props) {
  return <div className={styles.wrap}><table className={styles.table}>
    <thead><tr><th>So sánh</th><th>Khách sạn / hạng phòng</th><th>Phân khúc</th><th>Giá NET / phòng / đêm</th><th>Thời hạn giá</th><th>Trạng thái</th></tr></thead>
    <tbody>
      {rates.length === 0 && <tr><td colSpan={6} className={styles.empty}>Không tìm thấy giá phù hợp. Hãy thử đổi ngày hoặc bộ lọc.</td></tr>}
      {rates.map((rate) => {
        const valid = isRateValid(rate, stayDate);
        return <tr key={rate.id}>
          <td><input type="checkbox" aria-label={`So sánh ${rate.hotelName}, ${rate.roomType}, ${rate.segment}`} checked={selected.includes(rate.id)} onChange={() => onToggle(rate.id)} disabled={!selected.includes(rate.id) && selected.length >= 3} /></td>
          <td><strong>{rate.hotelName}</strong><span>{rate.star}★ · {rate.area} · {rate.roomType} · {rate.capacity} khách/phòng</span></td>
          <td>{rate.segment}<span>{rate.season}</span></td>
          <td><strong className={styles.price}>{money(rate.netVnd)}</strong><span>{rate.source === 'offer' ? 'Giá offer' : 'Giá chung'}{rate.surchargeVnd > 0 ? ` · Phụ thu ${money(rate.surchargeVnd)}` : ''}</span></td>
          <td>{rate.validFrom} → {rate.validTo}<span>{rate.contractNumber}</span></td>
          <td><span className={valid ? styles.valid : styles.expired}>{valid ? 'Đúng thời hạn' : 'Cần xác nhận lại'}</span></td>
        </tr>;
      })}
    </tbody>
  </table></div>;
}
