import { useEffect, useState } from 'react';
import { Modal } from '@/components';
import type { HotelSummary } from '@/features/accommodation/services/hotel.types';
import type { StarRatingCategory } from '../../services/starRating.types';
import styles from './StarRatingUsageModal.module.css';

interface Props {
  category: StarRatingCategory | null;
  onClose: () => void;
  loadHotels: (code: StarRatingCategory['code']) => Promise<HotelSummary[]>;
}

export function StarRatingUsageModal({ category, onClose, loadHotels }: Props) {
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!category) return;
    let active = true;
    setHotels([]);
    setLoading(true);
    setError('');
    loadHotels(category.code).then((result) => {
      if (active) setHotels(result);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Không tải được khách sạn.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, loadHotels]);
  if (!category) return null;

  return <Modal title={`Khách sạn thuộc ${category.name}`} onClose={onClose} size="lg">
    {loading ? <p className={styles.message}>Đang tải khách sạn…</p> : error ? <p className={styles.error}>{error}</p> : hotels.length === 0 ? <p className={styles.message}>Chưa có khách sạn nào liên kết.</p> :
      <div className={styles.list}>{hotels.map((hotel) => <div key={hotel.id} className={styles.hotel}>
        <div><strong>{hotel.name}</strong><span>{hotel.code} · {hotel.area}</span></div>
        <span className={hotel.isActive ? styles.active : styles.inactive}>{hotel.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}</span>
      </div>)}</div>}
  </Modal>;
}
