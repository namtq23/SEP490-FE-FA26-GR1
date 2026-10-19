import { CircleOff, Pencil, Power } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import type { ServiceItem } from '../../services/service-item.types';

export interface ServiceRowActions {
  onEdit: (item: ServiceItem) => void;
  onToggleActive: (item: ServiceItem) => void;
}

/** Menu ⋯ cuối dòng dịch vụ: Sửa · Ngưng dịch vụ / Dùng lại. */
export function ServiceRowMenu({ item, actions }: { item: ServiceItem; actions: ServiceRowActions }) {
  return (
    <RowMenu
      label={`Thao tác với ${item.name}`}
      items={[
        { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => actions.onEdit(item) },
        {
          key: 'toggle',
          label: item.active ? 'Ngưng dịch vụ' : 'Dùng lại',
          icon: item.active ? CircleOff : Power,
          onSelect: () => actions.onToggleActive(item),
        },
      ]}
    />
  );
}
