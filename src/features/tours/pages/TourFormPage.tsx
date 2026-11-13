import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isTourOwner } from '../utils/ownership';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { TourError, TourField, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import type { TourDetail } from '../services/tours.types';
import s from './TourFormPage.module.css';

export function TourFormPage() {
  const { tourId } = useParams();
  const query = useTour(tourId ?? '');
  const { user } = usePermissions();
  if (tourId && query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải tour…</p>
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
        Tour mẫu này của {tour.createdByName}. Chỉ người tạo được sửa; bạn vẫn xem và tạo báo giá từ tour.
      </TourNotice>
      <Button variant="outline" asChild>
        <Link to={`/tours/${tour.id}`}>← Chi tiết tour</Link>
      </Button>
    </TourPage>
  );
}

function TourForm({ tour }: { tour?: TourDetail }) {
  const navigate = useNavigate();
  const mutation = useTourMutation(tour ? String(tour.id) : undefined);
  const [name, setName] = useState(tour?.name ?? '');
  const [days, setDays] = useState(tour?.durationDays ?? 5);
  const [titles, setTitles] = useState<string[]>([]);
  const back = tour ? `/tours/${tour.id}` : '/tours';
  return (
    <TourPage>
      <TourHeading
        title={tour ? 'Sửa thông tin tour' : 'Tạo tour'}
        actions={
          <Button variant="outline" asChild>
            <Link to={back}>← {tour ? 'Chi tiết tour' : 'Danh sách tour'}</Link>
          </Button>
        }
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate(
            tour
              ? { kind: 'header', input: { name, durationDays: days } }
              : {
                  kind: 'create',
                  input: {
                    name,
                    durationDays: days,
                    dayTitles: Array.from({ length: days }, (_, i) => titles[i] ?? ''),
                  },
                },
            { onSuccess: (result) => navigate(`/tours/${result.id}`) },
          );
        }}
        className={s.form}
      >
        <fieldset disabled={mutation.isPending} className={s.fieldset}>
          <TourPanel title="Thông tin cơ bản">
            <TourField label="Tên tour *">
              <Input
                required
                maxLength={255}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Hà Nội – Sa Pa"
              />
            </TourField>
            <div className={s.grid}>
              <TourField label="Số ngày *">
                <Input
                  type="number"
                  required
                  min={1}
                  max={60}
                  value={days}
                  onChange={(e) => setDays(e.target.value === '' ? 0 : Number(e.target.value))}
                />
              </TourField>
              <TourNotice>
                Tour mẫu được soạn theo ngày. Ngày khởi hành và giá được bổ sung khi lập báo giá cho đoàn.
              </TourNotice>
            </div>
          </TourPanel>
          {!tour && (
            <TourPanel title="Các ngày của tour">
              <TourNotice>
                Nhập tuyến / tiêu đề từng ngày. Bạn có thể soạn nội dung và dịch vụ sau khi tạo tour.
              </TourNotice>
              <div className={s.days}>
                {Array.from({ length: Math.max(0, Math.min(60, days)) }, (_, i) => (
                  <TourField key={i} label={`Ngày ${i + 1}`}>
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
                  </TourField>
                ))}
              </div>
            </TourPanel>
          )}
          {tour && (
            <TourNotice>
              Giảm số ngày chỉ thực hiện được khi các ngày bị bỏ không còn tiêu đề, nội dung và dịch vụ.
            </TourNotice>
          )}
          <TourError error={mutation.error} />
          <div className={s.actions}>
            <Button variant="outline" asChild>
              <Link to={back}>Huỷ</Link>
            </Button>
            <Button type="submit" disabled={!name.trim() || !Number.isInteger(days) || days < 1 || days > 60}>
              {mutation.isPending ? 'Đang lưu…' : tour ? 'Lưu thông tin tour' : 'Tạo tour & mở chi tiết'}
            </Button>
          </div>
        </fieldset>
      </form>
    </TourPage>
  );
}
