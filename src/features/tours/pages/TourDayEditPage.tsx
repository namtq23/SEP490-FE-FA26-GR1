import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TourError, TourField, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { TourItemEditor } from '../components/TourItemEditor';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isTourOwner } from '../utils/ownership';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { defaultUnit, hasItemErrors, validateTourItems } from '../utils/tour-items';
import type { TourDay, TourDayInput, TourDetail } from '../services/tours.types';
import s from './TourDayEditPage.module.css';
import { TourResourcePicker } from '../components/TourResourcePicker';

export function TourDayEditPage() {
  const { tourId = '', dayNumber = '' } = useParams();
  const query = useTour(tourId);
  const { user } = usePermissions();
  if (query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải lịch trình…</p>
      </TourPage>
    );
  if (query.error || !query.data)
    return (
      <TourPage>
        <TourError error={query.error} retry={() => void query.refetch()} />
      </TourPage>
    );
  const day = query.data.days.find((d) => d.dayNumber === Number(dayNumber));
  if (!day || query.data.status === 'ARCHIVED')
    return (
      <TourPage>
        <p>Ngày không tồn tại hoặc tour đã lưu trữ.</p>
      </TourPage>
    );
  if (!isTourOwner(query.data, user?.id)) return <NotOwnerNotice tour={query.data} />;
  return <DayForm key={day.id} tour={query.data} day={day} />;
}
function NotOwnerNotice({ tour }: { tour: TourDetail }) {
  return (
    <TourPage>
      <TourNotice>
        Tour mẫu này của {tour.createdByName}. Chỉ người tạo được sửa; bạn vẫn xem và tạo báo giá từ tour.
      </TourNotice>
      <Button variant="outline" asChild>
        <Link to={`/tours/${tour.id}`}>← Chi tiết tour</Link>
      </Button>
    </TourPage>
  );
}

function DayForm({ tour, day }: { tour: TourDetail; day: TourDay }) {
  const navigate = useNavigate();
  const mutation = useTourMutation(String(tour.id));
  const [input, setInput] = useState<TourDayInput>(() => ({
    title: day.title ?? '',
    description: day.description,
    items: day.items.map(({ id, description, serviceCategory, quantity, unit }) => ({
      id,
      description,
      serviceCategory,
      quantity,
      unit,
    })),
  }));
  const [dirty, setDirty] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const itemErrors = showErrors ? validateTourItems(input.items) : [];
  const invalid = hasItemErrors(itemErrors);
  const lockedIds = useMemo(
    () =>
      new Set(
        day.items
          .filter((i) =>
            [
              i.roomTypeId,
              i.vehicleRouteId,
              i.vehicleTypeId,
              i.visaServiceId,
              i.menuPackageId,
              i.ticketTypeId,
              i.servicePriceId,
            ].some((v) => v !== null),
          )
          .map((i) => i.id),
      ),
    [day.items],
  );
  const [params] = useSearchParams();
  const [picking, setPicking] = useState(params.get('pick') === 'supplier');
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  function change(patch: Partial<TourDayInput>) {
    setDirty(true);
    setInput((old) => ({ ...old, ...patch }));
  }
  useEffect(() => {
    const prevent = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  return (
    <TourPage>
      <TourHeading
        title={`Ngày ${day.dayNumber} · ${day.title || 'Soạn lịch trình'}`}
        description={`Đang sửa tour mẫu ${tour.code} · Chương trình dùng làm mẫu khi tạo báo giá mới.`}
      />
      <form
        className={s.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setShowErrors(true);
          if (hasItemErrors(validateTourItems(input.items))) return;
          mutation.mutate(
            { kind: 'day', dayNumber: day.dayNumber, input },
            {
              onSuccess: () => {
                setDirty(false);
                navigate(`/tours/${tour.id}`);
              },
            },
          );
        }}
      >
        <fieldset disabled={mutation.isPending} className={s.fieldset}>
          <TourPanel title="Thông tin ngày">
            <TourField label="Tuyến / tiêu đề ngày">
              <Input
                maxLength={200}
                value={input.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </TourField>
            <TourField label="Nội dung lịch trình">
              <Textarea
                rows={5}
                maxLength={20000}
                value={input.description ?? ''}
                onChange={(e) => change({ description: e.target.value || null })}
                placeholder="Lịch trình di chuyển, tham quan và yêu cầu của ngày…"
              />
            </TourField>
          </TourPanel>
          <TourPanel title="Địa điểm và dịch vụ dự kiến">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setReplaceIndex(null);
                setPicking(true);
              }}
            >
              Chọn / đổi dịch vụ NCC
            </Button>
            <TourItemEditor
              items={input.items}
              onChange={(items) => change({ items })}
              disabled={mutation.isPending}
              errors={itemErrors}
              lockedIds={lockedIds}
              onChooseResource={(index) => {
                setReplaceIndex(index);
                setPicking(true);
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={input.items.length >= 100}
              onClick={() =>
                change({
                  items: [
                    ...input.items,
                    {
                      description: '',
                      serviceCategory: 'ATTRACTION',
                      quantity: 1,
                      unit: defaultUnit('ATTRACTION'),
                    },
                  ],
                })
              }
            >
              + Thêm dịch vụ
            </Button>
            <TourNotice>
              Giữ icon ⠿ ở đầu dòng rồi kéo lên/xuống để đổi thứ tự. Ghi rõ địa điểm, loại dịch vụ và đơn vị.
              Giá sẽ được chọn trong bước báo giá. Quy tắc bữa ăn gồm trong phòng/gói chưa được tính tự động.
            </TourNotice>
          </TourPanel>
          {invalid && (
            <p role="alert" className={s.invalid}>
              Còn dòng dịch vụ chưa hợp lệ — sửa các ô báo đỏ rồi lưu lại.
            </p>
          )}
          <TourError error={mutation.error} />
          <div className={s.actions}>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!dirty || window.confirm('Bạn có thay đổi chưa lưu. Rời trang?'))
                  navigate(`/tours/${tour.id}`);
              }}
            >
              Huỷ / Quay lại
            </Button>
            <Button type="submit">
              {mutation.isPending ? 'Đang lưu…' : `Lưu thay đổi ngày ${day.dayNumber}`}
            </Button>
          </div>
        </fieldset>
      </form>
      <TourResourcePicker
        open={picking}
        close={() => setPicking(false)}
        capacity={replaceIndex === null ? 100 - input.items.length : 1}
        single={replaceIndex !== null}
        add={(items) =>
          change({
            items:
              replaceIndex === null
                ? [...input.items, ...items]
                : input.items.map((old, index) =>
                    index === replaceIndex && items[0] ? { ...items[0], id: old.id } : old,
                  ),
          })
        }
      />
    </TourPage>
  );
}
