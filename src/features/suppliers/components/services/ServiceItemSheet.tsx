import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { stripVietnameseMarks } from '@/lib/places';
import type { ServiceType } from '@/types/common';
import { useSaveServiceItem, useServiceItem } from '../../hooks/use-suppliers';
import type { ServiceItem } from '../../services/service-item.types';
import {
  emptyServiceItemValues,
  toServiceItemInput,
  toServiceItemValues,
} from '../../utils/service-item-convert';
import { SUPPLIERS_API } from '../../utils/api-mode';
import { serviceItemSchema, type ServiceItemFormValues } from '../../utils/service-item-schema';
import { SERVICE_SECTION } from './service-labels';
import { ServiceTypeFields } from './ServiceTypeFields';

interface ServiceItemSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId: string;
  supplierName: string;
  type: ServiceType;
  /** Sửa mục; bỏ trống = thêm mới (cuối danh sách). */
  item?: ServiceItem;
  nextSortOrder: number;
}

/** Form dịch vụ theo loại (EXPERIENCE › ServiceForm). Mục mới thành hàng mới trong ma trận giá của NCC. */
export function ServiceItemSheet({
  open,
  onOpenChange,
  supplierId,
  supplierName,
  type,
  item,
  nextSortOrder,
}: ServiceItemSheetProps) {
  const save = useSaveServiceItem();
  // Sửa: luôn lấy bản ghi mới nhất theo id (GET chi tiết), dòng danh sách chỉ dùng tạm khi đang tải.
  const detail = useServiceItem(open ? item?.id : undefined, type);
  const current = detail.data ?? item;
  const initial = current ? toServiceItemValues(current) : emptyServiceItemValues(type);
  const form = useForm<ServiceItemFormValues>({
    resolver: zodResolver(serviceItemSchema),
    mode: 'onTouched',
    defaultValues: initial,
  });
  const resetKey = `${item?.id ?? 'new'}:${detail.data ? 'detail' : 'row'}`;
  useResetOnOpen(form, open, initial, resetKey);
  const { register, formState, watch, setValue, getValues } = form;
  const err = (p: string) => errorAt(formState.errors, p);
  const labels = SERVICE_SECTION[type];

  // Hạng phòng chưa có "Tên tiếng Anh" riêng → tự điền bằng tên không dấu khi gõ, cho tới khi người
  // dùng tự sửa (BE chưa có dịch máy thật; đủ cho bản in EN tạm, vd "Phòng Hướng Biển" → "Phong Huong Bien").
  const autoEnRef = useRef('');
  const name = watch('name');
  useEffect(() => {
    autoEnRef.current = initial.nameEn ?? '';
  }, [resetKey, initial.nameEn]);
  useEffect(() => {
    if (type !== 'hotel') return;
    const current = getValues('nameEn');
    if (current !== '' && current !== autoEnRef.current) return;
    const next = stripVietnameseMarks(name).trim();
    autoEnRef.current = next;
    setValue('nameEn', next, { shouldDirty: next !== '' });
  }, [name, type, getValues, setValue]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      {
        id: item?.id,
        input: toServiceItemInput(values, {
          supplierId,
          sortOrder: current?.sortOrder ?? nextSortOrder,
          active: current?.active ?? true,
        }),
      },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={item ? `Sửa ${labels.noun}` : labels.add}
      description={supplierName}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="svc-name"
          label={`Tên ${labels.noun}`}
          required
          error={err('name')}
          className="sm:col-span-2"
        >
          <Input {...fieldA11y('svc-name', err('name'))} {...register('name')} autoComplete="off" />
        </FormField>
        <FormField
          id="svc-code"
          label="Mã dịch vụ"
          required={!SUPPLIERS_API}
          error={err('code')}
          hint={
            SUPPLIERS_API
              ? 'Hệ thống tự tạo — cơ sở dữ liệu chưa lưu mã riêng'
              : 'Dùng trong file Excel bảng giá'
          }
        >
          <Input
            {...fieldA11y('svc-code', err('code'), true)}
            {...register('code', { setValueAs: (v: string) => v.toUpperCase() })}
            className="font-mono uppercase"
            disabled={SUPPLIERS_API}
          />
        </FormField>
        <div className="hidden sm:block" />
        <ServiceTypeFields form={form} />
        {/* API thật: BE/DB chưa có cột tên EN/中文 cho dịch vụ khác hạng phòng (gói schema đợt 2) → khoá, không nhận rồi bỏ mất. */}
        <FormField
          id="svc-name-en"
          label="Tên tiếng Anh"
          error={err('nameEn')}
          hint={
            type === 'hotel'
              ? 'Tự điền từ tên không dấu khi gõ; sửa lại nếu cần'
              : SUPPLIERS_API
                ? 'Chưa lưu được — chờ cột tên EN'
                : 'Cho bản in EN; thiếu thì in tiếng Việt'
          }
        >
          <Input
            {...fieldA11y('svc-name-en', err('nameEn'), true)}
            {...register('nameEn')}
            lang="en"
            disabled={SUPPLIERS_API && type !== 'hotel'}
          />
        </FormField>
        <FormField
          id="svc-name-zh"
          label="Tên tiếng Trung"
          error={err('nameZh')}
          hint={
            type === 'hotel'
              ? 'Cho bản in 中文; chưa có dịch tự động, tự nhập'
              : SUPPLIERS_API
                ? 'Chưa lưu được — chờ cột tên 中文'
                : 'Cho bản in 中文'
          }
        >
          <Input
            {...fieldA11y('svc-name-zh', err('nameZh'), true)}
            {...register('nameZh')}
            lang="zh"
            disabled={SUPPLIERS_API && type !== 'hotel'}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
