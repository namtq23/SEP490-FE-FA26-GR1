import { Controller, type UseFormReturn } from 'react-hook-form';
import { errorAt, fieldA11y, FormField } from '@/components/common/Form';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import { countryService } from '@/features/admin/services/country.service';
import type { Region, StarTier, VehicleRegion } from '@/features/settings/services/catalog.types';
import type { SupplierFormValues } from '../../utils/supplier-schemas';

interface Props {
  form: UseFormReturn<SupplierFormValues>;
  allowedTypes: ServiceType[] | null;
  regions: Region[];
  vehicleRegions: VehicleRegion[];
  starTiers: StarTier[];
  /** Sửa NCC: không đổi loại (dịch vụ và bảng giá đã theo loại). */
  lockType: boolean;
}

/** Loại · khu vực · vùng miền (xe) · hạng sao (khách sạn). Loại chỉ gồm loại thuộc bộ phận người dùng. */
export function SupplierSelectFields({
  form,
  allowedTypes,
  regions,
  vehicleRegions,
  starTiers,
  lockType,
}: Props) {
  const { control, formState, watch } = form;
  const err = (path: string) => errorAt(formState.errors, path);
  const types = SERVICE_TYPE_ORDER.filter((t) => !allowedTypes || allowedTypes.includes(t));
  const serviceType = watch('type');
  const isHotel = serviceType === 'hotel';
  const isVehicle = serviceType === 'vehicle';
  return (
    <>
      <FormField
        id="sup-type"
        label="Loại dịch vụ"
        required
        error={err('type')}
        hint={
          lockType
            ? 'Không đổi loại khi NCC đã có dịch vụ và bảng giá'
            : allowedTypes
              ? 'Chỉ các loại thuộc bộ phận của bạn'
              : undefined
        }
      >
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={lockType}>
              <SelectTrigger
                ref={field.ref}
                onBlur={field.onBlur}
                className="w-full"
                {...fieldA11y('sup-type', err('type'), true)}
              >
                <SelectValue placeholder="Chọn loại" />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t} value={t}>
                    {SERVICE_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      <FormField id="sup-region" label="Khu vực" required error={err('regionId')}>
        <Controller
          control={control}
          name="regionId"
          render={({ field }) => (
            // Gõ đến đâu gợi ý đến đó, chỉ trong danh mục khu vực (Quản trị › Khu vực).
            <SearchableSelect
              {...fieldA11y('sup-region', err('regionId'))}
              value={field.value || null}
              onChange={(v) => field.onChange(v ?? '')}
              selectedLabel={regions.find((r) => r.id === field.value)?.name}
              queryKey={['catalog', 'countries', 'options']}
              fetchOptions={async (search) =>
                (await countryService.page({ search, page: 1, pageSize: 20 })).data.map((c) => ({
                  value: c.id,
                  label: c.name,
                  hint: c.code,
                }))
              }
              placeholder="Chọn khu vực"
              searchPlaceholder="Gõ tên hoặc mã quốc gia…"
              emptyText="Không có trong danh mục — nhờ quản trị thêm ở Quản trị › Khu vực"
            />
          )}
        />
      </FormField>
      {isVehicle && (
        <FormField
          id="sup-vehicle-region"
          label="Vùng miền"
          required
          error={err('vehicleRegionId')}
          hint="Quy tắc giá xe áp theo vùng miền của nhà cung cấp"
        >
          <Controller
            control={control}
            name="vehicleRegionId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  ref={field.ref}
                  onBlur={field.onBlur}
                  className="w-full"
                  {...fieldA11y('sup-vehicle-region', err('vehicleRegionId'), true)}
                >
                  <SelectValue placeholder="Chọn vùng miền" />
                </SelectTrigger>
                <SelectContent>
                  {vehicleRegions.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      )}
      {isHotel && (
        <FormField
          id="sup-star"
          label="Hạng sao"
          required
          error={err('starTierId')}
          hint="Dùng để so sánh khách sạn cùng hạng"
        >
          <Controller
            control={control}
            name="starTierId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  ref={field.ref}
                  onBlur={field.onBlur}
                  className="w-full"
                  {...fieldA11y('sup-star', err('starTierId'), true)}
                >
                  <SelectValue placeholder="Chọn hạng sao" />
                </SelectTrigger>
                <SelectContent>
                  {[...starTiers]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      )}
    </>
  );
}
