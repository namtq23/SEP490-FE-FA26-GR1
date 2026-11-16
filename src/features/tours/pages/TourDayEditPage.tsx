import { useNavigate, useParams, useSearchParams } from 'react-router';
import { TourError, TourHeading, TourPage } from '../components/TourUi';
import { TourDayForm } from '../components/TourDayForm';
import { useTour } from '../hooks/use-tours';

export function TourDayEditPage() {
  const { tourId = '', dayNumber = '' } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = useTour(tourId);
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
  return (
    <TourPage>
      <TourHeading
        title={`Ngày ${day.dayNumber} · ${day.title || 'Soạn lịch trình'}`}
        description={`Đang sửa tour mẫu ${query.data.code}`}
      />
      <TourDayForm
        key={day.id}
        tourId={tourId}
        day={day}
        startWithPicker={params.get('pick') === 'supplier'}
        onClose={() => navigate(`/tours/${tourId}`)}
      />
    </TourPage>
  );
}
