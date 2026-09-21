import { Button } from '@/components';
import type { StarRatingCategory } from '../../services/starRating.types';
import styles from './StarRatingTable.module.css';

interface Props {
  categories: StarRatingCategory[];
  saving: boolean;
  onEdit: (category: StarRatingCategory) => void;
  onViewHotels: (category: StarRatingCategory) => void;
  onToggle: (category: StarRatingCategory) => void;
}

export function StarRatingTable({ categories, saving, onEdit, onViewHotels, onToggle }: Props) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead><tr>
          <th>Hạng sao</th><th>Tên hiển thị / mô tả</th><th>Khách sạn</th><th>Trạng thái</th><th>Thao tác</th>
        </tr></thead>
        <tbody>
          {categories.map((category) => (
            <tr key={category.code}>
              <td><span className={styles.starBadge}>{category.star} ★</span><span className={styles.code}>{category.code}</span></td>
              <td><strong className={styles.name}>{category.name}</strong><span className={styles.description}>{category.description || 'Chưa có mô tả'}</span></td>
              <td><button type="button" className={styles.count} onClick={() => onViewHotels(category)}>{category.linkedHotelsCount} khách sạn ↗</button></td>
              <td><span className={category.isActive ? styles.active : styles.inactive}>{category.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}</span></td>
              <td><div className={styles.actions}>
                <Button size="sm" variant="secondary" onClick={() => onEdit(category)}>Chỉnh sửa</Button>
                <Button size="sm" variant="ghost" disabled={saving || (category.isActive && category.linkedHotelsCount > 0)} title={category.isActive && category.linkedHotelsCount > 0 ? 'Cần chuyển khách sạn sang hạng khác trước khi tắt' : undefined} onClick={() => onToggle(category)}>{category.isActive ? 'Tắt' : 'Bật'}</Button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {categories.length === 0 && <div className={styles.empty}>Không có hạng sao phù hợp bộ lọc.</div>}
    </div>
  );
}
