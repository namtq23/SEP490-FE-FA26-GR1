import { Button } from '@/components/ui/button';
import { areaChoices, type AddressMode, type AreaFilter } from '../utils/supplier-area';
import { TourAreaPicker } from './TourAreaPicker';
import s from './TourResourcePicker.module.css';

export function TourSupplierAreaFilter({
  value,
  onChange,
}: {
  value: AreaFilter;
  onChange: (value: AreaFilter) => void;
}) {
  const { mode, province, district, locality } = value;
  const { provinces, districts, localities } = areaChoices(value);
  const legacy = mode === 'legacy';
  const localityLabel = legacy ? 'Xã / Phường / Thị trấn' : 'Xã / Phường / Đặc khu';
  const localityPlaceholder = !province
    ? 'Chọn tỉnh / thành phố trước'
    : legacy && !district
      ? 'Chọn quận / huyện trước'
      : localities.length
        ? 'Tất cả'
        : 'Chưa có dữ liệu';

  return (
    <fieldset className={s.area}>
      <legend>Địa bàn NCC</legend>
      <div className={s.areaFields}>
        <label>
          Địa giới
          <select
            aria-label="Địa giới"
            value={mode}
            onChange={(e) => onChange({ mode: e.target.value as AddressMode, province: '' })}
          >
            <option value="current">Hiện hành</option>
            <option value="legacy">Trước sắp xếp 2025</option>
          </select>
        </label>
        <TourAreaPicker
          label="Tỉnh / Thành phố"
          value={province}
          units={provinces}
          onChange={(code) => onChange({ mode, province: code })}
        />
        {legacy && (
          <TourAreaPicker
            label="Quận / Huyện / Thành phố cũ"
            value={district ?? ''}
            units={districts}
            placeholder={
              !province ? 'Chọn tỉnh / thành phố trước' : districts.length ? 'Tất cả' : 'Chưa có dữ liệu'
            }
            onChange={(code) => onChange({ mode, province, district: code })}
          />
        )}
        <TourAreaPicker
          label={localityLabel}
          value={locality ?? ''}
          units={localities}
          placeholder={localityPlaceholder}
          onChange={(code) => onChange({ ...value, locality: code })}
        />
      </div>
      <div className={s.areaFooter}>
        <p>NCC thiếu địa chỉ chi tiết có thể chỉ xuất hiện khi lọc ở cấp tỉnh.</p>
        {province && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ mode, province: '' })}>
            Xoá lọc địa bàn
          </Button>
        )}
      </div>
    </fieldset>
  );
}
