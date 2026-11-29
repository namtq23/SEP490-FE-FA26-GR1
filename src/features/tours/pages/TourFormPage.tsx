import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isTourOwner } from '../utils/ownership';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { useTourCrumb } from '../hooks/use-tour-crumb';
import { TourError, TourField, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { RequestPanelButton, RequestSplit } from '../components/RequestSplit';
import { useRequestPanel } from '../hooks/use-request-panel';
import type { TourDetail } from '../services/tours.types';
import { DayCountField } from '../components/DayCountField';
import { validateTourHeader } from '../utils/tour-header';
import s from './TourFormPage.module.css';

const DESCRIPTION_HINT = 'Nhập mô tả ngắn gọn về chương trình, điểm nổi bật hoặc lưu ý...';

export function TourFormPage() {
  const { tourId } = useParams();
  const query = useTour(tourId ?? '');
  useTourCrumb(query.data);
  const { user } = usePermissions();
  if (tourId && query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải chương trình…</p>
      </TourPage>
    );
  if (tourId && query.error)
    return (
      <TourPage>
        <TourError error={query.error} retry={() => void query.refetch()} />
      </TourPage>
    );
  if (query.data && !isTourOwner(query.data, user?.id)) return <NotOwnerNotice tour={query.data} />;
  return <TourForm key={tourId ?? 'new'} tour={query.data} />;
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

function TourForm({ tour }: { tour?: TourDetail }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Mở từ "Tạo chương trình từ yêu cầu" (UC-T02): điền sẵn tên và gắn tour với yêu cầu đối tác.
  const tourRequestId = tour ? null : Number(params.get('tourRequestId')) || null;
  const requestPanel = useRequestPanel(tour?.tourRequestId ?? tourRequestId);
  const mutation = useTourMutation(tour ? String(tour.id) : undefined);
  const [name, setName] = useState(tour?.name ?? params.get('name') ?? '');
  const [description, setDescription] = useState(tour?.description ?? '');
  const [daysText, setDaysText] = useState(String(tour?.durationDays ?? 3));
  const [titles, setTitles] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const back = tour ? `/tours/${tour.id}` : '/tours';
  const allErrors = validateTourHeader({ name, daysText, description });
  // Báo lỗi sau lần bấm Lưu đầu tiên; số ngày báo ngay vì sửa bằng tay dễ gõ sai.
  const errors = submitted ? allErrors : { days: daysText.trim() ? allErrors.days : undefined };
  const days = allErrors.days ? 0 : Number(daysText);
  // Đang gõ dở / sai số ngày: giữ danh sách theo số ngày hợp lệ gần nhất, không co lại.
  const lastValid = useRef(days || 3);
  if (days) lastValid.current = days;
  const shownDays = days || lastValid.current;
  // Giảm số ngày: tiêu đề đã gõ ở các ngày bị bỏ (tạo mới) hoặc ngày đã có nội dung (sửa) sẽ mất.
  const droppedTitles = !tour && days ? titles.slice(days).filter((t) => t?.trim()).length : 0;
  const droppedDays =
    tour && days
      ? tour.days
          .filter((d) => d.dayNumber > days && (d.title || d.description || d.items.length))
          .map((d) => d.dayNumber)
      : [];
  return (
    <TourPage>
      <TourHeading
        title={tour ? 'Sửa thông tin chương trình' : 'Tạo chương trình'}
        description={
          tour
            ? `${tour.code} · ${tour.name}`
            : 'Bước 1/2: thông tin chung và tiêu đề từng ngày. Bước 2: soạn dịch vụ từng ngày.'
        }
        actions={
          <>
            <RequestPanelButton panel={requestPanel} />
            <Button variant="outline" asChild>
              <Link to={back}>← {tour ? 'Chi tiết chương trình' : 'Danh sách chương trình'}</Link>
            </Button>
          </>
        }
      />
      <RequestSplit panel={requestPanel}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (Object.keys(allErrors).length || droppedDays.length) return;
            const input = { name: name.trim(), description: description.trim() || null, durationDays: days };
            mutation.mutate(
              tour
                ? { kind: 'header', input }
                : {
                    kind: 'create',
                    input: {
                      ...input,
                      dayTitles: Array.from({ length: days }, (_, i) => titles[i]?.trim() ?? ''),
                      tourRequestId,
                    },
                  },
              {
                // Tạo mới → soạn luôn ngày 1 (chương trình riêng); sửa thông tin → về chi tiết.
                onSuccess: (result) =>
                  navigate(tour ? `/tours/${result.id}` : `/tours/${result.id}/days/1/edit`),
              },
            );
          }}
          className={s.form}
        >
          <fieldset disabled={mutation.isPending} className={s.fieldset}>
            <TourPanel title="Thông tin cơ bản">
              {tourRequestId && (
                <TourNotice>
                  Đang lập chương trình từ{' '}
                  <Link to={`/tour-requests/${tourRequestId}`}>yêu cầu tour #{tourRequestId}</Link>. Chương
                  trình sau khi tạo sẽ được gắn với yêu cầu này.
                </TourNotice>
              )}
              <TourField label="Tên chương trình *">
                <Input
                  autoFocus={!tour}
                  maxLength={255}
                  value={name}
                  aria-invalid={!!errors.name || undefined}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên chương trình"
                />
              </TourField>
              {errors.name && (
                <p role="alert" className={s.error}>
                  {errors.name}
                </p>
              )}
              <DayCountField value={daysText} onChange={setDaysText} error={errors.days} />
              {droppedTitles > 0 && (
                <p className={s.warn}>
                  {droppedTitles} tiêu đề đã nhập ở ngày {days + 1} trở đi sẽ không được lưu.
                </p>
              )}
              {droppedDays.length > 0 && (
                <p role="alert" className={s.error}>
                  Ngày {droppedDays.join(', ')} còn tiêu đề / nội dung / dịch vụ. Xoá nội dung các ngày đó
                  trong màn soạn ngày trước khi giảm xuống {days} ngày.
                </p>
              )}
              <TourField label={`Mô tả chương trình (${description.length}/2000)`}>
                <Textarea
                  className={s.description}
                  maxLength={2000}
                  value={description}
                  aria-invalid={!!errors.description || undefined}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={DESCRIPTION_HINT}
                />
              </TourField>
            </TourPanel>
            {!tour && (
              <TourPanel title="Tiêu đề từng ngày">
                <TourNotice>
                  Không bắt buộc ngay — có thể đặt sau ở màn soạn ngày. Chương trình mới là{' '}
                  <strong>chương trình riêng</strong> (chỉ bạn thấy), dùng tạo báo giá được ngay; chia sẻ cho
                  cả phòng khi muốn dùng lại.
                </TourNotice>
                <ol className={s.days}>
                  {Array.from({ length: shownDays }, (_, i) => (
                    <li key={i}>
                      <span className={s.dayNo}>Ngày {i + 1}</span>
                      <Input
                        aria-label={`Tiêu đề ngày ${i + 1}`}
                        maxLength={200}
                        placeholder="Tuyến / tiêu đề ngày"
                        value={titles[i] ?? ''}
                        onChange={(e) =>
                          setTitles((old) => {
                            const next = [...old];
                            next[i] = e.target.value;
                            return next;
                          })
                        }
                      />
                    </li>
                  ))}
                </ol>
              </TourPanel>
            )}
            {submitted && Object.keys(allErrors).length > 0 && (
              <p role="alert" className={s.error}>
                Còn ô chưa hợp lệ — sửa các ô báo đỏ rồi lưu lại.
              </p>
            )}
            <TourError error={mutation.error} />
            <div className={s.actions}>
              <Button variant="outline" asChild>
                <Link to={back}>Huỷ</Link>
              </Button>
              <Button type="submit">
                {mutation.isPending
                  ? 'Đang lưu…'
                  : tour
                    ? 'Lưu thông tin chương trình'
                    : 'Tạo chương trình & soạn ngày 1 →'}
              </Button>
            </div>
          </fieldset>
        </form>
      </RequestSplit>
    </TourPage>
  );
}
