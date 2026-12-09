import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TourError, TourField, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { TourItemEditor } from '../components/TourItemEditor';
import { AddTourServiceButton } from '../components/AddTourServiceButton';
import { DayPlaceFields } from '../components/DayPlaceFields';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isTourOwner } from '../utils/ownership';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { defaultUnit, hasItemErrors, validateTourItems } from '../utils/tour-items';
import type { TourDay, TourDayInput, TourDetail } from '../services/tours.types';
import s from './TourDayEditPage.module.css';
import { TourResourcePicker } from '../components/TourResourcePicker';
import { DayTabs } from '../components/DayTabs';
import { RequestPanelButton, RequestSplit } from '../components/RequestSplit';
import { useRequestPanel } from '../hooks/use-request-panel';
import { useTourCrumb } from '../hooks/use-tour-crumb';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';

export function TourDayEditPage() {
  const { tourId = '', dayNumber = '' } = useParams();
  const query = useTour(tourId);
  const { user } = usePermissions();
  useTourCrumb(query.data);
  useBreadcrumbLabel(query.data ? `Ngày ${dayNumber} / ${query.data.durationDays}` : null);
  if (query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải chương trình…</p>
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
        <p>Ngày không tồn tại hoặc chương trình đã lưu trữ.</p>
      </TourPage>
    );
  if (!isTourOwner(query.data, user?.id)) return <NotOwnerNotice tour={query.data} />;
  // Khoá theo cả nội dung: đổi thứ tự / xoá ngày chuyển nội dung giữa các dòng ngày, form phải nạp lại.
  const contentKey = `${day.id}:${day.title ?? ''}:${day.administrativeAreaId ?? ''}:${day.nights}:${day.items.map((i) => i.id).join(',')}`;
  return <DayForm key={contentKey} tour={query.data} day={day} />;
}
function NotOwnerNotice({ tour }: { tour: TourDetail }) {
  return (
    <TourPage>
      <TourNotice>
        Chương trình này của {tour.createdByName}. Chỉ người tạo được sửa; bạn vẫn xem và tạo báo giá từ
        chương trình này.
      </TourNotice>
      <Button variant="outline" asChild>
        <Link to={`/tours/${tour.id}`}>← Chi tiết chương trình</Link>
      </Button>
    </TourPage>
  );
}

function DayForm({ tour, day }: { tour: TourDetail; day: TourDay }) {
  const navigate = useNavigate();
  const requestPanel = useRequestPanel(tour.tourRequestId);
  const mutation = useTourMutation(String(tour.id));
  const [input, setInput] = useState<TourDayInput>(() => ({
    title: day.title ?? '',
    description: day.description,
    administrativeAreaIds: day.administrativeAreaIds ??
      (day.administrativeAreaId ? [day.administrativeAreaId] : []),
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
  const total = tour.days.length;
  const save = useCallback(
    (then: () => void) => {
      setShowErrors(true);
      if (hasItemErrors(validateTourItems(input.items))) return;
      mutation.mutate(
        { kind: 'day', dayNumber: day.dayNumber, input },
        {
          onSuccess: () => {
            setDirty(false);
            then();
          },
        },
      );
    },
    [day.dayNumber, input, mutation],
  );
  /** Chuyển ngày: chưa sửa → chuyển ngay; đã sửa → lưu rồi chuyển; còn lỗi → hỏi bỏ thay đổi. */
  const goTo = useCallback(
    (target: number) => {
      const path = `/tours/${tour.id}/days/${target}/edit`;
      if (!dirty) return navigate(path);
      if (hasItemErrors(validateTourItems(input.items))) {
        setShowErrors(true);
        if (window.confirm(`Ngày ${day.dayNumber} còn ô chưa hợp lệ. Bỏ thay đổi và sang ngày ${target}?`))
          navigate(path);
        return;
      }
      save(() => {
        toast.success(`Đã lưu ngày ${day.dayNumber}`);
        navigate(path);
      });
    },
    [day.dayNumber, dirty, input.items, navigate, save, tour.id],
  );
  /** Đổi số ngày ngay tại màn soạn ngày (lưu ngày đang sửa trước nếu có thay đổi). */
  const resize = useTourMutation(String(tour.id));
  const [confirmDelete, setConfirmDelete] = useState<TourDay | null>(null);
  /** Xoá ngày: lưu ngày đang sửa trước (nếu xoá ngày khác), xong chuyển tới đúng ngày còn lại. */
  function removeDay(target: number) {
    const run = () =>
      resize.mutate(
        { kind: 'removeDay', dayNumber: target },
        {
          onSuccess: () => {
            setConfirmDelete(null);
            setDirty(false);
            toast.success(`Đã xoá ngày ${target}.`);
            const current = day.dayNumber;
            const next =
              target === current ? Math.min(current, total - 1) : current > target ? current - 1 : current;
            navigate(`/tours/${tour.id}/days/${next}/edit`, { replace: true });
          },
          onError: (e) => toast.error(e.message),
        },
      );
    if (dirty && target !== day.dayNumber) save(run);
    else run();
  }
  /** Đổi vị trí ngày từ thanh ngày; ngày đang sửa đi theo nội dung của nó. */
  function reorder(order: number[]) {
    const run = () =>
      resize.mutate(
        { kind: 'order', order },
        {
          onSuccess: () => {
            const moved = order.indexOf(day.dayNumber) + 1;
            toast.success('Đã đổi thứ tự ngày.');
            if (moved !== day.dayNumber) navigate(`/tours/${tour.id}/days/${moved}/edit`, { replace: true });
          },
          onError: (e) => toast.error(e.message),
        },
      );
    if (dirty) save(run);
    else run();
  }
  function resizeTo(next: number) {
    const run = () =>
      resize.mutate(
        {
          kind: 'header',
          input: { name: tour.name, description: tour.description, durationDays: next },
        },
        {
          onSuccess: () => {
            toast.success(next > total ? `Đã thêm ngày ${next}.` : `Đã bỏ ngày ${total}.`);
            if (next > total) navigate(`/tours/${tour.id}/days/${next}/edit`);
            else if (day.dayNumber > next) navigate(`/tours/${tour.id}/days/${next}/edit`);
          },
          onError: (e) => toast.error(e.message),
        },
      );
    if (dirty) save(run);
    else run();
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      const target = day.dayNumber + (e.key === 'ArrowLeft' ? -1 : 1);
      if (target < 1 || target > total) return;
      e.preventDefault();
      goTo(target);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [day.dayNumber, goTo, total]);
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
        title={`Ngày ${day.dayNumber} / ${total} · ${day.title || 'Soạn lịch trình'}`}
        description={`${tour.code} · ${tour.name} — chọn ngày ở thanh dưới để soạn tiếp, không cần quay ra.`}
        actions={
          <>
            <RequestPanelButton panel={requestPanel} />
            <Button variant="outline" asChild>
              <Link to={`/tours/${tour.id}/edit`}>Sửa thông tin chương trình</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to={`/tours/${tour.id}`}>Xem toàn bộ chương trình</Link>
            </Button>
          </>
        }
      />
      <DayTabs
        days={tour.days}
        current={day.dayNumber}
        dirty={dirty}
        onSelect={goTo}
        busy={resize.isPending || mutation.isPending}
        onAdd={() => resizeTo(total + 1)}
        onDelete={setConfirmDelete}
        onReorder={reorder}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(o) => !resize.isPending && !o && setConfirmDelete(null)}
        title={
          confirmDelete
            ? `Xoá ngày ${confirmDelete.dayNumber}${confirmDelete.title ? ` · ${confirmDelete.title}` : ''}?`
            : ''
        }
        description={
          confirmDelete
            ? [
                confirmDelete.items.length
                  ? `Xoá cả ${confirmDelete.items.length} dịch vụ và nội dung của ngày này.`
                  : 'Ngày này chưa có dịch vụ.',
                confirmDelete.dayNumber < total
                  ? `Các ngày sau dồn lên (ngày ${confirmDelete.dayNumber + 1} thành ngày ${confirmDelete.dayNumber}); chương trình còn ${total - 1} ngày.`
                  : `Chương trình còn ${total - 1} ngày.`,
                confirmDelete.dayNumber === day.dayNumber && dirty
                  ? 'Thay đổi chưa lưu của ngày này cũng bị bỏ.'
                  : '',
                'Không khôi phục được.',
              ]
                .filter(Boolean)
                .join(' ')
            : ''
        }
        confirmLabel={resize.isPending ? 'Đang xoá…' : 'Xoá ngày'}
        destructive
        pending={resize.isPending}
        onConfirm={() => confirmDelete && removeDay(confirmDelete.dayNumber)}
      />
      <RequestSplit panel={requestPanel} highlightDay={day.dayNumber}>
        <form
          className={s.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(() => toast.success(`Đã lưu ngày ${day.dayNumber}`));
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
              <DayPlaceFields
                areaIds={
                  input.administrativeAreaIds ??
                  (input.administrativeAreaId ? [input.administrativeAreaId] : [])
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
            </TourPanel>
            <TourPanel title="Địa điểm và dịch vụ dự kiến">
              <TourItemEditor
                items={input.items}
                onChange={(items) => change({ items })}
                disabled={mutation.isPending}
                errors={itemErrors}
                lockedIds={lockedIds}
                reviewUnlinked={tour.tourRequestId !== null && tour.tourRequestId !== undefined}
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
                Giữ icon ⠿ ở đầu dòng rồi kéo lên/xuống để đổi thứ tự. Ghi rõ địa điểm, loại dịch vụ và cách
                tính giá; số lượng nhập theo từng đoàn khi báo giá. Giá sẽ được chọn trong bước báo giá. Quy
                tắc bữa ăn gồm trong phòng/gói chưa được tính tự động.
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
                disabled={day.dayNumber <= 1}
                onClick={() => goTo(day.dayNumber - 1)}
                title="Alt + ←"
              >
                ← Ngày {Math.max(day.dayNumber - 1, 1)}
              </Button>
              <Button type="submit" variant={dirty ? 'default' : 'outline'}>
                {mutation.isPending ? 'Đang lưu…' : dirty ? `Lưu ngày ${day.dayNumber}` : 'Đã lưu'}
              </Button>
              <span className={s.spacer} />
              {day.dayNumber < total ? (
                <Button type="button" onClick={() => goTo(day.dayNumber + 1)} title="Alt + →">
                  {dirty ? 'Lưu & sang' : 'Sang'} ngày {day.dayNumber + 1} →
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() =>
                    dirty ? save(() => navigate(`/tours/${tour.id}`)) : navigate(`/tours/${tour.id}`)
                  }
                >
                  {tour.tourRequestId
                    ? dirty ? 'Lưu & hoàn tất rà soát' : 'Hoàn tất rà soát'
                    : dirty ? 'Lưu & xem chương trình' : 'Xong — xem chương trình'}
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </RequestSplit>
      {picking && (
        <TourResourcePicker
          dayNumber={day.dayNumber}
          close={() => setPicking(false)}
          capacity={replaceIndex === null ? 100 - input.items.length : 1}
          single={replaceIndex !== null}
          add={(picked) => {
            // Tour mẫu không giữ số lượng — nhập theo từng đoàn khi báo giá.
            const items = picked.map((item) => ({ ...item, quantity: null }));
            change({
              items:
                replaceIndex === null
                  ? [...input.items, ...items]
                  : input.items.map((old, index) =>
                      index === replaceIndex && items[0]
                        ? {
                            ...items[0],
                            id: old.id,
                            ...(items[0].serviceCategory === old.serviceCategory && old.meals?.length
                              ? { meals: old.meals }
                              : {}),
                          }
                        : old,
                    ),
            });
            setPicking(false);
          }}
        />
      )}
    </TourPage>
  );
}
