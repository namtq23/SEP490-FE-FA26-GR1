import { useVehicleTypes } from '@/features/suppliers/hooks/use-transport';
import type { Id } from '@/types/common';
import type { PriceCell, PriceCellPatch } from '../../services/price-sheet.types';
import type { MatrixVehicleTypes } from '../PriceMatrix/PriceMatrix';

/**
 * Bảng giá xe: loại xe gắn với giá (mỗi tuyến một loại xe, chọn ở đầu hàng). Đổi loại xe ghi vào mọi ô của
 * tuyến trong bảng giá; ô nhập sau đó BE tự lấy loại xe của tuyến. Không phải bảng giá xe → undefined.
 */
export function useVehicleRowTypes({
  serviceType,
  cells,
  segmentIds,
  editable,
  edit,
}: {
  serviceType: string;
  cells: PriceCell[];
  segmentIds: Id[];
  editable: boolean;
  edit: (patches: PriceCellPatch[]) => void;
}): MatrixVehicleTypes | undefined {
  const types = useVehicleTypes();
  if (serviceType !== 'vehicle') return undefined;
  return {
    types: (types.data ?? []).map((t) => ({ id: t.id, name: t.name, seatCapacity: t.seatCapacity })),
    typeOf: (itemId) =>
      cells.find((c) => c.serviceItemId === itemId && c.vehicleTypeId != null)?.vehicleTypeId ?? null,
    onChange: editable
      ? (itemId, vehicleTypeId) =>
          edit(segmentIds.map((segmentId) => ({ serviceItemId: itemId, segmentId, vehicleTypeId })))
      : undefined,
  };
}
