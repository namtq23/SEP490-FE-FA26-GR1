import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { DatePicker } from '@/components/common/DatePicker';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Banner } from '@/components/common/Banner';
import { today } from '@/lib/clock';
import { isMock } from '@/lib/config';
import { useContract, useSaveContract } from '../../hooks/use-suppliers';
import { CONTRACT_KIND_LABELS } from '../../services/contract.types';
import type { ContractView } from '../../services/supplier-view.types';
import {
  CONTRACT_KINDS,
  contractSchema,
  toContractInput,
  toContractValues,
  type ContractFormValues,
} from '../../utils/contract-schema';
import { contractDaysLeft, contractStatus } from '../../utils/contract-status';
import { ContractFileField } from './ContractFileField';

/** API thật chưa lưu loại HĐ / đàm phán / file / ghi chú (BE-PRC-27): khoá các ô này để không nhập rồi mất. */
const API_LIMITED = !isMock('suppliers');

interface ContractSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId: string;
  supplierName: string;
  contract?: ContractView;
}

/** Form HĐ giá (EXPERIENCE › ContractForm): trạng thái tính từ ngày, xem trước ngay trong form. */
export function ContractSheet({
  open,
  onOpenChange,
  supplierId,
  supplierName,
  contract,
}: ContractSheetProps) {
  const save = useSaveContract();
  // Sửa: lấy bản ghi mới nhất theo id (GET chi tiết), dòng danh sách chỉ dùng tạm khi đang tải.
  const detail = useContract(open ? contract?.id : undefined);
  const current = detail.data ?? contract;
  const initial = toContractValues(current);
  const form = useForm<ContractFormValues>({
    resolver: zodResolver(contractSchema),
    mode: 'onTouched',
    defaultValues: initial,
  });
  useResetOnOpen(form, open, initial, `${contract?.id ?? 'new'}:${detail.data ? 'detail' : 'row'}`);
  const { register, control, formState, watch } = form;
  const err = (p: string) => errorAt(formState.errors, p);
  const [validFrom, validTo, negotiating] = watch(['validFrom', 'validTo', 'negotiating']);
  const preview =
    validTo && validFrom && validTo >= validFrom ? contractStatus({ negotiating, validTo }, today()) : null;

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: contract?.id, input: toContractInput(values, supplierId) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={contract ? `Sửa HĐ ${contract.code}` : 'Thêm hợp đồng giá'}
      description={supplierName}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {API_LIMITED && (
          <Banner
            variant="info"
            className="sm:col-span-2"
            title="Chỉ lưu số HĐ và hiệu lực"
            detail="Loại HĐ, đang đàm phán, file scan và ghi chú chưa có trong cơ sở dữ liệu (chờ BE-PRC-27)."
          />
        )}
        <FormField id="ct-code" label="Số HĐ" required error={err('code')} hint="vd STT-2026-01">
          <Input
            {...fieldA11y('ct-code', err('code'), true)}
            {...register('code', { setValueAs: (v: string) => v.toUpperCase() })}
            className="font-mono uppercase"
          />
        </FormField>
        <FormField id="ct-kind" label="Loại HĐ" required error={err('kind')}>
          <Controller
            control={control}
            name="kind"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={API_LIMITED}>
                <SelectTrigger ref={field.ref} className="w-full" {...fieldA11y('ct-kind', err('kind'))}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTRACT_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {CONTRACT_KIND_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField id="ct-from" label="Hiệu lực từ" required error={err('validFrom')}>
          <Controller
            control={control}
            name="validFrom"
            rules={{ deps: ['validTo'] }}
            render={({ field }) => (
              <DatePicker
                {...fieldA11y('ct-from', err('validFrom'))}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                className="w-full"
              />
            )}
          />
        </FormField>
        <FormField id="ct-to" label="Hiệu lực đến" required error={err('validTo')}>
          <Controller
            control={control}
            name="validTo"
            render={({ field }) => (
              <DatePicker
                {...fieldA11y('ct-to', err('validTo'))}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                className="w-full"
              />
            )}
          />
        </FormField>
        <div className="flex items-start gap-3 rounded-md border border-rule bg-sheet-2 px-3 py-2.5 sm:col-span-2">
          <Controller
            control={control}
            name="negotiating"
            render={({ field }) => (
              <Switch
                id="ct-neg"
                disabled={API_LIMITED}
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-describedby="ct-neg-hint"
              />
            )}
          />
          <div className="grid gap-0.5">
            <label htmlFor="ct-neg" className="text-table font-medium text-ink">
              Đang đàm phán
            </label>
            <p id="ct-neg-hint" className="text-caption text-ink-3">
              Bảng giá theo HĐ này chỉ lưu nháp, chưa gửi duyệt được.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-caption text-ink-2 sm:col-span-2" aria-live="polite">
          Trạng thái tính từ ngày:
          {preview ? (
            <StatusBadge
              entity="contract"
              status={preview}
              suffix={
                preview === 'expiring' ? `· còn ${contractDaysLeft({ validTo }, today())} ngày` : undefined
              }
            />
          ) : (
            <span className="text-ink-3">chọn đủ ngày hiệu lực</span>
          )}
        </div>
        <fieldset disabled={API_LIMITED} className="contents">
          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="file"
              render={({ field }) => <ContractFileField value={field.value} onChange={field.onChange} />}
            />
          </div>
          <FormField id="ct-note" label="Ghi chú" error={err('note')} className="sm:col-span-2">
            <Textarea {...fieldA11y('ct-note', err('note'))} {...register('note')} rows={2} />
          </FormField>
        </fieldset>
      </div>
    </EditSheet>
  );
}
