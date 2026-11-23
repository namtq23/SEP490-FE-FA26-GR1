import { Input } from '@/components/ui/input';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { MAX_DAY_NIGHTS, parseNights } from '../utils/day-nights';
import { TourField } from './TourUi';

/**
 * Khu vực và số đêm nghỉ lại của một ngày (UC-T04): dùng ở form sửa ngày của tour mẫu và của chương trình đoàn.
 * Khu vực giúp lọc sẵn Kho giá khi thêm dịch vụ và in "Nghỉ đêm tại …".
 */
export function DayPlaceFields({
  areaId,
  nights,
  onChange,
}: {
  areaId: number | null;
  nights: number;
  onChange: (patch: { administrativeAreaId?: number | null; nights?: number }) => void;
}) {
  const areas = useAreas();
  return (
    <>
      <TourField label="Khu vực của ngày">
        <select
          aria-label="Khu vực của ngày"
          className="h-9 w-full rounded-md border border-rule bg-paper px-2 text-body"
          value={areaId ?? ''}
          onChange={(e) => onChange({ administrativeAreaId: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Chưa chọn</option>
          {(areas.data ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </TourField>
      <TourField label="Nghỉ đêm (số đêm)">
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_DAY_NIGHTS}
          step={1}
          value={nights}
          aria-label="Số đêm nghỉ lại cuối ngày"
          onChange={(e) => {
            const n = parseNights(e.target.value);
            if (n !== null) onChange({ nights: n });
          }}
        />
      </TourField>
    </>
  );
}
