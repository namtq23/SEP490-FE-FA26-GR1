import { CircleOff, Eye, Pencil, Power } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import type { ServiceItem } from '../../services/service-item.types';

export interface ServiceRowActions {
  onEdit: (item: ServiceItem) => void;
  onToggleActive: (item: ServiceItem) => void;
  onViewDetail?: (item: ServiceItem) => void;
}

/** Menu ⋯ cuối dòng dịch vụ: Xem chi tiết (nếu có) · Sửa · Ngưng dịch vụ / Dùng lại. */
export function ServiceRowMenu({ item, actions }: { item: ServiceItem; actions: ServiceRowActions }) {
  const items = [
    ...(actions.onViewDetail
      ? [{ key: 'view', label: 'Xem chi tiết', icon: Eye, onSelect: () => actions.onViewDetail!(item) }]
      : []),
    { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => actions.onEdit(item) },
    {
      key: 'toggle',
      label: item.active ? 'Ngưng dịch vụ' : 'Dùng lại',
      icon: item.active ? CircleOff : Power,
      onSelect: () => actions.onToggleActive(item),
    },
  ];

  return <RowMenu label={`Thao tác với ${item.name}`} items={items} />;
}
