import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, TriangleAlert } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { QUOTE_SERVICE_TYPES } from '@/features/tours/services/tours.types';
import type { ManualItemInput } from '../../services/quotation.types';
import { MealPicker } from '@/features/tours/components/MealPicker';
import { backendCategory } from '../../services/quotation-builder.adapter';
import { manualItemSchema, toManualInput, type ManualItemValues } from '../../utils/manual-item-schema';

interface ManualItemFormProps {
  dayNo: number;
  persons: number;
  onBack: () => void;
  onSubmit: (input: ManualItemInput) => Promise<unknown>;
  /** Ô "Phương án khách sạn" — báo giá có tab phương án (#176) thì ẩn: dịch vụ vào phương án đang mở. */
  showOption?: boolean;
}

/** "Thêm dòng nhập tay" trong ngăn: giá ước tính hoặc đang hỏi NCC → dòng bị gắn cờ nguồn rủi ro. */
export function ManualItemForm({ dayNo, persons, onBack, onSubmit, showOption = true }: ManualItemFormProps) {
  const form = useForm<ManualItemValues>({
    resolver: zodResolver(manualItemSchema),
    defaultValues: {
      serviceType: 'restaurant',
      source: 'estimate',
      supplierName: '',
      serviceName: '',
      currency: 'USD',
      net: '',
      quantity: String(persons),
      hotelOption: 'A',
      meals: [],
    },
  });
  const e = form.formState.errors;
  const type = form.watch('serviceType');
  const submit = form.handleSubmit((v) => onSubmit(toManualInput(v, dayNo)));

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft aria-hidden /> Quay lại Kho giá
      </Button>
      <p className="banner" data-variant="warning" data-compact="">
        <TriangleAlert aria-hidden className="banner__icon size-4 shrink-0" />
        <span className="text-caption">
          Dòng nhập tay luôn bị gắn cờ nguồn giá rủi ro và hiện trong cảnh báo trước khi gửi.
        </span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="m-type" label="Loại dịch vụ" required>
          <Controller
            control={form.control}
            name="serviceType"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  form.setValue(
                    'quantity',
                    String(v === 'hotel' ? Math.ceil(persons / 2) : v === 'vehicle' ? 1 : persons),
                  );
                }}
              >
                <SelectTrigger id="m-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUOTE_SERVICE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {SERVICE_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField id="m-source" label="Nguồn giá" required>
          <Controller
            control={form.control}
            name="source"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className="flex h-8 items-center gap-4"
                aria-label="Nguồn giá"
              >
                <Label className="inline-flex items-center gap-2 font-normal">
                  <RadioGroupItem value="estimate" /> Ước tính
                </Label>
                <Label className="inline-flex items-center gap-2 font-normal">
                  <RadioGroupItem value="pending_supplier" /> Đang hỏi NCC
                </Label>
              </RadioGroup>
            )}
          />
        </FormField>
        <FormField id="m-supplier" label="Nhà cung cấp" required error={e.supplierName?.message}>
          <Input {...form.register('supplierName')} {...fieldA11y('m-supplier', e.supplierName?.message)} />
        </FormField>
        <FormField id="m-service" label="Dịch vụ" required error={e.serviceName?.message}>
          <Input {...form.register('serviceName')} {...fieldA11y('m-service', e.serviceName?.message)} />
        </FormField>
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <FormField id="m-net" label="Giá NET" required error={e.net?.message}>
            <Input inputMode="decimal" {...form.register('net')} {...fieldA11y('m-net', e.net?.message)} />
          </FormField>
          <FormField id="m-currency" label="Tiền tệ">
            <Controller
              control={form.control}
              name="currency"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="m-currency" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VND">₫ VND</SelectItem>
                    <SelectItem value="USD">US$</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>
        <FormField
          id="m-qty"
          label={type === 'hotel' ? 'Số phòng' : 'Số lượng'}
          required
          error={e.quantity?.message}
        >
          <Input
            inputMode="numeric"
            {...form.register('quantity')}
            {...fieldA11y('m-qty', e.quantity?.message)}
          />
        </FormField>
        {(type === 'restaurant' || type === 'hotel') && (
          <div className="col-span-full">
            <Controller
              control={form.control}
              name="meals"
              render={({ field }) => (
                <MealPicker
                  category={backendCategory[type]}
                  meals={field.value}
                  disabled={form.formState.isSubmitting}
                  index={1}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        )}
        {type === 'hotel' && showOption && (
          <FormField id="m-option" label="Phương án khách sạn">
            <Controller
              control={form.control}
              name="hotelOption"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="m-option" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['A', 'B', 'C'] as const).map((c) => (
                      <SelectItem key={c} value={c}>
                        Phương án {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        )}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          Thêm dòng vào Ngày {dayNo}
        </Button>
      </div>
    </form>
  );
}
