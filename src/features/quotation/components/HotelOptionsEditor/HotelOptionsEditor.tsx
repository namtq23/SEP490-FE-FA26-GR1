import { Button, Badge } from '@/components';
import type { HotelOption, RateSource } from '../../services/quotation.types';
import { hotelCostVnd } from '../../services/pricing';
import styles from './HotelOptionsEditor.module.css';

const SOURCE_LABELS: Record<RateSource, string> = {
  contract: 'Hợp đồng', offer: 'Offer', estimated: 'Ước tính', requested: 'Chờ báo giá',
};

interface Props {
  options: HotelOption[];
  selectedId: string;
  departureDate: string;
  disabled?: boolean;
  onChange: (options: HotelOption[]) => void;
  onSelect: (id: string) => void;
}

export function HotelOptionsEditor({ options, selectedId, departureDate, disabled, onChange, onSelect }: Props) {
  const update = (id: string, patch: Partial<HotelOption>) =>
    onChange(options.map((option) => option.id === id ? { ...option, ...patch } : option));
  const add = () => onChange([...options, {
    id: crypto.randomUUID(), hotelName: '', area: '', star: 4, roomType: 'ROH', rooms: 1,
    nights: 1, netVndPerRoomNight: 0, source: 'requested',
  }]);
  const remove = (id: string) => onChange(options.filter((option) => option.id !== id));

  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <div>
          <h2>Phương án khách sạn</h2>
          <p>Thông thường gửi 2–3 khách sạn đồng cấp. Nhập giá đã được kiểm tra hoặc ghi rõ giá ước tính.</p>
        </div>
        <Button type="button" variant="secondary" onClick={add} disabled={disabled || options.length >= 3}>+ Thêm phương án</Button>
      </div>
      <div className={styles.options}>
        {options.map((option, index) => {
          const expired = Boolean(option.validUntil && departureDate && option.validUntil < departureDate);
          return (
            <div className={`${styles.option} ${selectedId === option.id ? styles.selected : ''}`} key={option.id}>
              <div className={styles.optionHead}>
                <label className={styles.radio}>
                  <input type="radio" name="selectedHotel" checked={selectedId === option.id} onChange={() => onSelect(option.id)} disabled={disabled} />
                  Phương án {index + 1} {selectedId === option.id ? '— dùng để tính giá' : ''}
                </label>
                <div className={styles.optionActions}>
                  <Badge variant={option.source === 'offer' ? 'success' : option.source === 'estimated' || option.source === 'requested' ? 'warning' : 'info'}>{SOURCE_LABELS[option.source]}</Badge>
                  {!disabled && options.length > 1 && <button type="button" className={styles.remove} onClick={() => remove(option.id)}>Xóa</button>}
                </div>
              </div>
              <div className={styles.grid}>
                <label>Tên khách sạn<input value={option.hotelName} onChange={(e) => update(option.id, { hotelName: e.target.value })} disabled={disabled} placeholder="Ví dụ: Hạ Long Bay View" /></label>
                <label>Khu vực<input value={option.area} onChange={(e) => update(option.id, { area: e.target.value })} disabled={disabled} placeholder="Hạ Long" /></label>
                <label>Hạng sao<select value={option.star} onChange={(e) => update(option.id, { star: Number(e.target.value) as 3 | 4 | 5 })} disabled={disabled}><option value={3}>3 sao</option><option value={4}>4 sao</option><option value={5}>5 sao</option></select></label>
                <label>Hạng phòng<input value={option.roomType} onChange={(e) => update(option.id, { roomType: e.target.value })} disabled={disabled} placeholder="ROH / Deluxe" /></label>
                <label>Số phòng<input type="number" min="1" value={option.rooms} onChange={(e) => update(option.id, { rooms: Number(e.target.value) })} disabled={disabled} /></label>
                <label>Số đêm<input type="number" min="1" value={option.nights} onChange={(e) => update(option.id, { nights: Number(e.target.value) })} disabled={disabled} /></label>
                <label>Giá NET / phòng / đêm (VND)<input type="number" min="0" value={option.netVndPerRoomNight} onChange={(e) => update(option.id, { netVndPerRoomNight: Number(e.target.value) })} disabled={disabled} /></label>
                <label>Nguồn giá<select value={option.source} onChange={(e) => update(option.id, { source: e.target.value as RateSource })} disabled={disabled}>{Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label>Hiệu lực đến<input type="date" value={option.validUntil ?? ''} onChange={(e) => update(option.id, { validUntil: e.target.value })} disabled={disabled} /></label>
              </div>
              <div className={styles.foot}>
                <label>Ghi chú nguồn giá<input value={option.note ?? ''} onChange={(e) => update(option.id, { note: e.target.value })} disabled={disabled} placeholder="Ví dụ: giá năm trước + 7%, cần xác nhận lại" /></label>
                <strong>{hotelCostVnd(option).toLocaleString('vi-VN')} ₫</strong>
              </div>
              {expired && <p className={styles.warning}>Ngày khởi hành nằm ngoài thời hạn giá này.</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
