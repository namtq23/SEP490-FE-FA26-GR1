import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { AddressAutocomplete } from '@/components/common/AddressAutocomplete';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrors } from '@/lib/form-errors';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type { Id, ServiceType } from '@/types/common';
import { countryService } from '@/features/admin/services/country.service';
import { useRegions, useStarTiers, useVehicleRegions } from '@/features/settings/hooks/use-catalog';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { useSaveSupplier, useSupplierCodeAvailable } from '../../hooks/use-suppliers';
import type { Supplier } from '../../services/supplier.types';
import { inferVehicleRegionFromArea, matchAreaFromAddress } from '../../utils/address-area-match';
import {
  SUPPLIER_CODE_PATTERN,
  nextSupplierCode,
  supplierSchema,
  toSupplierInput,
  toSupplierValues,
  type SupplierFormValues,
} from '../../utils/supplier-schemas';
import { ContactFields } from './ContactFields';
import { SupplierSelectFields } from './SupplierSelectFields';

interface SupplierFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Loại được chọn (bộ phận của người dùng); null = mọi loại. */
  allowedTypes: ServiceType[] | null;
  /** Sửa NCC; bỏ trống = thêm mới. */
  supplier?: Supplier;
  /** Mã đang dùng, để gợi ý mã không trùng. */
  existingCodes?: string[];
}

/** Tên trường BE → tên trong form (lỗi 400/409 theo trường). Form chỉ có 1 liên hệ đầu tiên. */
const SERVER_FIELDS: Record<string, string> = {
  chineseName: 'nameZh',
  'contacts.0.name': 'contact.name',
  'contacts.0.position': 'contact.title',
  'contacts.0.phone': 'contact.phone',
  'contacts.0.email': 'contact.email',
};
const ADDRESS_OUTSIDE_REGION = 'Địa chỉ không thuộc khu vực đã chọn — chọn lại địa chỉ hoặc khu vực';
const CODE_TAKEN = 'Mã NCC đã tồn tại — chọn mã khác';

/** "Thêm nhà cung cấp" / "Sửa thông tin" (EXPERIENCE › SupplierForm). Lưu xong mở Hồ sơ NCC. */
export function SupplierFormSheet({
  open,
  onOpenChange,
  allowedTypes,
  supplier,
  existingCodes = [],
}: SupplierFormSheetProps) {
  const navigate = useNavigate();
  const regions = useRegions();
  const vehicleRegions = useVehicleRegions();
  const areas = useAreas();
  const tiers = useStarTiers();
  const save = useSaveSupplier();
  const codeTouched = useRef(!!supplier);
  const taken = useMemo(
    () => new Set(existingCodes.filter((c) => c !== supplier?.code)),
    [existingCodes, supplier?.code],
  );
  const schema = useMemo(() => supplierSchema(allowedTypes), [allowedTypes]);
  const initial = toSupplierValues(supplier, { type: allowedTypes?.[0] ?? 'hotel' });
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: initial,
  });
  useResetOnOpen(form, open, initial, supplier?.id, () => (codeTouched.current = !!supplier));
  const { register, handleSubmit, formState, setValue } = form;
  // Kiểm tra mã trùng khi gõ (debounce), chỉ khi mã đúng định dạng.
  const code = useDebouncedValue((form.watch('code') ?? '').trim());
  const codeCheck = useSupplierCodeAvailable(SUPPLIER_CODE_PATTERN.test(code) ? code : '', supplier?.id);
  const codeTaken = codeCheck.data === false;
  const err = (path: string) =>
    errorAt(formState.errors, path) ?? (path === 'code' && codeTaken ? CODE_TAKEN : undefined);
  const nameField = register('name');
  // NCC mới: tự điền mã theo chuẩn (KS-030…) theo loại dịch vụ đang chọn, tới khi người dùng tự sửa mã.
  const type = form.watch('type');
  useEffect(() => {
    if (open && !supplier && !codeTouched.current && type) {
      setValue('code', nextSupplierCode(type, taken), { shouldDirty: true });
    }
  }, [open, supplier, type, taken, setValue]);
  const codeField = register('code', {
    onChange: () => (codeTouched.current = true),
    setValueAs: (v: string) => v.toUpperCase(),
  });

  // Khu vực của địa chỉ vừa chọn từ gợi ý: đổi khu vực khác sau đó → địa chỉ không còn khớp.
  const addressCountry = useRef<Id | null>(null);
  const regionId = form.watch('regionId');
  useEffect(() => {
    if (!open) addressCountry.current = null;
  }, [open]);
  const addressMismatch = !!addressCountry.current && !!regionId && addressCountry.current !== regionId;
  useEffect(() => {
    if (addressMismatch) form.setError('address', { type: 'region', message: ADDRESS_OUTSIDE_REGION });
    else if (formState.errors.address?.type === 'region') form.clearErrors('address');
  }, [addressMismatch, form, formState.errors.address?.type]);

  const submit = handleSubmit((values) => {
    if (addressMismatch) {
      form.setError('address', { type: 'region', message: ADDRESS_OUTSIDE_REGION }, { shouldFocus: true });
      return;
    }
    if (codeTaken) {
      form.setError('code', { type: 'server', message: CODE_TAKEN }, { shouldFocus: true });
      return;
    }
    save.mutate(
      { id: supplier?.id, input: toSupplierInput(values, supplier) },
      {
        onSuccess: (saved) => {
          onOpenChange(false);
          if (!supplier) navigate(`/suppliers/${saved.id}`);
        },
        onError: (error) => applyServerErrors(form.setError, error, SERVER_FIELDS),
      },
    );
  });

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={supplier ? 'Sửa thông tin nhà cung cấp' : 'Thêm nhà cung cấp'}
      description={supplier ? supplier.name : 'Lưu xong sẽ mở hồ sơ để thêm hợp đồng, dịch vụ và bảng giá.'}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="sup-name"
          label="Tên nhà cung cấp"
          required
          error={err('name')}
          className="sm:col-span-2"
        >
          <Input {...fieldA11y('sup-name', err('name'))} {...nameField} autoComplete="off" />
        </FormField>
        <FormField id="sup-name-zh" label="Tên tiếng Trung" error={err('nameZh')} hint="Dùng cho bản in 中文">
          <Input {...fieldA11y('sup-name-zh', err('nameZh'), true)} {...register('nameZh')} lang="zh" />
        </FormField>
        <FormField
          id="sup-code"
          label="Mã NCC"
          required
          error={err('code')}
          hint="Tự gợi ý từ tên; dùng trong mã HĐ và Excel"
        >
          <Input
            {...fieldA11y('sup-code', err('code'), true)}
            {...codeField}
            className="font-mono uppercase"
          />
        </FormField>
        <SupplierSelectFields
          form={form}
          allowedTypes={allowedTypes}
          regions={regions.data ?? []}
          vehicleRegions={vehicleRegions.data ?? []}
          starTiers={tiers.data ?? []}
          lockType={!!supplier}
          addressSlot={
            <FormField
              id="sup-address"
              label="Địa chỉ"
              required
              error={err('address')}
              className="sm:col-span-2"
              hint={
                regionId
                  ? 'Gợi ý chỉ trong khu vực đã chọn; không có thì nhập tay'
                  : 'Chưa chọn khu vực: chọn một gợi ý sẽ tự điền khu vực'
              }
            >
              <Controller
                control={form.control}
                name="address"
                render={({ field }) => (
                  <AddressAutocomplete
                    {...fieldA11y('sup-address', err('address'), true)}
                    value={field.value ?? ''}
                    onChange={(text) => {
                      field.onChange(text);
                      addressCountry.current = null; // gõ tay → không còn gắn với gợi ý
                    }}
                    onBlur={field.onBlur}
                    maxLength={255}
                    placeholder="Gõ để tìm địa chỉ, vd Bãi Cháy, Hạ Long"
                    scopeKey={regionId || 'all'}
                    fetchSuggestions={(q) => countryService.suggestAddresses(q, regionId || undefined)}
                    onPick={(option) => {
                      const nextCountryId = option.countryId ?? regionId;
                      addressCountry.current = option.countryId ?? null;
                      if (!regionId && option.countryId)
                        setValue('regionId', option.countryId, { shouldDirty: true, shouldValidate: true });
                      const matchedArea = matchAreaFromAddress(
                        `${option.label} ${option.description ?? ''}`,
                        areas.data ?? [],
                        nextCountryId || undefined,
                      );
                      if (matchedArea) {
                        setValue('areaId', matchedArea.id, { shouldDirty: true, shouldValidate: true });
                        const matchedRegion = inferVehicleRegionFromArea(
                          matchedArea.name,
                          vehicleRegions.data ?? [],
                        );
                        if (matchedRegion) {
                          setValue('vehicleRegionId', matchedRegion.id, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }
                      }
                    }}
                  />
                )}
              />
            </FormField>
          }
        />
        <FormField id="sup-tax" label="Mã số thuế" error={err('taxCode')} hint="10 số, chi nhánh thêm -3 số">
          <Input
            {...fieldA11y('sup-tax', err('taxCode'), true)}
            {...register('taxCode')}
            inputMode="numeric"
          />
        </FormField>
        <FormField id="sup-note" label="Ghi chú" error={err('note')} className="sm:col-span-2">
          <Textarea {...fieldA11y('sup-note', err('note'))} {...register('note')} rows={2} />
        </FormField>
      </div>
      {!supplier && <ContactFields form={form} />}
    </EditSheet>
  );
}
