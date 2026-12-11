import type { ServiceItem } from '@/features/suppliers/services/service-item.types';

/**
 * Loại xe của giá tuyến xe, ngay dưới tên tuyến. Sửa được thì là ô chọn; chỉ xem thì là chữ. Chưa chọn thì báo
 * đỏ: bảng giá không gửi duyệt được và báo giá / trợ lý AI không dùng được giá của tuyến.
 */
export function VehicleTypeField({
  item,
  types,
  value,
  onChange,
}: {
  item: ServiceItem;
  types: { id: number; name: string; seatCapacity: number }[];
  value: number | null;
  onChange?: (vehicleTypeId: number | null) => void;
}) {
  const current = types.find((t) => t.id === value);
  if (!onChange)
    return (
      <span className={current ? 'text-caption text-ink-2' : 'text-caption text-danger'}>
        {current ? `Loại xe: ${current.name}` : 'Chưa chọn loại xe'}
      </span>
    );
  return (
    <select
      aria-label={`Loại xe ${item.name}`}
      tabIndex={-1}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      className={`mt-0.5 h-6 w-full rounded-sm border bg-sheet px-1 text-caption ${value ? 'border-rule text-ink' : 'border-danger text-danger'}`}
    >
      <option value="">— Chọn loại xe —</option>
      {types.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name} ({t.seatCapacity} chỗ)
        </option>
      ))}
    </select>
  );
}
