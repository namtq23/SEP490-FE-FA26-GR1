import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Region } from '@/features/settings/services/catalog.types';
import type { QuotationDay } from '../../services/quotation.types';

const schema = z.object({
  title: z.string().trim().max(80, 'Tên ngày tối đa 80 ký tự'),
  regionId: z.string(),
  note: z.string().trim().max(300, 'Ghi chú tối đa 300 ký tự'),
});
type Values = z.infer<typeof schema>;
const NONE = 'none';

interface DayDialogProps {
  day: QuotationDay | null;
  regions: Region[];
  onOpenChange: (open: boolean) => void;
  onSave: (day: QuotationDay) => void;
}

/** Sửa ngày: tên (vd "Hà Nội – Hạ Long"), khu vực (lọc ngăn Kho giá, minh hoạ) và ghi chú in kèm. */
export function DayDialog({ day, regions, onOpenChange, onSave }: DayDialogProps) {
  return (
    <Dialog open={!!day} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {day && (
          <DayForm
            key={day.dayNo}
            day={day}
            regions={regions}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DayForm({
  day,
  regions,
  onSave,
  onClose,
}: {
  day: QuotationDay;
  regions: Region[];
  onSave: (d: QuotationDay) => void;
  onClose: () => void;
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: day.title, regionId: day.regionId ?? NONE, note: day.note ?? '' },
  });
  const errors = form.formState.errors;
  const submit = form.handleSubmit((v) => {
    onSave({
      dayNo: day.dayNo,
      title: v.title,
      regionId: v.regionId === NONE ? undefined : v.regionId,
      note: v.note || undefined,
    });
    onClose();
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle className="font-serif text-section">Sửa Ngày {day.dayNo}</DialogTitle>
      </DialogHeader>
      <FormField
        id="day-title"
        label="Tên ngày"
        error={errors.title?.message}
        hint="Vd: Hà Nội – Hạ Long (điểm nghỉ đêm đặt cuối)"
      >
        <Input {...form.register('title')} {...fieldA11y('day-title', errors.title?.message, true)} />
      </FormField>
      <FormField id="day-region" label="Khu vực" hint="Ngăn Kho giá lọc sẵn theo khu vực này">
        <Controller
          control={form.control}
          name="regionId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="day-region" className="w-full" aria-describedby="day-region-hint">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Không lọc theo khu vực</SelectItem>
                {regions.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      <FormField
        id="day-note"
        label="Ghi chú in kèm"
        error={errors.note?.message}
        hint="In dưới lịch trình của ngày (tiếng Việt)"
      >
        <Textarea
          rows={3}
          {...form.register('note')}
          {...fieldA11y('day-note', errors.note?.message, true)}
        />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
        <Button type="submit">Lưu ngày</Button>
      </DialogFooter>
    </form>
  );
}
