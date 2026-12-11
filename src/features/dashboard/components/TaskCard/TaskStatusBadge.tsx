import { statusMeta } from '@/components/common/StatusBadge';
import type { TaskStatusRef } from '../../services/dashboard.types';

/** Nhãn trạng thái của việc dạng chữ (hiện trong tooltip) — thu hẹp union để statusMeta giữ kiểu. */
export function taskStatusLabel(status: TaskStatusRef): string {
  switch (status.entity) {
    case 'priceSheet':
      return statusMeta('priceSheet', status.status).label;
    case 'quotation':
      return statusMeta('quotation', status.status).label;
    case 'sharedRule':
      return statusMeta('sharedRule', status.status).label;
    case 'survey':
      return statusMeta('survey', status.status).label;
  }
}
