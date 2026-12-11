import { zodResolver } from '@hookform/resolvers/zod';
import { MapPinned, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { checkAreaName, normalizeAreaName } from './area-name';
import {
  useAreas,
  useCountryOptions,
  useCreateArea,
  useSaveVisaExemption,
} from '../../hooks/use-visa-exemptions';
import {
  DOCUMENT_TYPE_LABELS,
  type VisaDocumentType,
  type VisaExemptionItem,
} from '../../services/visa-exemptions.api';
import {
  ALL_NATIONALITIES,
  toVisaExemptionInput,
  visaExemptionFormValues,
  visaExemptionSchema,
  type VisaExemptionFormOutput,
  type VisaExemptionFormValues,
} from './visa-exemption-form';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exemption?: VisaExemptionItem;
}

/** Sheet thêm/sửa khu vực miễn visa. Khi sửa không đổi được khu vực và quốc tịch (xoá rồi thêm lại). */
export function VisaExemptionSheet({ open, onOpenChange, exemption }: Props) {
  const form = useForm<VisaExemptionFormValues, unknown, VisaExemptionFormOutput>({
    resolver: zodResolver(visaExemptionSchema),
    defaultValues: visaExemptionFormValues(exemption),
    mode: 'onTouched',
  });
  const save = useSaveVisaExemption();
  const areas = useAreas();
  const countries = useCountryOptions();
  const createArea = useCreateArea();
  const [newArea, setNewArea] = useState({ countryId: '', name: '' });
  const { errors, isDirty } = form.formState;
  const editing = !!exemption;
  const areaCheck = checkAreaName(newArea.name, newArea.countryId, areas.data ?? []);

  useEffect(() => {
    if (open) {
      form.reset(visaExemptionFormValues(exemption));
      setNewArea({ countryId: '', name: '' });
    }
  }, [open, exemption, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: exemption?.id, input: toVisaExemptionInput(values) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  const addArea = () =>
    createArea.mutate(
      { countryId: newArea.countryId, name: normalizeAreaName(newArea.name) },
      {
        onSuccess: (area) => {
          form.setValue('administrativeAreaId', area.id, { shouldDirty: true, shouldValidate: true });
          setNewArea((a) => ({ ...a, name: '' }));
        },
      },
    );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={exemption ? `Sửa miễn visa ${exemption.administrativeAreaName}` : 'Thêm khu vực miễn visa'}
      description="Khách thuộc quốc tịch này, dùng loại giấy tờ này, vào khu vực này không cần visa."
      icon={MapPinned}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          labelStyle="caps"
          id="ex-nationality"
          label="Quốc tịch khách"
          required
          error={errors.nationalityCountryId?.message}
          hint="Chọn Mọi quốc tịch nếu khu vực miễn visa cho mọi khách (vd Phú Quốc)."
        >
          <Controller
            control={form.control}
            name="nationalityCountryId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={editing}>
                <SelectTrigger
                  className="w-full"
                  {...fieldA11y('ex-nationality', errors.nationalityCountryId?.message)}
                >
                  <SelectValue placeholder="Chọn quốc tịch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_NATIONALITIES}>Mọi quốc tịch</SelectItem>
                  {(countries.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="ex-document"
          label="Loại giấy tờ"
          required
          error={errors.documentType?.message}
        >
          <Controller
            control={form.control}
            name="documentType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="ex-document" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(DOCUMENT_TYPE_LABELS) as VisaDocumentType[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {DOCUMENT_TYPE_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="ex-area"
          label="Khu vực được miễn"
          required
          error={errors.administrativeAreaId?.message}
          className="sm:col-span-2"
        >
          <Controller
            control={form.control}
            name="administrativeAreaId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={editing}>
                <SelectTrigger
                  className="w-full"
                  {...fieldA11y('ex-area', errors.administrativeAreaId?.message)}
                >
                  <SelectValue placeholder="Chọn khu vực" />
                </SelectTrigger>
                <SelectContent>
                  {(areas.data ?? []).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} · {a.countryName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        {!editing && (
          <fieldset className="grid gap-2 rounded-md border border-rule p-3 sm:col-span-2">
            <legend className="px-1 text-caption text-ink-3">
              Chưa có khu vực trong danh sách? Thêm mới
            </legend>
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Select
                value={newArea.countryId}
                onValueChange={(v) => setNewArea((a) => ({ ...a, countryId: v }))}
              >
                <SelectTrigger aria-label="Quốc gia của khu vực mới" className="w-full">
                  <SelectValue placeholder="Quốc gia" />
                </SelectTrigger>
                <SelectContent>
                  {(countries.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                aria-label="Tên khu vực mới"
                placeholder="vd Quảng Ninh"
                value={newArea.name}
                onChange={(e) => setNewArea((a) => ({ ...a, name: e.target.value }))}
              />
              <Button
                type="button"
                variant="outline"
                disabled={
                  !newArea.countryId ||
                  !normalizeAreaName(newArea.name) ||
                  !!areaCheck.error ||
                  createArea.isPending
                }
                onClick={addArea}
              >
                <Plus aria-hidden /> Thêm khu vực
              </Button>
            </div>
            {areaCheck.error && (
              <p role="alert" className="text-caption text-danger">
                {areaCheck.error}
                {areaCheck.duplicate && (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="text-primary underline"
                      onClick={() => {
                        form.setValue('administrativeAreaId', areaCheck.duplicate!.id, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                        setNewArea((a) => ({ ...a, name: '' }));
                      }}
                    >
                      Chọn khu vực này
                    </button>
                  </>
                )}
              </p>
            )}
            {!areaCheck.error && areaCheck.warning && (
              <p className="text-caption text-ink-3">{areaCheck.warning}</p>
            )}
          </fieldset>
        )}
        <FormField
          labelStyle="caps"
          id="ex-days"
          label="Số ngày lưu trú tối đa"
          error={errors.maxStayDays?.message}
        >
          <Input
            {...fieldA11y('ex-days', errors.maxStayDays?.message)}
            {...form.register('maxStayDays')}
            inputMode="numeric"
            placeholder="vd 15"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="ex-note"
          label="Ghi chú"
          error={errors.note?.message}
          className="sm:col-span-2"
        >
          <Textarea {...fieldA11y('ex-note', errors.note?.message)} {...form.register('note')} rows={2} />
        </FormField>
      </div>
    </EditSheet>
  );
}
