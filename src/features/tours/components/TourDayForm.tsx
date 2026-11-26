import { lazy, Suspense, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useUnsavedGuard } from '@/features/price-sheets/hooks/use-unsaved-guard';
import { TourError, TourField, TourNotice } from './TourUi';
import { TourItemEditor } from './TourItemEditor';
import { AddTourServiceButton } from './AddTourServiceButton';
import { DayPlaceFields } from './DayPlaceFields';
import { defaultUnit } from '../utils/tour-items';
import { useTourMutation } from '../hooks/use-tours';
import type { TourDay, TourDayInput } from '../services/tours.types';
import s from './TourDayForm.module.css';

const TourResourcePicker = lazy(() =>
  import('./TourResourcePicker').then((module) => ({ default: module.TourResourcePicker })),
);

export function TourDayForm({
  tourId,
  day,
  startWithPicker = false,
  inline = false,
  onClose,
}: {
  tourId: string;
  day: TourDay;
  startWithPicker?: boolean;
  inline?: boolean;
  onClose: () => void;
}) {
  const mutation = useTourMutation(tourId);
  const [input, setInput] = useState<TourDayInput>(() => ({
    title: day.title ?? '',
    description: day.description,
    administrativeAreaId: day.administrativeAreaId,
    administrativeAreaIds: day.administrativeAreaIds ?? (day.administrativeAreaId ? [day.administrativeAreaId] : []),
    nights: day.nights,
    items: day.items.map(({ id, description, serviceCategory, quantity, unit, meals }) => ({
      id,
      description,
      serviceCategory,
      quantity,
      unit,
      meals,
    })),
  }));
  const [dirty, setDirty] = useState(false);
  const [picking, setPicking] = useState(startWithPicker);
  const [showEditor, setShowEditor] = useState(!inline || !startWithPicker);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const { guardDialog } = useUnsavedGuard({
    dirty: inline && dirty,
    busy: inline && mutation.isPending,
    what: 'lịch trình',
  });
  function change(patch: Partial<TourDayInput>) {
    setDirty(true);
    setInput((old) => ({ ...old, ...patch }));
  }
  useEffect(() => {
    if (inline || !dirty) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty, inline]);
  return (
    <>
      {showEditor && (
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(
              { kind: 'day', dayNumber: day.dayNumber, input },
              {
                onSuccess: () => {
                  setDirty(false);
                  onClose();
                },
              },
            );
          }}
        >
          <fieldset disabled={mutation.isPending} className={s.fieldset}>
            <div className={s.section}>
              <TourField label="Tuyến / tiêu đề ngày">
                <Input
                  maxLength={200}
                  value={input.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </TourField>
              <DayPlaceFields
                areaIds={
                  input.administrativeAreaIds ?? (input.administrativeAreaId ? [input.administrativeAreaId] : [])
                }
                nights={input.nights ?? 0}
                onChange={change}
              />
              <TourField label="Nội dung lịch trình">
                <Textarea
                  rows={5}
                  maxLength={20000}
                  value={input.description ?? ''}
                  onChange={(e) => change({ description: e.target.value || null })}
                  placeholder="Lịch trình di chuyển, tham quan và yêu cầu của ngày…"
                />
              </TourField>
            </div>
            <div className={s.section}>
              <h3>Dịch vụ dự kiến</h3>
              <TourItemEditor
                items={input.items}
                onChange={(items) => change({ items })}
                disabled={mutation.isPending}
                onChooseResource={(index) => {
                  setReplaceIndex(index);
                  setPicking(true);
                }}
              />
              <AddTourServiceButton
                disabled={mutation.isPending || input.items.length >= 100}
                onChooseSupplier={() => {
                  setReplaceIndex(null);
                  setPicking(true);
                }}
                onAddRequirement={() =>
                  change({
                    items: [
                      ...input.items,
                      {
                        description: '',
                        serviceCategory: 'ATTRACTION',
                        quantity: null,
                        unit: defaultUnit('ATTRACTION'),
                      },
                    ],
                  })
                }
              />
              <TourNotice>
                Nhập số lượng, đơn vị tính và số lần sử dụng cho từng đoàn khi lập báo giá.
              </TourNotice>
            </div>
            <TourError error={mutation.error} />
            <div className={s.actions}>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!dirty || window.confirm('Bạn có thay đổi chưa lưu. Rời trang?')) onClose();
                }}
              >
                Huỷ
              </Button>
              <Button type="submit">
                {mutation.isPending ? 'Đang lưu…' : `Lưu thay đổi ngày ${day.dayNumber}`}
              </Button>
            </div>
          </fieldset>
        </form>
      )}
      {picking && (
        <Suspense fallback={<p role="status">Đang tải bộ chọn NCC…</p>}>
          <TourResourcePicker
            dayNumber={day.dayNumber}
            close={() => {
              setPicking(false);
              if (!showEditor) onClose();
            }}
            capacity={replaceIndex === null ? 100 - input.items.length : 1}
            single={replaceIndex !== null}
            add={(items) => {
              change({
                items:
                  replaceIndex === null
                    ? [...input.items, ...items]
                    : input.items.map((old, index) =>
                        index === replaceIndex && items[0] ? { ...items[0], id: old.id } : old,
                      ),
              });
              setShowEditor(true);
              setPicking(false);
            }}
          />
        </Suspense>
      )}
      {guardDialog}
    </>
  );
}
