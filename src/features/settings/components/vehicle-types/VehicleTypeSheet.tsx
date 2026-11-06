import { zodResolver } from '@hookform/resolvers/zod';
import { Bus } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { useCreateVehicleType, useUpdateVehicleType } from '@/features/suppliers/hooks/use-transport';
import type { VehicleType } from '@/features/suppliers/services/transport.api';
import {
  vehicleTypeSchema,
  type VehicleTypeFormOutput,
  type VehicleTypeFormValues,
} from './vehicle-type-schema';

interface VehicleTypeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleType?: VehicleType;
}

export function VehicleTypeSheet({ open, onOpenChange, vehicleType }: VehicleTypeSheetProps) {
  const form = useForm<VehicleTypeFormValues, unknown, VehicleTypeFormOutput>({
    resolver: zodResolver(vehicleTypeSchema),
    defaultValues: {
      name: vehicleType?.name ?? '',
      seatCapacity: vehicleType?.seatCapacity ?? 16,
    },
    mode: 'onTouched',
  });

  const create = useCreateVehicleType();
  const update = useUpdateVehicleType();
  const isPending = create.isPending || update.isPending;
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) {
      form.reset({
        name: vehicleType?.name ?? '',
        seatCapacity: vehicleType?.seatCapacity ?? 16,
      });
    }
  }, [open, vehicleType, form]);

  const submit = form.handleSubmit((values) => {
    if (vehicleType) {
      update.mutate(
        { id: vehicleType.id, input: values },
        { onSuccess: () => onOpenChange(false) },
      );
    } else {
      create.mutate(values, { onSuccess: () => onOpenChange(false) });
    }
  });

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={vehicleType ? `Sửa loại xe: ${vehicleType.name}` : 'Thêm loại xe'}
      description="Loại xe dùng để định giá trong bảng giá dịch vụ vận chuyển."
      icon={Bus}
      dirty={isDirty}
      onSubmit={submit}
      submitting={isPending}
      size="narrow"
    >
      <div className="flex flex-col gap-4 py-2">
        <FormField id="vt-name" label="Tên loại xe" required error={errors.name?.message}>
          <Input
            {...fieldA11y('vt-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="vd Xe 29 chỗ Thaco"
            autoComplete="off"
          />
        </FormField>
        <FormField
          id="vt-seatCapacity"
          label="Số chỗ ngồi"
          required
          error={errors.seatCapacity?.message}
        >
          <Controller
            control={form.control}
            name="seatCapacity"
            render={({ field }) => (
              // Chỉ nhận chữ số: không gõ/dán được số âm ("-2") hay ký tự lạ; 1–50 kiểm ở schema.
              <Input
                type="number"
                min={1}
                max={50}
                step={1}
                inputMode="numeric"
                {...fieldA11y('vt-seatCapacity', errors.seatCapacity?.message)}
                ref={field.ref}
                name={field.name}
                value={field.value === undefined || field.value === null ? '' : String(field.value)}
                onBlur={field.onBlur}
                onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ''))}
                placeholder="vd 29"
              />
            )}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
