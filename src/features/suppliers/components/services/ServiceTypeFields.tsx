import { Controller } from 'react-hook-form';
import { errorAt, fieldA11y, FormField } from '@/components/common/Form';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  MEAL_TYPE_LABELS,
  VISA_KIND_LABELS,
  VISA_SERVICE_TIER_LABELS,
} from '../../services/service-item.types';
import { fetchCountryOptions, fetchVisaTypeOptions } from '../../services/visa.api';
import { MenuItemsEditor } from './MenuItemsEditor';
import { SUPPLIERS_API } from '../../utils/api-mode';
import { DIETARY_OPTIONS, MEAL_TYPES, VEHICLE_SEATS, VISA_KINDS } from '../../utils/service-item-schema';
import { SelectField, TextInput, type ServiceForm } from './service-field-inputs';

/** Trường riêng theo loại dịch vụ (service-pricing.md › cột "Mục dịch vụ — thuộc tính"). */
export function ServiceTypeFields({ form }: { form: ServiceForm }) {
  const type = form.watch('type');
  switch (type) {
    case 'hotel':
      return (
        <>
          <TextInput form={form} name="capacity" label="Sức chứa" required unit="khách" numeric />
          <TextInput form={form} name="areaM2" label="Diện tích" unit="m²" numeric />
          <div className="flex items-center gap-2 sm:col-span-2">
            <Controller
              control={form.control}
              name="isRoh"
              render={({ field }) => (
                <Checkbox
                  id="svc-roh"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                />
              )}
            />
            <Label htmlFor="svc-roh" className="text-table text-ink">
              Run of House (ROH) — khách sạn tự xếp phòng
            </Label>
          </div>
          <FormField
            id="svc-description"
            label="Mô tả"
            error={errorAt(form.formState.errors, 'description')}
            className="sm:col-span-2"
          >
            <Textarea
              {...fieldA11y('svc-description', errorAt(form.formState.errors, 'description'))}
              {...form.register('description')}
              rows={2}
            />
          </FormField>
        </>
      );
    case 'vehicle':
      return (
        <>
          {SUPPLIERS_API && (
            <>
              <TextInput form={form} name="origin" label="Điểm đi" required hint="vd Đà Nẵng" />
              <TextInput form={form} name="destination" label="Điểm đến" required hint="vd Hội An" />
            </>
          )}
          <TextInput form={form} name="standardKm" label="Km chuẩn" required unit="km" numeric />
          <TextInput
            form={form}
            name="standardHours"
            label="Giờ chuẩn"
            required
            unit="giờ"
            numeric
            hint="vd 1,5"
          />
          {/* API thật: số chỗ thuộc loại xe của từng giá (nhập ở bảng giá), không lưu trên tuyến. */}
          {!SUPPLIERS_API && (
            <SelectField
              form={form}
              name="seats"
              label="Loại ghế"
              options={VEHICLE_SEATS.map((s) => ({ value: String(s), label: `${s} chỗ` }))}
            />
          )}
        </>
      );
    case 'restaurant':
      return (
        <>
          <SelectField
            form={form}
            name="mealType"
            label="Bữa"
            options={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_TYPE_LABELS[m] }))}
          />
          {SUPPLIERS_API ? (
            <>
              {/* API thật: gói menu (menu_package). Giá suất nhập ở bảng giá, ẩm thực thuộc nhà hàng. */}
              <TextInput form={form} name="minimumGuests" label="Khách tối thiểu" unit="khách" numeric />
              <MenuItemsEditor form={form} />
              <FormField
                id="svc-menu"
                label="Ghi chú suất ăn"
                error={errorAt(form.formState.errors, 'menuContent')}
                hint="Ghi chú tự do, vd đồ uống tính riêng. Món ăn nhập ở danh sách trên."
                className="sm:col-span-2"
              >
                <Textarea
                  {...fieldA11y('svc-menu', errorAt(form.formState.errors, 'menuContent'))}
                  {...form.register('menuContent')}
                  rows={2}
                />
              </FormField>
            </>
          ) : (
            <RestaurantMockFields form={form} />
          )}
        </>
      );
    case 'attraction':
      return (
        <>
          <TextInput
            form={form}
            name="venue"
            label="Điểm tham quan"
            required
            hint={SUPPLIERS_API ? 'Vé gắn vào điểm cùng tên của NCC (chưa có thì tạo mới)' : undefined}
          />
          {SUPPLIERS_API ? (
            <>
              {/* API thật: loại vé (ticket_type). Giá công bố nhập ở bảng giá (giá không HĐ). */}
              <TextInput
                form={form}
                name="visitorCategory"
                label="Đối tượng khách"
                hint="vd ADULT, CHILD, SENIOR, STUDENT, INFANT"
              />
              <FormField
                id="svc-eligibility"
                label="Điều kiện áp dụng"
                error={errorAt(form.formState.errors, 'eligibilityConditions')}
                className="sm:col-span-2"
              >
                <Textarea
                  {...fieldA11y('svc-eligibility', errorAt(form.formState.errors, 'eligibilityConditions'))}
                  {...form.register('eligibilityConditions')}
                  rows={2}
                />
              </FormField>
            </>
          ) : (
            <>
              <TextInput form={form} name="ticketType" label="Loại vé" required hint="vd Cáp treo + buffet" />
              <TextInput
                form={form}
                name="publishedPrice"
                label="Giá công bố"
                required
                unit="₫"
                numeric
                hint="Giá niêm yết, vd 950.000"
              />
            </>
          )}
        </>
      );
    case 'visa':
      if (SUPPLIERS_API) return <VisaApiFields form={form} />;
      return (
        <>
          <SelectField
            form={form}
            name="visaKind"
            label="Loại visa"
            options={VISA_KINDS.map((k) => ({ value: k, label: VISA_KIND_LABELS[k] }))}
          />
          <TextInput
            form={form}
            name="countries"
            label="Quốc gia áp dụng"
            required
            hint="Mã ISO 2 chữ, cách nhau dấu phẩy: TW, CN"
          />
          <TextInput form={form} name="processingDays" label="Số ngày xử lý" required unit="ngày" numeric />
        </>
      );
  }
}

/** Nhà hàng ở chế độ mock: tiêu chuẩn suất, ẩm thực, ăn kiêng (chưa có cột ở BE/DB). */
function RestaurantMockFields({ form }: { form: ServiceForm }) {
  return (
    <>
      <TextInput form={form} name="standardUsd" label="Tiêu chuẩn suất" required unit="US$" numeric />
      <TextInput form={form} name="cuisine" label="Ẩm thực" required hint="vd Việt, Hoa, Âu" />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-caption font-semibold text-ink-2">Hỗ trợ ăn kiêng</legend>
        <Controller
          control={form.control}
          name="dietary"
          render={({ field }) => (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {DIETARY_OPTIONS.map((d) => (
                <label key={d} className="inline-flex items-center gap-2 text-table text-ink">
                  <Checkbox
                    checked={field.value.includes(d)}
                    onCheckedChange={(v) =>
                      field.onChange(v === true ? [...field.value, d] : field.value.filter((x) => x !== d))
                    }
                  />
                  {d}
                </label>
              ))}
            </div>
          )}
        />
      </fieldset>
    </>
  );
}

/** Visa ở API thật: loại visa chọn từ danh mục (dropdown gõ để tìm), quốc gia chữ tự do, nơi làm. */
function VisaApiFields({ form }: { form: ServiceForm }) {
  const error = errorAt(form.formState.errors, 'visaTypeId');
  return (
    <>
      <FormField id="svc-visaTypeId" label="Loại visa" required error={error}>
        <Controller
          control={form.control}
          name="visaTypeId"
          render={({ field }) => (
            <SearchableSelect
              {...fieldA11y('svc-visaTypeId', error)}
              value={field.value || null}
              selectedLabel={form.watch('visaTypeName') || undefined}
              queryKey={['visa-types']}
              fetchOptions={fetchVisaTypeOptions}
              placeholder="Chọn loại visa"
              searchPlaceholder="Gõ mã hoặc tên loại visa…"
              onChange={(value, option) => {
                field.onChange(value ?? '');
                form.setValue('visaTypeName', option?.label ?? '', { shouldDirty: true });
              }}
            />
          )}
        />
      </FormField>
      <FormField
        id="svc-countryId"
        label="Quốc gia"
        error={errorAt(form.formState.errors, 'countryId')}
        hint="Chọn từ quốc gia đã cấu hình ở Quản trị › Khu vực"
      >
        <Controller
          control={form.control}
          name="countryId"
          render={({ field }) => (
            <SearchableSelect
              {...fieldA11y('svc-countryId', errorAt(form.formState.errors, 'countryId'))}
              value={field.value || null}
              selectedLabel={form.watch('countryName') || form.watch('countries') || undefined}
              queryKey={['country-options']}
              fetchOptions={fetchCountryOptions}
              placeholder="Chọn quốc gia"
              searchPlaceholder="Gõ tên quốc gia…"
              clearable
              onChange={(value, option) => {
                field.onChange(value ?? '');
                form.setValue('countryName', option?.label ?? '', { shouldDirty: true });
                // Bỏ chọn thì bỏ luôn chữ quốc gia cũ (dữ liệu nhập tay trước đây).
                if (!value) form.setValue('countries', '', { shouldDirty: true });
              }}
            />
          )}
        />
      </FormField>
      <TextInput form={form} name="processingDays" label="Số ngày xử lý" unit="ngày" numeric />
      <TextInput
        form={form}
        name="airportCode"
        label="Sân bay / Cửa khẩu"
        hint="Mã sân bay hoặc cửa khẩu, vd SGN, HAN, MONG-CAI"
      />
      <SelectField
        form={form}
        name="serviceTier"
        label="Gói dịch vụ"
        options={Object.entries(VISA_SERVICE_TIER_LABELS).map(([value, label]) => ({ value, label }))}
      />
      <TextInput form={form} name="serviceLocation" label="Nơi làm dịch vụ" hint="vd Sân bay Nội Bài" />
      <FormField
        id="svc-processNotes"
        label="Quy trình"
        error={errorAt(form.formState.errors, 'processNotes')}
        hint="Các bước đón khách, in/bàn giao visa, hướng dẫn thông quan"
        className="sm:col-span-2"
      >
        <Textarea
          {...fieldA11y('svc-processNotes', errorAt(form.formState.errors, 'processNotes'))}
          {...form.register('processNotes')}
          rows={4}
        />
      </FormField>
    </>
  );
}
