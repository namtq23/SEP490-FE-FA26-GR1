import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { FormField } from './WorkspaceForm';

/** Khu vực và số đêm nghỉ lại của ngày (UC-T04) trong form sửa ngày của báo giá; đọc bằng FormData. */
export function DayPlaceFormFields({ areaId, nights }: { areaId: number | null; nights: number }) {
  const areas = useAreas();
  return (
    <>
      <FormField label="Khu vực">
        <select name="administrativeAreaId" defaultValue={areaId ?? ''}>
          <option value="">Chưa chọn</option>
          {(areas.data ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Nghỉ đêm (số đêm)">
        <input name="nights" type="number" min={0} max={60} step={1} defaultValue={nights} />
      </FormField>
    </>
  );
}
