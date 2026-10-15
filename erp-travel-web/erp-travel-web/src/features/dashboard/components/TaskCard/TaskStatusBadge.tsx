import { StatusBadge } from '@/components/common/StatusBadge';
import type { TaskStatusRef } from '../../services/dashboard.types';

/** Nhãn trạng thái của thẻ việc — thu hẹp union để StatusBadge giữ kiểu (đối tượng, trạng thái). */
export function TaskStatusBadge({ status }: { status: TaskStatusRef }) {
  switch (status.entity) {
    case 'priceSheet':
      return <StatusBadge entity="priceSheet" status={status.status} />;
    case 'quotation':
      return <StatusBadge entity="quotation" status={status.status} />;
    case 'sharedRule':
      return <StatusBadge entity="sharedRule" status={status.status} />;
    case 'survey':
      return <StatusBadge entity="survey" status={status.status} />;
  }
}
