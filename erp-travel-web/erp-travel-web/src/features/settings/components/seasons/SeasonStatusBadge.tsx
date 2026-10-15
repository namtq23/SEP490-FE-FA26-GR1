import { StatusBadge } from '@/components/common/StatusBadge';
import type { Season } from '../../services/catalog.types';
import { seasonStatus } from '../../utils/season-utils';

/** Trạng thái mùa: Đang áp dụng · Sắp áp dụng · Hết hiệu lực · Đã tắt (biến thể theo bảng ánh xạ). */
export function SeasonStatusBadge({ season, today }: { season: Season; today: string }) {
  const status = seasonStatus(season, today);
  if (status === 'disabled') return <StatusBadge entity="season" status="disabled" />;
  if (status === 'active') return <StatusBadge entity="rule" status="active" />;
  return <StatusBadge entity="rate" status={status} />;
}
